/**
 * Rapprochement des lignes lues sur la photo avec le catalogue, et du client lu avec les fiches clients.
 * Fait sur le serveur, sans IA : ces données ne quittent pas l'application. Module pur.
 */

/** Minuscules, sans accents ni ponctuation, espaces simples */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/²/g, "2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const STOP = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "a", "au", "aux", "pour", "avec", "sur", "d", "l", "un", "une"]);

/** Mots significatifs : chiffres et lettres séparés (« 16A » -> « 16 a »), pluriels simples ramenés au singulier */
function tokens(s: string): string[] {
  return normalizeText(s)
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .split(" ")
    .filter((t) => t && !STOP.has(t))
    .map((t) => (t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t));
}

/** Nombres écrits (« 2,5 » et « 2.5 » identiques) */
function numbers(s: string): Set<string> {
  return new Set((s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", ".")));
}

function trigrams(s: string): Set<string> {
  const t = ` ${normalizeText(s)} `;
  const out = new Set<string>();
  for (let i = 0; i + 3 <= t.length; i++) out.add(t.slice(i, i + 3));
  return out;
}

function dice<T>(a: Set<T>, b: Set<T>): number {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const x of a) if (b.has(x)) common++;
  return (2 * common) / (a.size + b.size);
}

/**
 * Ressemblance entre deux libellés, de 0 à 1 : moyenne des mots communs (les nombres comptent : « 2.5 mm² »
 * ≠ « 1.5 mm² ») et des trigrammes de caractères (tolère fautes et abréviations).
 */
export function similarity(a: string, b: string): number {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  const words = dice(ta, tb);
  const chars = dice(trigrams(a), trigrams(b));
  // Chaque libellé porte un nombre que l'autre n'a pas (section, calibre, puissance) : pénalité forte
  const na = numbers(a);
  const nb = numbers(b);
  const numberConflict = [...na].some((n) => !nb.has(n)) && [...nb].some((n) => !na.has(n));
  const score = 0.5 * words + 0.5 * chars;
  return numberConflict ? score * 0.5 : score;
}

export const CATALOG_THRESHOLD = 0.55;
export const CLIENT_THRESHOLD = 0.7;

export interface CatalogCandidate {
  id: string;
  designation: string;
}

/** Meilleur article du catalogue pour une désignation lue, s'il dépasse le seuil. */
export function matchCatalog<T extends CatalogCandidate>(designation: string, catalog: T[], threshold = CATALOG_THRESHOLD): { item: T; score: number } | null {
  let best: { item: T; score: number } | null = null;
  for (const item of catalog) {
    const score = similarity(designation, item.designation);
    if (!best || score > best.score) best = { item, score };
  }
  return best && best.score >= threshold ? best : null;
}

export interface ClientCandidate {
  id: string;
  name: string;
  ice: string | null;
}

/** Client existant correspondant au client lu : ICE identique, sinon nom ressemblant. */
export function matchClient<T extends ClientCandidate>(
  read: { name: string | null; ice: string | null },
  clients: T[],
  threshold = CLIENT_THRESHOLD,
): { client: T; score: number; by: "ice" | "nom" } | null {
  if (read.ice) {
    const byIce = clients.find((c) => c.ice && c.ice === read.ice);
    if (byIce) return { client: byIce, score: 1, by: "ice" };
  }
  if (!read.name) return null;
  let best: { client: T; score: number } | null = null;
  for (const c of clients) {
    const score = similarity(read.name, c.name);
    if (!best || score > best.score) best = { client: c, score };
  }
  return best && best.score >= threshold ? { ...best, by: "nom" } : null;
}
