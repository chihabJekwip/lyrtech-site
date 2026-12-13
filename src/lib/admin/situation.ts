import { divRound, parseScaled } from "./decimal.ts";
import { computeTotals, type DocumentTotals } from "./totals.ts";

/**
 * Facture de situation : aperçu calculé dans le navigateur, avec la même règle que la base
 * (public.save_progress_invoice et private.situation_lines_compute, migration 20261214000510). La base reste
 * l'autorité : elle recalcule tout à l'enregistrement et à l'émission.
 *
 * - cumul d'une ligne = arrondi(HT de la ligne au marché × avancement %) ;
 * - travaux de la période = cumul − cumul de la dernière situation émise (jamais négatif : l'avancement ne recule pas) ;
 * - remboursement des acomptes, par taux : cumul dû = min(acomptes, arrondi(acomptes × travaux cumulés / marché)),
 *   moins ce qui a déjà été remboursé sur les situations précédentes.
 */

export interface SituationSourceLine {
  id: string;
  designation: string;
  vatRate: string;
  lineHtCents: number;
  previousPct: string;
  previousHtCents: number;
}

export interface SituationLineResult {
  id: string;
  progressPct: string;
  cumulHtCents: number;
  periodHtCents: number;
  /** Avancement en recul (refusé par la base) */
  backwards: boolean;
}

export interface SituationResult {
  lines: SituationLineResult[];
  /** Remboursement des acomptes de la période, par taux (montant positif = déduit) */
  deductions: { rate: string; cents: number }[];
  totals: DocumentTotals;
  /** Avancement global cumulé du marché, en centièmes de point */
  globalBp: number;
}

/** Clé de taux normalisée (« 20 », « 5.5 ») */
export function rateKey(rate: string | number): string {
  const bp = parseScaled(rate, 2) ?? 0n;
  const int = bp / 100n;
  const frac = (bp % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  return frac ? `${int}.${frac}` : `${int}`;
}

export function computeSituation(
  source: SituationSourceLine[],
  progress: Record<string, string | undefined>,
  depositsByRate: Record<string, number>,
  previousDeductionsByRate: Record<string, number>,
): SituationResult {
  const byRate = new Map<string, { marche: bigint; cumul: bigint }>();
  let marche = 0n;
  let cumulAll = 0n;
  const lines = source.map<SituationLineResult>((l) => {
    const raw = progress[l.id];
    const pctBp = parseScaled(raw === undefined || raw === "" ? l.previousPct : raw, 2) ?? 0n;
    const clamped = pctBp < 0n ? 0n : pctBp > 10000n ? 10000n : pctBp;
    const cumul = divRound(BigInt(l.lineHtCents) * clamped, 10000n);
    const key = rateKey(l.vatRate);
    const bucket = byRate.get(key) ?? { marche: 0n, cumul: 0n };
    bucket.marche += BigInt(l.lineHtCents);
    bucket.cumul += cumul;
    byRate.set(key, bucket);
    marche += BigInt(l.lineHtCents);
    cumulAll += cumul;
    return {
      id: l.id,
      progressPct: (Number(clamped) / 100).toString(),
      cumulHtCents: Number(cumul),
      periodHtCents: Number(cumul) - l.previousHtCents,
      backwards: clamped < (parseScaled(l.previousPct, 2) ?? 0n),
    };
  });

  const rates = new Set([...byRate.keys(), ...Object.keys(depositsByRate).map(rateKey), ...Object.keys(previousDeductionsByRate).map(rateKey)]);
  const deposits = normalizeRates(depositsByRate);
  const already = normalizeRates(previousDeductionsByRate);
  const deductions: { rate: string; cents: number }[] = [];
  for (const rate of rates) {
    const b = byRate.get(rate);
    const a = BigInt(deposits[rate] ?? 0);
    let due = 0n;
    if (b && b.marche !== 0n) {
      due = divRound(a * b.cumul, b.marche);
      if (due > a) due = a;
    }
    const period = Number(due) - (already[rate] ?? 0);
    if (period !== 0) deductions.push({ rate, cents: period });
  }
  deductions.sort((x, y) => Number(y.rate) - Number(x.rate));

  const totals = computeTotals([
    ...lines
      .map((l, i) => ({ l, s: source[i] }))
      .filter(({ l }) => l.periodHtCents !== 0)
      .map(({ l, s }) => ({ kind: "article" as const, quantity: "1", unitPriceCents: l.periodHtCents, vatRate: s.vatRate })),
    ...deductions.map((d) => ({ kind: "deduction" as const, quantity: "1", unitPriceCents: -d.cents, vatRate: d.rate })),
  ]);

  return { lines, deductions, totals, globalBp: marche > 0n ? Number(divRound(cumulAll * 10000n, marche)) : 0 };
}

function normalizeRates(values: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(values)) out[rateKey(k)] = (out[rateKey(k)] ?? 0) + Number(v);
  return out;
}
