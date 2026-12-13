/**
 * Extraction d'un document photographié par un modèle vision : consignes, schéma JSON, requête au format de l'API
 * Messages d'Anthropic, puis analyse STRICTE de la réponse. Les mêmes consignes, le même schéma et la même validation
 * servent aux API compatibles OpenAI (providers.ts). Module pur (sans réseau ni dépendance serveur) : testé avec des
 * réponses simulées (tests/capture-extraction.test.ts, tests/capture-providers.test.ts).
 *
 * Ce qui part chez le fournisseur d'IA : l'image (réduite, sans métadonnées) et des consignes fixes, plus le type de
 * document choisi sur le téléphone. Ni la note saisie, ni la liste des clients, ni le catalogue.
 * Le rapprochement avec les clients et le catalogue se fait ensuite sur le serveur (matching.ts).
 *
 * Règles de validation :
 * - structure : JSON pur, objets sans clé inconnue ni clé manquante, types exacts. Sinon la réponse est rejetée ;
 * - valeurs aberrantes (quantité négative ou démesurée, prix hors bornes, taux de TVA non marocain, ICE mal formé…) :
 *   la valeur est refusée (mise à vide) et un avertissement est affiché à la relecture ;
 * - montants convertis en centimes (entiers), sans calcul en virgule flottante.
 */
import { divRound, parseScaled, scaledToString } from "../decimal.ts";
import { isCaptureKind, type CaptureKind } from "./constants.ts";

/**
 * Modèle Anthropic par défaut (fournisseur « anthropic » sans CAPTURE_MODEL ni ANTHROPIC_MODEL) : le moins cher de la
 * gamme. claude-sonnet-5-5 (environ 20 fois plus cher) reste possible par CAPTURE_MODEL ou ANTHROPIC_MODEL.
 */
export const DEFAULT_MODEL = "claude-haiku-5-5";
/** Version d'API documentée par Anthropic (décembre 2026) */
export const ANTHROPIC_VERSION = "2026-10-21";
/** Plafond de la réponse (raisonnement compris) : borne aussi le coût d'une capture */
export const MAX_OUTPUT_TOKENS = 8000;

export const LIMITS = {
  lines: 150,
  designation: 300,
  remark: 300,
  text: 300,
  notes: 1000,
  unit: 20,
  /** Quantité maximale par ligne */
  quantity: 100_000n * 1000n, // échelle 3
  /** Prix unitaire HT maximal : 5 000 000 MAD */
  unitPriceCents: 500_000_000n,
  /** Total d'une ligne : 50 000 000 MAD */
  lineTotalCents: 5_000_000_000n,
} as const;

export const MOROCCAN_VAT_RATES = ["0", "7", "10", "14", "20"] as const;

export interface ExtractedClient {
  name: string | null;
  ice: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
}

export interface ExtractedLine {
  designation: string;
  /** Décimal normalisé (« 1.5 »), échelle 3 ; null si illisible ou refusé */
  quantity: string | null;
  unit: string | null;
  /** Prix unitaire HT en centimes ; null si absent ou refusé */
  unitPriceCents: number | null;
  /** « 20 », « 14 »… ; null si absent ou refusé */
  vatRate: string | null;
  remark: string | null;
}

export interface CaptureExtraction {
  version: 1;
  documentKind: CaptureKind;
  readable: boolean;
  client: ExtractedClient;
  reference: string | null;
  title: string | null;
  notes: string | null;
  /** Les prix lus étaient TTC et ont été convertis en HT */
  convertedFromTtc: boolean;
  lines: ExtractedLine[];
  warnings: string[];
}

export interface ExtractionUsage {
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
}

/**
 * format : structure hors schéma ; json : pas de JSON lisible ; tronquee : réponse coupée (plafond de jetons) ;
 * refus : le modèle refuse ; api : erreur du service ; delai : pas de réponse à temps ; limite : quota, crédit ou
 * débit dépassé (429, 402) ; auth : clé refusée ; trop_de_lignes : document à photographier en plusieurs parties.
 */
export type ExtractionErrorCode = "format" | "json" | "tronquee" | "refus" | "api" | "delai" | "limite" | "auth" | "trop_de_lignes";

export class ExtractionError extends Error {
  readonly code: ExtractionErrorCode;
  constructor(message: string, code: ExtractionErrorCode = "format") {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
  }
}

// ---------------------------------------------------------------------------------------------
// Requête
// ---------------------------------------------------------------------------------------------

const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: "null" }] });
const str = { type: "string" };
const num = { type: "number" };

/** Schéma JSON imposé à la réponse (sorties structurées : objets fermés, tous les champs requis). */
export const EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["type_document", "lisible", "client", "reference", "objet", "devise", "prix", "lignes", "remarques"],
  properties: {
    type_document: { type: "string", enum: ["bc_client", "liste", "plan", "devis_fournisseur", "autre"] },
    lisible: { type: "boolean", description: "false si la photo ne permet pas de lire des lignes de travaux ou de matériel" },
    client: nullable({
      type: "object",
      additionalProperties: false,
      required: ["nom", "ice", "telephone", "email", "adresse", "ville"],
      properties: {
        nom: nullable(str),
        ice: nullable({ ...str, description: "Identifiant commun de l'entreprise : 15 chiffres" }),
        telephone: nullable(str),
        email: nullable(str),
        adresse: nullable(str),
        ville: nullable(str),
      },
    }),
    reference: nullable({ ...str, description: "Numéro du bon de commande ou du devis lu sur le document" }),
    objet: nullable({ ...str, description: "Objet ou chantier en quelques mots" }),
    devise: nullable({ ...str, description: "Devise des prix (MAD, DH, EUR…) ; null si aucun prix" }),
    prix: { type: "string", enum: ["HT", "TTC", "absents"] },
    lignes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["designation", "quantite", "unite", "prix_unitaire", "taux_tva", "remarque"],
        properties: {
          designation: str,
          quantite: nullable(num),
          unite: nullable(str),
          prix_unitaire: nullable({ ...num, description: "Prix unitaire en unités monétaires (pas en centimes)" }),
          taux_tva: nullable({ ...num, description: "Taux de TVA en pourcentage (20, 14, 10, 7 ou 0)" }),
          remarque: nullable(str),
        },
      },
    },
    remarques: nullable(str),
  },
} as const;

const KIND_HINTS: Record<CaptureKind, string> = {
  bc_client: "un bon de commande reçu d'un client",
  liste: "une liste manuscrite de matériel ou de travaux",
  plan: "un plan annoté (repères, quantités, longueurs)",
  devis_fournisseur: "un devis ou une facture pro forma d'un fournisseur",
  autre: "un document de travaux électriques",
};

export const SYSTEM_PROMPT = `Tu lis des photos de documents pour Lyrtech, entreprise marocaine de travaux électriques (courant fort, courant faible, audiovisuel, solaire, domotique).
But : préparer un brouillon de devis qu'une personne relira. Recopie fidèlement ce qui est écrit ; n'invente rien.
- Une ligne par article ou prestation lisible. Désignation en français, telle qu'écrite (abréviations développées seulement si elles sont évidentes).
- quantite : nombre lu sur le document ; null si absent ou illisible. Pour un plan, additionne les repères seulement s'ils sont explicitement chiffrés.
- unite : u, ml, m², ens, forfait, h, j, lot… telle qu'écrite ; null si absente.
- prix_unitaire : en dirhams (ou dans la devise du document), jamais en centimes ; null si absent. Pas de prix total à la place d'un prix unitaire.
- prix : « HT » ou « TTC » selon ce que le document indique ; « absents » s'il n'y a aucun prix.
- taux_tva : seulement s'il est écrit.
- client : le client final (pour un devis fournisseur, le client est en général Lyrtech elle-même : mets alors client à null).
- Ne recopie pas les signatures, ni les numéros de compte bancaire.
- Si le document est illisible ou n'a rien à voir avec des travaux, lisible = false et lignes = [].`;

/** Consigne jointe à l'image : seul le type de document choisi sur le téléphone varie. */
export function userInstruction(kind: CaptureKind): string {
  return `Selon l'utilisateur, la photo montre ${KIND_HINTS[kind] ?? KIND_HINTS.autre}. Extrais les informations selon le schéma.`;
}

export function buildExtractionRequest(opts: { model: string; kind: CaptureKind; mediaType: "image/jpeg" | "image/png"; imageBase64: string }) {
  return {
    model: opts.model,
    max_tokens: MAX_OUTPUT_TOKENS,
    system: SYSTEM_PROMPT,
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: EXTRACTION_SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: opts.mediaType, data: opts.imageBase64 } },
          { type: "text", text: userInstruction(opts.kind) },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------------------------
// Réponse de l'API (Messages)
// ---------------------------------------------------------------------------------------------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function tokens(v: unknown): number | null {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null;
}

/** Jetons facturés d'une réponse (lisibles même si la réponse est ensuite rejetée). */
export function readUsage(body: unknown): ExtractionUsage {
  if (!isObject(body)) return { model: null, inputTokens: null, outputTokens: null };
  const usageRaw = isObject(body.usage) ? body.usage : {};
  return {
    model: typeof body.model === "string" ? body.model.slice(0, 100) : null,
    inputTokens: tokens(usageRaw.input_tokens),
    outputTokens: tokens(usageRaw.output_tokens),
  };
}

/**
 * Corps JSON d'une réponse de POST /v1/messages -> texte de la réponse (bloc texte unique).
 * Lève ExtractionError si la réponse est en erreur, tronquée, refusée ou hors format.
 */
export function readAnthropicText(body: unknown): string {
  if (!isObject(body)) throw new ExtractionError("Réponse de l'IA illisible.", "api");
  if (body.type === "error") {
    const err = isObject(body.error) ? body.error : {};
    throw new ExtractionError(`Service d'IA : ${typeof err.message === "string" ? err.message.slice(0, 200) : "erreur"}.`, "api");
  }
  if (body.type !== "message" || !Array.isArray(body.content)) throw new ExtractionError("Réponse de l'IA hors format.", "api");
  switch (body.stop_reason) {
    case "end_turn":
      break;
    case "max_tokens":
      throw new ExtractionError(TRUNCATED_MESSAGE, "tronquee");
    case "refusal":
      throw new ExtractionError(REFUSAL_MESSAGE, "refus");
    default:
      throw new ExtractionError(`Réponse de l'IA inattendue (${String(body.stop_reason).slice(0, 40)}).`, "api");
  }
  // Les blocs de raisonnement éventuels sont ignorés : seul le bloc texte porte le JSON
  const texts = body.content.filter((b) => isObject(b) && b.type === "text");
  if (texts.length !== 1 || typeof (texts[0] as { text?: unknown }).text !== "string") {
    throw new ExtractionError("Réponse de l'IA hors format (un seul bloc de texte attendu).");
  }
  return (texts[0] as { text: string }).text;
}

export const TRUNCATED_MESSAGE = "La réponse de l'IA a été tronquée (document trop long) : photographiez-le en plusieurs parties.";
export const REFUSAL_MESSAGE = "L'IA a refusé de traiter cette image.";
const MAX_TEXT = 200_000;

/**
 * Texte de la réponse -> valeur JSON.
 * - strict (sorties structurées garanties, API Anthropic) : le texte entier doit être du JSON ;
 * - tolérant (API compatibles OpenAI, où le format demandé n'est pas toujours respecté par le modèle) : accepte aussi
 *   un objet JSON entouré de texte, d'un bloc ```json, d'un raisonnement <think>…</think> ou des balises
 *   <|begin_of_box|> de GLM. Un seul objet est accepté ; la structure est ensuite validée strictement.
 */
export function parseJsonText(text: string, tolerant: boolean): unknown {
  if (text.length > MAX_TEXT) throw new ExtractionError("Réponse de l'IA trop longue.", "json");
  const attempt = (t: string): { ok: true; value: unknown } | { ok: false } => {
    try {
      return { ok: true, value: JSON.parse(t) };
    } catch {
      return { ok: false };
    }
  };
  const direct = attempt(text);
  if (direct.ok) return direct.value;
  if (!tolerant) throw new ExtractionError("Réponse de l'IA : JSON invalide.", "json");

  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/gi, " ")
    .replace(/<\|(?:begin|end)_of_box\|>/g, " ")
    .trim();
  const plain = attempt(cleaned);
  if (plain.ok) return plain.value;
  const fences = [...cleaned.matchAll(/```[a-zA-Z]*[ \t]*\r?\n?([\s\S]*?)```/g)];
  if (fences.length > 1) throw new ExtractionError("Réponse de l'IA : plusieurs blocs JSON, réponse ambiguë.", "json");
  if (fences.length === 1) {
    const fenced = attempt(fences[0][1].trim());
    if (fenced.ok) return fenced.value;
    throw new ExtractionError("Réponse de l'IA : JSON invalide.", "json");
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const inner = attempt(cleaned.slice(start, end + 1));
    if (inner.ok) return inner.value;
  }
  throw new ExtractionError("Réponse de l'IA : JSON invalide.", "json");
}

/**
 * Corps JSON d'une réponse de POST /v1/messages -> extraction validée.
 * Lève ExtractionError si la réponse est tronquée, refusée ou hors format.
 */
export function parseExtractionResponse(body: unknown): { extraction: CaptureExtraction; usage: ExtractionUsage } {
  const text = readAnthropicText(body);
  return { extraction: validateExtraction(parseJsonText(text, false)), usage: readUsage(body) };
}

// ---------------------------------------------------------------------------------------------
// Validation stricte du JSON produit par le modèle
// ---------------------------------------------------------------------------------------------

function exactKeys(obj: Record<string, unknown>, keys: readonly string[], where: string) {
  for (const k of Object.keys(obj)) if (!keys.includes(k)) throw new ExtractionError(`Champ inattendu « ${k.slice(0, 40)} » (${where}).`);
  for (const k of keys) if (!(k in obj)) throw new ExtractionError(`Champ manquant « ${k} » (${where}).`);
}

/** Chaîne ou null ; tout autre type est une erreur de structure. Texte nettoyé, vide -> null, tronqué à max. */
function optString(v: unknown, where: string, max: number, warnings: string[]): string | null {
  if (v === null) return null;
  if (typeof v !== "string") throw new ExtractionError(`${where} : texte attendu.`);
  // Caractères de contrôle retirés (sauf saut de ligne), espaces condensés
  const t = v.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").replace(/[ \t]+/g, " ").trim();
  if (!t) return null;
  if (t.length > max) {
    warnings.push(`${where} : texte raccourci à ${max} caractères.`);
    return t.slice(0, max).trim();
  }
  return t;
}

function optNumber(v: unknown, where: string): number | null {
  if (v === null) return null;
  if (typeof v !== "number") throw new ExtractionError(`${where} : nombre attendu.`);
  return v;
}

function decimals(n: number): number {
  const s = numberText(n);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
}

/** Écriture décimale d'un nombre JSON sans notation scientifique */
function numberText(n: number): string {
  return n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
}

const UNIT_ALIASES: Record<string, string> = {
  u: "u",
  un: "u",
  unite: "u",
  unites: "u",
  pce: "u",
  pc: "u",
  pcs: "u",
  piece: "u",
  pieces: "u",
  nbr: "u",
  nb: "u",
  m: "m",
  ml: "ml",
  mll: "ml",
  "metre lineaire": "ml",
  "metres lineaires": "ml",
  m2: "m²",
  "m²": "m²",
  ens: "ens",
  ensemble: "ens",
  forfait: "forfait",
  ff: "forfait",
  fft: "forfait",
  frft: "forfait",
  h: "h",
  heure: "h",
  heures: "h",
  j: "j",
  jour: "j",
  jours: "j",
  lot: "lot",
};

export function normalizeUnit(raw: string | null): string | null {
  if (!raw) return null;
  const key = raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[.\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!key) return null;
  return UNIT_ALIASES[key] ?? raw.trim().slice(0, LIMITS.unit);
}

const MAD = new Set(["MAD", "DH", "DHS", "DIRHAM", "DIRHAMS", "MAD HT", "MAD TTC"]);

export function validateExtraction(data: unknown): CaptureExtraction {
  if (!isObject(data)) throw new ExtractionError("Réponse de l'IA : objet JSON attendu.");
  exactKeys(data, ["type_document", "lisible", "client", "reference", "objet", "devise", "prix", "lignes", "remarques"], "document");
  const warnings: string[] = [];

  if (!isCaptureKind(data.type_document)) throw new ExtractionError("Type de document inconnu.");
  if (typeof data.lisible !== "boolean") throw new ExtractionError("« lisible » : booléen attendu.");
  if (!["HT", "TTC", "absents"].includes(data.prix as string)) throw new ExtractionError("« prix » : HT, TTC ou absents attendu.");
  if (!Array.isArray(data.lignes)) throw new ExtractionError("« lignes » : liste attendue.");
  if (data.lignes.length > LIMITS.lines) {
    throw new ExtractionError(`Trop de lignes lues (${data.lignes.length}, ${LIMITS.lines} au plus) : photographiez le document en plusieurs parties.`, "trop_de_lignes");
  }

  // Client
  const client: ExtractedClient = { name: null, ice: null, phone: null, email: null, address: null, city: null };
  if (data.client !== null) {
    if (!isObject(data.client)) throw new ExtractionError("« client » : objet ou null attendu.");
    const c = data.client;
    exactKeys(c, ["nom", "ice", "telephone", "email", "adresse", "ville"], "client");
    client.name = optString(c.nom, "Nom du client", 200, warnings);
    const ice = optString(c.ice, "ICE", 40, warnings);
    if (ice) {
      const digits = ice.replace(/[\s.-]/g, "");
      if (/^\d{15}$/.test(digits)) client.ice = digits;
      else warnings.push(`ICE lu « ${ice} » refusé (15 chiffres attendus).`);
    }
    const phone = optString(c.telephone, "Téléphone", 40, warnings);
    if (phone) {
      if (/^[+\d][\d\s().-]{5,29}$/.test(phone)) client.phone = phone;
      else warnings.push(`Téléphone lu « ${phone} » refusé.`);
    }
    const email = optString(c.email, "E-mail", 120, warnings);
    if (email) {
      if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) client.email = email.toLowerCase();
      else warnings.push(`E-mail lu « ${email} » refusé.`);
    }
    client.address = optString(c.adresse, "Adresse", LIMITS.text, warnings);
    client.city = optString(c.ville, "Ville", 100, warnings);
  }

  const reference = optString(data.reference, "Référence", 100, warnings);
  const title = optString(data.objet, "Objet", LIMITS.text, warnings);
  const notes = optString(data.remarques, "Remarques", LIMITS.notes, warnings);
  const currency = optString(data.devise, "Devise", 20, warnings);
  const foreignCurrency = !!currency && !MAD.has(currency.toUpperCase().replace(/\.$/, ""));
  if (foreignCurrency) warnings.push(`Prix en ${currency} : non repris (saisissez les prix en dirhams).`);
  const ttc = data.prix === "TTC";

  const lines: ExtractedLine[] = [];
  let convertedFromTtc = false;
  data.lignes.forEach((raw, i) => {
    const n = i + 1;
    if (!isObject(raw)) throw new ExtractionError(`Ligne ${n} : objet attendu.`);
    exactKeys(raw, ["designation", "quantite", "unite", "prix_unitaire", "taux_tva", "remarque"], `ligne ${n}`);
    if (typeof raw.designation !== "string") throw new ExtractionError(`Ligne ${n} : désignation texte attendue.`);
    const designation = optString(raw.designation, `Ligne ${n}, désignation`, LIMITS.designation, warnings);
    const qtyRaw = optNumber(raw.quantite, `Ligne ${n}, quantité`);
    const priceRaw = optNumber(raw.prix_unitaire, `Ligne ${n}, prix`);
    const vatRaw = optNumber(raw.taux_tva, `Ligne ${n}, TVA`);
    const unit = normalizeUnit(optString(raw.unite, `Ligne ${n}, unité`, 40, warnings));
    const remark = optString(raw.remarque, `Ligne ${n}, remarque`, LIMITS.remark, warnings);
    if (!designation) {
      warnings.push(`Ligne ${n} ignorée : désignation vide.`);
      return;
    }

    // Quantité : 0 < q <= 100 000, 3 décimales au plus
    let quantity: bigint | null = null;
    if (qtyRaw !== null) {
      const q = Number.isFinite(qtyRaw) ? parseScaled(qtyRaw, 3) : null;
      if (q === null || q <= 0n || q > LIMITS.quantity || decimals(qtyRaw) > 3) {
        warnings.push(`Ligne ${n} : quantité lue (${numberText(qtyRaw)}) refusée.`);
      } else quantity = q;
    }

    // TVA : taux marocains uniquement
    let vatRate: string | null = null;
    if (vatRaw !== null) {
      const t = Number.isFinite(vatRaw) ? numberText(vatRaw) : "";
      if ((MOROCCAN_VAT_RATES as readonly string[]).includes(t)) vatRate = t;
      else warnings.push(`Ligne ${n} : taux de TVA lu (${numberText(vatRaw)} %) refusé.`);
    }

    // Prix unitaire : centimes entiers, 0 <= prix <= 5 000 000 MAD, 2 décimales au plus
    let unitPriceCents: bigint | null = null;
    if (priceRaw !== null && !foreignCurrency) {
      const p = Number.isFinite(priceRaw) ? parseScaled(priceRaw, 2) : null;
      if (p === null || p < 0n || p > LIMITS.unitPriceCents || decimals(priceRaw) > 2) {
        warnings.push(`Ligne ${n} : prix unitaire lu (${numberText(priceRaw)}) refusé.`);
      } else {
        unitPriceCents = p;
        if (ttc && p > 0n) {
          // Conversion TTC -> HT au taux de la ligne (20 % à défaut), arrondie au centime
          const rateBp = parseScaled(vatRate ?? "20", 2)!;
          unitPriceCents = divRound(p * 10000n, 10000n + rateBp);
          convertedFromTtc = true;
        }
      }
    }
    if (unitPriceCents !== null && quantity !== null && (unitPriceCents * quantity) / 1000n > LIMITS.lineTotalCents) {
      warnings.push(`Ligne ${n} : montant de ligne démesuré, prix refusé.`);
      unitPriceCents = null;
    }

    lines.push({
      designation,
      quantity: quantity === null ? null : scaledToString(quantity, 3),
      unit,
      unitPriceCents: unitPriceCents === null ? null : Number(unitPriceCents),
      vatRate,
      remark,
    });
  });

  if (convertedFromTtc) warnings.push("Prix lus TTC : convertis en HT (taux de la ligne, 20 % à défaut). Vérifiez-les.");
  if (!data.lisible) warnings.push("L'IA indique que la photo est peu lisible.");

  return {
    version: 1,
    documentKind: data.type_document,
    readable: data.lisible,
    client,
    reference,
    title,
    notes,
    convertedFromTtc,
    lines,
    warnings,
  };
}

/** Relit une extraction enregistrée en base (colonne captures.extraction) ; null si elle n'a pas la forme attendue. */
export function readStoredExtraction(v: unknown): CaptureExtraction | null {
  if (!isObject(v) || v.version !== 1 || !Array.isArray(v.lines) || !isObject(v.client) || !Array.isArray(v.warnings)) return null;
  return v as unknown as CaptureExtraction;
}
