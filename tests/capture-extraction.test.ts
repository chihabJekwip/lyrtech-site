/**
 * Analyse de la réponse de l'IA (capture photo) avec des réponses simulées : aucun appel réel à l'API.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EXTRACTION_SCHEMA,
  ExtractionError,
  buildExtractionRequest,
  normalizeUnit,
  parseExtractionResponse,
  readStoredExtraction,
  readUsage,
  validateExtraction,
} from "../src/lib/admin/capture/extraction.ts";
import { estimateCostUsd } from "../src/lib/admin/capture/pricing.ts";

type Json = Record<string, unknown>;

const line = (over: Json = {}): Json => ({
  designation: "Câble U1000 R2V 3G2,5",
  quantite: 100,
  unite: "ml",
  prix_unitaire: 12.5,
  taux_tva: 20,
  remarque: null,
  ...over,
});

const doc = (over: Json = {}): Json => ({
  type_document: "bc_client",
  lisible: true,
  client: { nom: "Riad Atlas SARL", ice: "001234567000089", telephone: "06 61 23 45 67", email: "Achat@RiadAtlas.ma", adresse: null, ville: "Marrakech" },
  reference: "BC-778",
  objet: "Éclairage du patio",
  devise: "MAD",
  prix: "HT",
  lignes: [line()],
  remarques: null,
  ...over,
});

const omit = (o: Json, k: string): Json => Object.fromEntries(Object.entries(o).filter(([key]) => key !== k));

/** Réponse simulée de POST /v1/messages (structure documentée de l'API Messages) */
const apiResponse = (payload: unknown, over: Json = {}): Json => ({
  id: "msg_test",
  type: "message",
  role: "assistant",
  model: "claude-sonnet-5-5",
  content: [
    { type: "thinking", thinking: "…", signature: "x" },
    { type: "text", text: typeof payload === "string" ? payload : JSON.stringify(payload) },
  ],
  stop_reason: "end_turn",
  usage: { input_tokens: 5200, output_tokens: 900 },
  ...over,
});

describe("capture : analyse de la réponse de l'IA", () => {
  it("convertit une réponse valide : montants en centimes, quantités exactes, unités normalisées", () => {
    const { extraction, usage } = parseExtractionResponse(
      apiResponse(
        doc({
          lignes: [
            line(),
            line({ designation: "Disjoncteur 16A", quantite: 3, unite: "pce", prix_unitaire: 89.9, taux_tva: null }),
            line({ designation: "Main d'œuvre", quantite: 1.5, unite: "Jours", prix_unitaire: 1200, taux_tva: 20 }),
            line({ designation: "Spot LED encastré", quantite: 12, unite: null, prix_unitaire: null, taux_tva: null }),
          ],
        }),
      ),
    );
    assert.deepEqual(usage, { model: "claude-sonnet-5-5", inputTokens: 5200, outputTokens: 900 });
    assert.equal(extraction.version, 1);
    assert.equal(extraction.documentKind, "bc_client");
    assert.equal(extraction.reference, "BC-778");
    assert.deepEqual(extraction.client, {
      name: "Riad Atlas SARL",
      ice: "001234567000089",
      phone: "06 61 23 45 67",
      email: "achat@riadatlas.ma",
      address: null,
      city: "Marrakech",
    });
    assert.deepEqual(extraction.lines, [
      { designation: "Câble U1000 R2V 3G2,5", quantity: "100", unit: "ml", unitPriceCents: 1250, vatRate: "20", remark: null },
      { designation: "Disjoncteur 16A", quantity: "3", unit: "u", unitPriceCents: 8990, vatRate: null, remark: null },
      { designation: "Main d'œuvre", quantity: "1.5", unit: "j", unitPriceCents: 120000, vatRate: "20", remark: null },
      { designation: "Spot LED encastré", quantity: "12", unit: null, unitPriceCents: null, vatRate: null, remark: null },
    ]);
    assert.deepEqual(extraction.warnings, []);
    // Montants : entiers (centimes), jamais de flottants
    for (const l of extraction.lines) assert.ok(l.unitPriceCents === null || Number.isSafeInteger(l.unitPriceCents));
  });

  it("évite les erreurs d'arrondi des flottants (0,1 + 0,2 ; 19,99)", () => {
    const { extraction } = parseExtractionResponse(apiResponse(doc({ lignes: [line({ prix_unitaire: 19.99 }), line({ prix_unitaire: 0.3, quantite: 0.1 })] })));
    assert.equal(extraction.lines[0].unitPriceCents, 1999);
    assert.equal(extraction.lines[1].unitPriceCents, 30);
    assert.equal(extraction.lines[1].quantity, "0.1");
  });

  it("refuse les valeurs aberrantes en les signalant, sans rejeter tout le document", () => {
    const { extraction } = parseExtractionResponse(
      apiResponse(
        doc({
          client: { nom: "X", ice: "12345", telephone: "appeler Karim", email: "pas-un-email", adresse: null, ville: null },
          lignes: [
            line({ designation: "Quantité négative", quantite: -2 }),
            line({ designation: "Quantité nulle", quantite: 0 }),
            line({ designation: "Quantité démesurée", quantite: 1e9 }),
            line({ designation: "Quantité trop précise", quantite: 1.23456 }),
            line({ designation: "Prix négatif", prix_unitaire: -10 }),
            line({ designation: "Prix démesuré", prix_unitaire: 9_999_999 }),
            line({ designation: "Prix au millime", prix_unitaire: 12.345 }),
            line({ designation: "TVA fantaisiste", taux_tva: 19.6 }),
            line({ designation: "Ligne démesurée", quantite: 100_000, prix_unitaire: 1_000_000 }),
            line({ designation: "   " }),
          ],
        }),
      ),
    );
    const byName = Object.fromEntries(extraction.lines.map((l) => [l.designation, l]));
    assert.equal(extraction.lines.length, 9, "la ligne sans désignation est ignorée");
    assert.equal(byName["Quantité négative"].quantity, null);
    assert.equal(byName["Quantité nulle"].quantity, null);
    assert.equal(byName["Quantité démesurée"].quantity, null);
    assert.equal(byName["Quantité trop précise"].quantity, null);
    assert.equal(byName["Prix négatif"].unitPriceCents, null);
    assert.equal(byName["Prix démesuré"].unitPriceCents, null);
    assert.equal(byName["Prix au millime"].unitPriceCents, null);
    assert.equal(byName["TVA fantaisiste"].vatRate, null);
    assert.equal(byName["Ligne démesurée"].unitPriceCents, null);
    assert.equal(byName["Ligne démesurée"].quantity, "100000");
    // Les autres valeurs de ces lignes sont conservées
    assert.equal(byName["Prix négatif"].quantity, "100");
    assert.equal(extraction.client.ice, null);
    assert.equal(extraction.client.phone, null);
    assert.equal(extraction.client.email, null);
    assert.equal(extraction.client.name, "X");
    assert.ok(extraction.warnings.length >= 13, extraction.warnings.join("\n"));
    assert.ok(extraction.warnings.some((w) => w.includes("ICE")));
    assert.ok(extraction.warnings.some((w) => w.includes("Ligne 10 ignorée")));
  });

  it("convertit des prix TTC en HT au taux de la ligne", () => {
    const { extraction } = parseExtractionResponse(
      apiResponse(doc({ prix: "TTC", lignes: [line({ prix_unitaire: 120, taux_tva: null }), line({ prix_unitaire: 107, taux_tva: 7 })] })),
    );
    assert.equal(extraction.lines[0].unitPriceCents, 10000);
    assert.equal(extraction.lines[1].unitPriceCents, 10000);
    assert.equal(extraction.convertedFromTtc, true);
    assert.ok(extraction.warnings.some((w) => w.includes("TTC")));
  });

  it("ne reprend pas des prix dans une autre devise", () => {
    const { extraction } = parseExtractionResponse(apiResponse(doc({ devise: "EUR" })));
    assert.equal(extraction.lines[0].unitPriceCents, null);
    assert.equal(extraction.lines[0].quantity, "100");
    assert.ok(extraction.warnings.some((w) => w.includes("EUR")));
  });

  it("accepte un document illisible sans ligne, avec un avertissement", () => {
    const { extraction } = parseExtractionResponse(apiResponse(doc({ lisible: false, lignes: [], client: null, reference: null })));
    assert.equal(extraction.readable, false);
    assert.deepEqual(extraction.lines, []);
    assert.equal(extraction.client.name, null);
    assert.ok(extraction.warnings.some((w) => w.includes("peu lisible")));
  });

  it("rejette une structure non conforme (validation stricte)", () => {
    const cases: [string, unknown][] = [
      ["texte non JSON", "Voici les lignes : …"],
      ["JSON entouré de balises", "```json\n" + JSON.stringify(doc()) + "\n```"],
      ["tableau au lieu d'objet", [doc()]],
      ["clé inconnue", { ...doc(), total_ttc: 12 }],
      ["clé manquante", omit(doc(), "remarques")],
      ["clé inconnue dans une ligne", doc({ lignes: [{ ...line(), total: 1250 }] })],
      ["clé manquante dans une ligne", doc({ lignes: [omit(line(), "remarque")] })],
      ["quantité en texte", doc({ lignes: [line({ quantite: "100" })] })],
      ["prix en texte avec virgule", doc({ lignes: [line({ prix_unitaire: "12,50" })] })],
      ["désignation absente (null)", doc({ lignes: [line({ designation: null })] })],
      ["type de document inconnu", doc({ type_document: "facture" })],
      ["lisible en texte", doc({ lisible: "oui" })],
      ["prix : valeur inconnue", doc({ prix: "HTVA" })],
      ["lignes : objet", doc({ lignes: { 0: line() } })],
      ["client : texte", doc({ client: "Riad Atlas" })],
      ["client : clé inconnue", doc({ client: { nom: "A", ice: null, telephone: null, email: null, adresse: null, ville: null, rib: "x" } })],
    ];
    for (const [label, payload] of cases) {
      assert.throws(() => parseExtractionResponse(apiResponse(payload)), ExtractionError, label);
    }
  });

  it("rejette un nombre de lignes démesuré", () => {
    assert.throws(
      () => validateExtraction(doc({ lignes: Array.from({ length: 151 }, (_, i) => line({ designation: `Article ${i}` })) })),
      (e: unknown) => e instanceof ExtractionError && e.code === "trop_de_lignes",
    );
    assert.equal(validateExtraction(doc({ lignes: Array.from({ length: 150 }, (_, i) => line({ designation: `Article ${i}` })) })).lines.length, 150);
  });

  it("rejette les réponses tronquées, refusées, en erreur ou mal formées", () => {
    assert.throws(() => parseExtractionResponse(apiResponse(doc(), { stop_reason: "max_tokens" })), (e: unknown) => e instanceof ExtractionError && e.code === "tronquee");
    assert.throws(() => parseExtractionResponse(apiResponse(doc(), { stop_reason: "refusal" })), (e: unknown) => e instanceof ExtractionError && e.code === "refus");
    assert.throws(() => parseExtractionResponse(apiResponse(doc(), { stop_reason: "tool_use" })), ExtractionError);
    assert.throws(() => parseExtractionResponse({ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }), /Overloaded/);
    assert.throws(() => parseExtractionResponse(null), ExtractionError);
    assert.throws(() => parseExtractionResponse(apiResponse(doc(), { content: [] })), ExtractionError);
    // Deux blocs de texte : ambigu, refusé
    assert.throws(
      () =>
        parseExtractionResponse(
          apiResponse(doc(), {
            content: [
              { type: "text", text: JSON.stringify(doc()) },
              { type: "text", text: JSON.stringify(doc()) },
            ],
          }),
        ),
      ExtractionError,
    );
  });

  it("garde les jetons facturés même quand la réponse est rejetée", () => {
    const body = apiResponse("pas du JSON");
    assert.throws(() => parseExtractionResponse(body), ExtractionError);
    assert.deepEqual(readUsage(body), { model: "claude-sonnet-5-5", inputTokens: 5200, outputTokens: 900 });
  });

  it("nettoie les textes : caractères de contrôle, espaces, longueur", () => {
    const e = validateExtraction(doc({ lignes: [line({ designation: "  Tableau\u0007   électrique  " + "x".repeat(400) })] }));
    assert.ok(e.lines[0].designation.startsWith("Tableau électrique"));
    assert.equal(e.lines[0].designation.length <= 300, true);
    assert.ok(e.warnings.some((w) => w.includes("raccourci")));
  });

  it("relit une extraction enregistrée et refuse une forme inattendue", () => {
    const e = validateExtraction(doc());
    assert.deepEqual(readStoredExtraction(JSON.parse(JSON.stringify(e))), e);
    assert.equal(readStoredExtraction({ version: 2, lines: [] }), null);
    assert.equal(readStoredExtraction(null), null);
  });
});

describe("capture : requête envoyée à l'IA", () => {
  it("n'envoie que l'image et des consignes fixes, avec un schéma fermé", () => {
    const req = buildExtractionRequest({ model: "claude-sonnet-5-5", kind: "liste", mediaType: "image/jpeg", imageBase64: "AAAA" });
    const text = JSON.stringify(req);
    assert.equal(req.model, "claude-sonnet-5-5");
    assert.ok(req.max_tokens > 0);
    assert.equal(req.messages.length, 1);
    assert.equal(req.messages[0].content[0].type, "image");
    assert.ok(text.includes("liste manuscrite"));
    assert.equal(req.output_config.format.type, "json_schema");
    // Aucun champ de configuration réservé à d'anciennes versions de l'API
    assert.ok(!("temperature" in req));
    // Tous les objets du schéma sont fermés et déclarent tous leurs champs comme requis
    const walk = (s: unknown) => {
      if (!s || typeof s !== "object") return;
      const o = s as Record<string, unknown>;
      if (o.type === "object") {
        assert.equal(o.additionalProperties, false);
        assert.deepEqual([...(o.required as string[])].sort(), Object.keys(o.properties as object).sort());
      }
      for (const v of Object.values(o)) walk(v);
    };
    walk(EXTRACTION_SCHEMA);
  });

  it("normalise les unités courantes", () => {
    assert.equal(normalizeUnit("Pièces"), "u");
    assert.equal(normalizeUnit("M2"), "m²");
    assert.equal(normalizeUnit("ML."), "ml");
    assert.equal(normalizeUnit("Ff"), "forfait");
    assert.equal(normalizeUnit("rouleau"), "rouleau");
    assert.equal(normalizeUnit(null), null);
  });

  it("estime le coût d'après les jetons facturés", () => {
    // 5 200 jetons d'entrée à 2 $/M + 900 de sortie à 10 $/M = 0,0194 $
    assert.equal(estimateCostUsd("claude-sonnet-5-5", 5200, 900)?.toFixed(4), "0.0194");
    assert.equal(estimateCostUsd("modele-inconnu", 5200, 900), null);
    assert.equal(estimateCostUsd("claude-sonnet-5-5", null, 900), null);
  });
});
