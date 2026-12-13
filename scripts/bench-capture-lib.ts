/**
 * Banc d'essai de la capture photo : configuration, vérité terrain, score et rapports (Markdown, CSV).
 * Module pur, sans dépendance externe ; le programme est scripts/bench-capture.ts. Testé par tests/bench-capture.test.ts.
 */
import { isCaptureKind, type CaptureKind } from "../src/lib/admin/capture/constants.ts";
import { ExtractionError, validateExtraction, type ExtractedLine } from "../src/lib/admin/capture/extraction.ts";
import { similarity } from "../src/lib/admin/capture/matching.ts";
import { formatUsd } from "../src/lib/admin/capture/pricing.ts";
import { ANTHROPIC_BASE_URL, JSON_MODES, normalizeBaseUrl, type CaptureProvider, type JsonMode, type ProviderOutcome } from "../src/lib/admin/capture/providers.ts";

// ---------------------------------------------------------------------------------------------
// Configuration (bench.config.json)
// ---------------------------------------------------------------------------------------------

export interface BenchConfig {
  nom: string;
  fournisseur: CaptureProvider;
  baseUrl: string;
  modele: string;
  variableCle: string;
  modeJson: JsonMode;
  prix: { input: number; output: number } | null;
  remarque: string | null;
}

export class BenchError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Contenu de bench.config.json -> configurations actives. Forme :
 * { "configurations": [ { "nom", "fournisseur": "openai"|"anthropic", "base_url", "modele", "variable_cle",
 *   "mode_json"?, "prix_usd_par_million"?: { "entree", "sortie" }, "actif"?: true, "remarque"? } ] }
 */
export function parseBenchConfig(raw: unknown): BenchConfig[] {
  if (!isObject(raw) || !Array.isArray(raw.configurations)) throw new BenchError("bench.config.json : tableau « configurations » attendu.");
  const out: BenchConfig[] = [];
  const names = new Set<string>();
  raw.configurations.forEach((c, i) => {
    const where = `configuration ${i + 1}`;
    if (!isObject(c)) throw new BenchError(`${where} : objet attendu.`);
    if (c.actif === false) return;
    const nom = typeof c.nom === "string" ? c.nom.trim() : "";
    if (!nom || !/^[\w.@:+-]{1,80}$/.test(nom)) throw new BenchError(`${where} : « nom » attendu (lettres, chiffres, . - _ : @ +, sans espace).`);
    if (names.has(nom)) throw new BenchError(`${where} : nom « ${nom} » en double.`);
    names.add(nom);
    if (c.fournisseur !== "openai" && c.fournisseur !== "anthropic") throw new BenchError(`${nom} : « fournisseur » vaut openai ou anthropic.`);
    const baseRaw = typeof c.base_url === "string" && c.base_url.trim() ? c.base_url : c.fournisseur === "anthropic" ? ANTHROPIC_BASE_URL : "";
    const baseUrl = baseRaw ? normalizeBaseUrl(baseRaw) : null;
    if (!baseUrl) throw new BenchError(`${nom} : « base_url » invalide (https, ou http sur 127.0.0.1 / localhost).`);
    if (typeof c.modele !== "string" || !c.modele.trim()) throw new BenchError(`${nom} : « modele » attendu.`);
    if (typeof c.variable_cle !== "string" || !/^[A-Z_][A-Z0-9_]*$/.test(c.variable_cle)) throw new BenchError(`${nom} : « variable_cle » attendue (nom de variable d'environnement, jamais la clé).`);
    const modeJson = c.mode_json === undefined ? "json_schema" : c.mode_json;
    if (!(JSON_MODES as readonly unknown[]).includes(modeJson)) throw new BenchError(`${nom} : « mode_json » vaut json_schema, json_object ou none.`);
    let prix: BenchConfig["prix"] = null;
    if (c.prix_usd_par_million !== undefined && c.prix_usd_par_million !== null) {
      const p = c.prix_usd_par_million;
      if (!isObject(p) || typeof p.entree !== "number" || typeof p.sortie !== "number" || p.entree < 0 || p.sortie < 0) {
        throw new BenchError(`${nom} : « prix_usd_par_million » = { "entree": nombre, "sortie": nombre }.`);
      }
      prix = { input: p.entree, output: p.sortie };
    }
    out.push({
      nom,
      fournisseur: c.fournisseur,
      baseUrl,
      modele: c.modele.trim(),
      variableCle: c.variable_cle,
      modeJson: modeJson as JsonMode,
      prix,
      remarque: typeof c.remarque === "string" ? c.remarque : null,
    });
  });
  if (!out.length) throw new BenchError("bench.config.json : aucune configuration active.");
  return out;
}

// ---------------------------------------------------------------------------------------------
// Vérité terrain (<image>.attendu.json)
// ---------------------------------------------------------------------------------------------

export interface Expected {
  kind: CaptureKind | null;
  lines: ExtractedLine[];
}

/**
 * Même schéma que la réponse demandée au modèle (EXTRACTION_SCHEMA), champs facultatifs : seul « lignes » est requis,
 * chaque ligne avec « designation » et, si connus, « quantite », « unite », « prix_unitaire » (« taux_tva »,
 * « remarque » facultatifs). Normalisé par la même validation que les réponses (unités, centimes, TTC -> HT).
 */
/** Les clés commençant par « _ » sont des commentaires, ignorés */
const withoutComments = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith("_")));

export function parseExpected(input: unknown): Expected {
  if (!isObject(input) || !Array.isArray(input.lignes)) throw new BenchError("vérité terrain : objet avec un tableau « lignes » attendu.");
  const raw = withoutComments(input) as Record<string, unknown> & { lignes: unknown[] };
  const kind = isCaptureKind(raw.type_document) ? raw.type_document : null;
  const lignes = raw.lignes.map((l, i) => {
    if (!isObject(l) || typeof l.designation !== "string") throw new BenchError(`vérité terrain, ligne ${i + 1} : « designation » attendue.`);
    return { quantite: null, unite: null, prix_unitaire: null, taux_tva: null, remarque: null, ...withoutComments(l) };
  });
  const doc = {
    type_document: kind ?? "autre",
    lisible: true,
    client: null,
    reference: null,
    objet: null,
    devise: null,
    prix: "absents",
    remarques: null,
    ...raw,
    lignes,
  };
  if (doc.prix === "absents" && lignes.some((l) => l.prix_unitaire !== null)) doc.prix = "HT";
  try {
    return { kind, lines: validateExtraction(doc).lines };
  } catch (e) {
    throw new BenchError(`vérité terrain invalide : ${e instanceof ExtractionError ? e.message : String(e)}`);
  }
}

// ---------------------------------------------------------------------------------------------
// Score
// ---------------------------------------------------------------------------------------------

/** Ressemblance minimale de deux désignations pour les considérer comme la même ligne */
export const LINE_MATCH_THRESHOLD = 0.5;

export interface Ratio {
  ok: number;
  total: number;
}

export interface LineScore {
  expected: number;
  read: number;
  found: number;
  missed: number;
  extra: number;
  quantities: Ratio;
  units: Ratio;
  prices: Ratio;
  /** Somme des ressemblances des paires retenues (moyenne = similaritySum / found) */
  similaritySum: number;
  pairs: { expected: string; read: string; similarity: number; quantity: boolean | null; unit: boolean | null; price: boolean | null }[];
  missedLines: string[];
  extraLines: string[];
}

/**
 * Rapproche les lignes lues des lignes attendues (rapprochement flou des désignations, meilleures paires d'abord,
 * chaque ligne utilisée une fois), puis compte quantités, unités et prix exacts parmi les paires.
 */
export function scoreLines(expected: ExtractedLine[], read: ExtractedLine[], threshold = LINE_MATCH_THRESHOLD): LineScore {
  const candidates: { i: number; j: number; s: number }[] = [];
  expected.forEach((e, i) =>
    read.forEach((r, j) => {
      const s = similarity(e.designation, r.designation);
      if (s >= threshold) candidates.push({ i, j, s });
    }),
  );
  candidates.sort((a, b) => b.s - a.s || a.i - b.i || a.j - b.j);
  const usedE = new Set<number>();
  const usedR = new Set<number>();
  const score: LineScore = {
    expected: expected.length,
    read: read.length,
    found: 0,
    missed: 0,
    extra: 0,
    quantities: { ok: 0, total: 0 },
    units: { ok: 0, total: 0 },
    prices: { ok: 0, total: 0 },
    similaritySum: 0,
    pairs: [],
    missedLines: [],
    extraLines: [],
  };
  for (const c of candidates) {
    if (usedE.has(c.i) || usedR.has(c.j)) continue;
    usedE.add(c.i);
    usedR.add(c.j);
    const e = expected[c.i];
    const r = read[c.j];
    const cmp = <T>(a: T | null, b: T | null, ratio: Ratio): boolean | null => {
      if (a === null) return null;
      ratio.total++;
      const same = a === b;
      if (same) ratio.ok++;
      return same;
    };
    score.found++;
    score.similaritySum += c.s;
    score.pairs.push({
      expected: e.designation,
      read: r.designation,
      similarity: c.s,
      quantity: cmp(e.quantity, r.quantity, score.quantities),
      unit: cmp(e.unit, r.unit, score.units),
      price: cmp(e.unitPriceCents, r.unitPriceCents, score.prices),
    });
  }
  score.missedLines = expected.filter((_, i) => !usedE.has(i)).map((l) => l.designation);
  score.extraLines = read.filter((_, j) => !usedR.has(j)).map((l) => l.designation);
  score.missed = score.missedLines.length;
  score.extra = score.extraLines.length;
  return score;
}

// ---------------------------------------------------------------------------------------------
// Résultats et rapports
// ---------------------------------------------------------------------------------------------

export interface BenchRow {
  config: BenchConfig;
  image: string;
  repetition: number;
  /** Image refusée ou configuration ignorée : pas d'appel */
  skipped: string | null;
  outcome: ProviderOutcome | null;
  score: LineScore | null;
  expectedError: string | null;
}

const pct = (r: Ratio) => (r.total ? `${Math.round((100 * r.ok) / r.total)} %` : "–");
const pctNum = (ok: number, total: number) => (total ? `${Math.round((100 * ok) / total)} %` : "–");
const fr = (n: number, digits: number) => n.toFixed(digits).replace(".", ",");
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
/** JSON lisible : la réponse est arrivée et un objet JSON en a été tiré (même s'il a ensuite été refusé par le schéma) */
export const jsonReadable = (o: ProviderOutcome) => o.ok || o.stage === "schema";

export interface ConfigSummary {
  config: BenchConfig;
  calls: number;
  skipped: string | null;
  ok: number;
  json: number;
  durations: number[];
  inputTokens: number[];
  outputTokens: number[];
  costs: number[];
  costUnknown: number;
  expected: number;
  read: number;
  found: number;
  missed: number;
  extra: number;
  quantities: Ratio;
  units: Ratio;
  prices: Ratio;
  similaritySum: number;
  errors: Map<string, number>;
}

export function summarize(configs: BenchConfig[], rows: BenchRow[]): ConfigSummary[] {
  return configs.map((config) => {
    const mine = rows.filter((r) => r.config === config);
    const s: ConfigSummary = {
      config,
      calls: 0,
      skipped: mine.length && mine.every((r) => r.skipped) ? (mine[0].skipped ?? null) : null,
      ok: 0,
      json: 0,
      durations: [],
      inputTokens: [],
      outputTokens: [],
      costs: [],
      costUnknown: 0,
      expected: 0,
      read: 0,
      found: 0,
      missed: 0,
      extra: 0,
      quantities: { ok: 0, total: 0 },
      units: { ok: 0, total: 0 },
      prices: { ok: 0, total: 0 },
      similaritySum: 0,
      errors: new Map(),
    };
    for (const r of mine) {
      const o = r.outcome;
      if (!o) continue;
      s.calls++;
      if (o.ok) s.ok++;
      else {
        const key = `${o.stage} : ${o.error.message}`;
        s.errors.set(key, (s.errors.get(key) ?? 0) + 1);
      }
      if (jsonReadable(o)) s.json++;
      s.durations.push(o.durationMs);
      if (o.usage.inputTokens !== null) s.inputTokens.push(o.usage.inputTokens);
      if (o.usage.outputTokens !== null) s.outputTokens.push(o.usage.outputTokens);
      if (o.usage.costUsd !== null) s.costs.push(o.usage.costUsd);
      else if (o.usage.inputTokens !== null) s.costUnknown++;
      const sc = r.score;
      if (sc) {
        s.expected += sc.expected;
        s.read += sc.read;
        s.found += sc.found;
        s.missed += sc.missed;
        s.extra += sc.extra;
        for (const k of ["quantities", "units", "prices"] as const) {
          s[k].ok += sc[k].ok;
          s[k].total += sc[k].total;
        }
        s.similaritySum += sc.similaritySum;
      }
    }
    return s;
  });
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => (xs.length ? sum(xs) / xs.length : null);
const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

export function renderMarkdown(opts: { startedAt: Date; imagesDir: string; images: { name: string; note: string | null; hasExpected: boolean }[]; configs: BenchConfig[]; rows: BenchRow[] }): string {
  const summaries = summarize(opts.configs, opts.rows);
  const out: string[] = [];
  out.push(`# Banc d'essai de la capture photo`);
  out.push("");
  out.push(`- Date : ${opts.startedAt.toISOString()}`);
  out.push(`- Images : ${opts.images.length} (dossier \`${opts.imagesDir}\`), dont ${opts.images.filter((i) => i.hasExpected).length} avec vérité terrain`);
  out.push(`- Coûts : estimés d'après les jetons renvoyés par chaque API et la table de prix **indicative** de \`src/lib/admin/capture/pricing.ts\` (ou le prix fixé dans la configuration). « inconnu » : modèle absent de la table.`);
  out.push(`- Rapprochement des lignes : ressemblance des désignations ≥ ${LINE_MATCH_THRESHOLD} (\`similarity\` de matching.ts), meilleures paires d'abord.`);
  out.push("");
  out.push("## Synthèse par configuration");
  out.push("");
  out.push("| Configuration | Modèle | Appels | Réussis | JSON lisible | Temps moyen / médian | Jetons entrée / sortie (moy.) | Coût moyen | Coût pour 1 000 captures | Lignes trouvées (rappel) | Précision | Manquées | En trop | Quantités exactes | Unités exactes | Prix exacts | Ressemblance moy. |");
  out.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const s of summaries) {
    if (s.skipped) {
      out.push(`| ${esc(s.config.nom)} | ${esc(s.config.modele)} | ignorée : ${esc(s.skipped)} |  |  |  |  |  |  |  |  |  |  |  |  |  |  |`);
      continue;
    }
    const mean = avg(s.durations);
    const med = median(s.durations);
    const costMean = s.costs.length && !s.costUnknown ? avg(s.costs) : null;
    out.push(
      `| ${esc(s.config.nom)} | ${esc(s.config.modele)} | ${s.calls} | ${pctNum(s.ok, s.calls)} | ${pctNum(s.json, s.calls)} | ${mean === null ? "–" : `${fr(mean / 1000, 1)} s / ${fr(med! / 1000, 1)} s`} | ${s.inputTokens.length ? Math.round(avg(s.inputTokens)!) : "–"} / ${s.outputTokens.length ? Math.round(avg(s.outputTokens)!) : "–"} | ${costMean === null ? (s.costUnknown ? "inconnu" : "–") : formatUsd(costMean)} | ${costMean === null ? "–" : formatUsd(costMean * 1000)} | ${s.expected ? `${s.found}/${s.expected} (${pctNum(s.found, s.expected)})` : "–"} | ${s.expected ? pctNum(s.found, s.read) : "–"} | ${s.expected ? s.missed : "–"} | ${s.expected ? s.extra : "–"} | ${pct(s.quantities)} | ${pct(s.units)} | ${pct(s.prices)} | ${s.found ? fr(s.similaritySum / s.found, 2) : "–"} |`,
    );
  }
  out.push("");
  out.push("Rappel = lignes attendues retrouvées ; précision = lignes lues qui correspondent à une ligne attendue. Quantités, unités et prix : comptés parmi les lignes rapprochées dont la vérité terrain donne la valeur. Le coût moyen ne compte que les appels dont les jetons sont connus (y compris les réponses rejetées, facturées).");
  out.push("");
  const configsWithErrors = summaries.filter((s) => s.errors.size);
  if (configsWithErrors.length) {
    out.push("## Échecs");
    out.push("");
    for (const s of configsWithErrors) {
      out.push(`- **${esc(s.config.nom)}**`);
      for (const [msg, n] of s.errors) out.push(`  - ${n} × ${esc(msg)}`);
    }
    out.push("");
  }
  out.push("## Détail par image");
  out.push("");
  out.push("| Image | Configuration | Rép. | Résultat | Temps | Jetons (entrée + sortie) | Coût | Mode JSON | Lignes lues | Trouvées / attendues | Manquées | En trop | Quantités | Unités | Prix |");
  out.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of opts.rows) {
    const o = r.outcome;
    if (!o) {
      out.push(`| ${esc(r.image)} | ${esc(r.config.nom)} | ${r.repetition} | ignorée : ${esc(r.skipped ?? "")} |  |  |  |  |  |  |  |  |  |  |  |`);
      continue;
    }
    const sc = r.score;
    const result = o.ok ? "OK" : `échec (${o.stage}) : ${o.error.message}`;
    out.push(
      `| ${esc(r.image)} | ${esc(r.config.nom)} | ${r.repetition} | ${esc(result)} | ${fr(o.durationMs / 1000, 1)} s | ${o.usage.inputTokens ?? "?"} + ${o.usage.outputTokens ?? "?"} | ${o.usage.inputTokens === null ? "–" : formatUsd(o.usage.costUsd)} | ${o.jsonMode ?? "sorties structurées"} | ${o.ok ? o.extraction.lines.length : "–"} | ${sc ? `${sc.found}/${sc.expected}` : r.expectedError ? esc(r.expectedError) : "–"} | ${sc ? sc.missed : "–"} | ${sc ? sc.extra : "–"} | ${sc ? pct(sc.quantities) : "–"} | ${sc ? pct(sc.units) : "–"} | ${sc ? pct(sc.prices) : "–"} |`,
    );
  }
  const misses = opts.rows.filter((r) => r.score && (r.score.missed || r.score.extra));
  if (misses.length) {
    out.push("");
    out.push("## Lignes manquées et en trop");
    out.push("");
    for (const r of misses) {
      out.push(`- ${esc(r.image)} / ${esc(r.config.nom)} (rép. ${r.repetition})`);
      for (const m of r.score!.missedLines) out.push(`  - manquée : ${esc(m)}`);
      for (const m of r.score!.extraLines) out.push(`  - en trop : ${esc(m)}`);
    }
  }
  const notes = opts.images.filter((i) => i.note);
  if (notes.length) {
    out.push("");
    out.push("## Remarques sur les images");
    out.push("");
    for (const i of notes) out.push(`- ${esc(i.name)} : ${esc(i.note!)}`);
  }
  const remarks = opts.configs.filter((c) => c.remarque);
  if (remarks.length) {
    out.push("");
    out.push("## Remarques sur les configurations");
    out.push("");
    for (const c of remarks) out.push(`- ${esc(c.nom)} : ${esc(c.remarque!)}`);
  }
  out.push("");
  return out.join("\n");
}

const CSV_HEADER = [
  "image",
  "configuration",
  "fournisseur",
  "base_url",
  "modele_demande",
  "modele_renvoye",
  "repetition",
  "statut",
  "etape_echec",
  "erreur",
  "duree_ms",
  "jetons_entree",
  "jetons_sortie",
  "cout_usd",
  "mode_json",
  "json_lisible",
  "schema_valide",
  "lignes_lues",
  "lignes_attendues",
  "lignes_trouvees",
  "lignes_manquees",
  "lignes_en_trop",
  "quantites_exactes",
  "quantites_comparees",
  "unites_exactes",
  "unites_comparees",
  "prix_exacts",
  "prix_compares",
  "ressemblance_moyenne",
];

function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = typeof v === "number" ? String(v).replace(".", ",") : v;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV pour un tableur français : UTF-8 avec BOM, point-virgule, virgule décimale (comme l'export comptable). */
export function renderCsv(rows: BenchRow[]): string {
  const lines = [CSV_HEADER.join(";")];
  for (const r of rows) {
    const o = r.outcome;
    const sc = r.score;
    const cells: (string | number | null)[] = [
      r.image,
      r.config.nom,
      r.config.fournisseur,
      r.config.baseUrl,
      r.config.modele,
      o?.usage.model ?? null,
      r.repetition,
      !o ? "ignoree" : o.ok ? "ok" : "echec",
      o && !o.ok ? o.stage : null,
      !o ? r.skipped : o.ok ? null : o.error.message,
      o?.durationMs ?? null,
      o?.usage.inputTokens ?? null,
      o?.usage.outputTokens ?? null,
      o?.usage.costUsd === null || o?.usage.costUsd === undefined ? null : Number(o.usage.costUsd.toFixed(6)),
      o ? (o.jsonMode ?? "sorties_structurees") : null,
      o ? (jsonReadable(o) ? "oui" : "non") : null,
      o ? (o.ok ? "oui" : "non") : null,
      o?.ok ? o.extraction.lines.length : null,
      sc?.expected ?? null,
      sc?.found ?? null,
      sc?.missed ?? null,
      sc?.extra ?? null,
      sc?.quantities.ok ?? null,
      sc?.quantities.total ?? null,
      sc?.units.ok ?? null,
      sc?.units.total ?? null,
      sc?.prices.ok ?? null,
      sc?.prices.total ?? null,
      sc && sc.found ? Number((sc.similaritySum / sc.found).toFixed(3)) : null,
    ];
    lines.push(cells.map(csvCell).join(";"));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}
