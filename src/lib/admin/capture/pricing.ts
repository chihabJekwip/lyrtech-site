/**
 * Coût indicatif d'une lecture de photo, d'après les jetons facturés renvoyés par le fournisseur.
 * Module pur (sans réseau), partagé par le serveur, la page de relecture et le banc d'essai (scripts/bench-capture.ts).
 *
 * PRIX INDICATIFS, À METTRE À JOUR À LA MAIN : dollars US par million de jetons (entrée, sortie), tarifs publics
 * relevés ou communiqués le 13/12/2026. Les fournisseurs les modifient sans prévenir ; une passerelle (Vercel AI
 * Gateway, OpenRouter) peut afficher un prix différent de celui du fournisseur d'origine. Pour une décision, vérifier
 * le prix du jour sur la page du fournisseur réellement utilisé. Un modèle absent de la table a un coût « inconnu ».
 */

export interface ModelPrice {
  /** USD par million de jetons d'entrée (image comprise) */
  input: number;
  /** USD par million de jetons de sortie (raisonnement compris) */
  output: number;
  /** Origine du prix */
  source: string;
}

export const MODEL_PRICES_USD: Record<string, ModelPrice> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, source: "Anthropic (tarif public)" },
  "claude-sonnet-5-5": { input: 2, output: 10, source: "Anthropic (tarif public)" },
  "claude-opus-5-5": { input: 4, output: 20, source: "Anthropic (tarif public)" },
  "qwen3-vl-flash": { input: 0.063, output: 0.5, source: "Alibaba Model Studio, indicatif" },
  "qwen3-vl-plus": { input: 0.2, output: 1.6, source: "Alibaba Model Studio, indicatif" },
  "glm-4.6v": { input: 0.3, output: 0.9, source: "Z.ai / OpenRouter, indicatif" },
  "kimi-k2.6": { input: 0.95, output: 4, source: "Moonshot, indicatif" },
};

/**
 * Forme canonique d'un identifiant de modèle pour la recherche de prix :
 * « anthropic/claude-haiku-5.5 » (passerelle), « claude-haiku-5-5-20261001 » (version datée),
 * « z-ai/glm-4.6v:nitro » (variante OpenRouter) et « GLM-4.6V » renvoient au même modèle.
 */
export function canonicalModel(model: string): string {
  let m = model.trim().toLowerCase();
  m = m.slice(m.lastIndexOf("/") + 1); // préfixe du fournisseur d'origine
  const colon = m.indexOf(":");
  if (colon > 0) m = m.slice(0, colon); // variante (:free, :nitro…)
  m = m.replace(/\./g, "-");
  // Instantané daté ou alias : -20261001, -2026-10-01, -latest
  return m.replace(/-(\d{8}|\d{4}-\d{2}-\d{2}|latest)$/, "");
}

const CANONICAL_PRICES = new Map(Object.entries(MODEL_PRICES_USD).map(([k, v]) => [canonicalModel(k), v]));

/** Prix d'un modèle ; null s'il n'est pas dans la table. */
export function modelPrice(model: string | null | undefined): ModelPrice | null {
  if (!model) return null;
  return CANONICAL_PRICES.get(canonicalModel(model)) ?? null;
}

/**
 * Coût en dollars d'après les jetons facturés ; null si le modèle est inconnu ou les jetons absents.
 * Plusieurs noms peuvent être proposés (modèle renvoyé par l'API, puis modèle demandé) : le premier connu sert.
 */
export function estimateCostUsd(model: string | null | readonly (string | null)[], inputTokens: number | null, outputTokens: number | null): number | null {
  if (inputTokens === null || outputTokens === null) return null;
  const names = Array.isArray(model) ? model : [model as string | null];
  const price = names.map((m) => modelPrice(m)).find((p) => p !== null) ?? null;
  if (!price) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/** « 0,0194 $ », « 0,00031 $ », ou « coût inconnu » */
export function formatUsd(cost: number | null): string {
  if (cost === null || !Number.isFinite(cost)) return "coût inconnu";
  const digits = cost === 0 ? 2 : cost < 0.001 ? 6 : cost < 0.1 ? 4 : 3;
  return `${cost.toFixed(digits).replace(".", ",")} $`;
}
