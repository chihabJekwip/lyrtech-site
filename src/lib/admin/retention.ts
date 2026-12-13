import { divRound, parseScaled } from "./decimal.ts";

/**
 * Retenue de garantie : même règle que private.compute_retention (migration 20261214000510).
 * - désactivée tant qu'aucun taux n'est fixé sur le devis d'origine (aucun taux par défaut) ;
 * - base par défaut : TTC de la facture (choix documenté dans supabase/README.md) ; HT au choix ;
 * - plafond facultatif en % du marché (devis + avenants acceptés, même base), déduction faite des retenues des
 *   autres factures émises du marché ;
 * - pas de retenue par défaut sur une facture d'acompte (activable facture par facture).
 */

export type RetentionBase = "ht" | "ttc";

export const RETENTION_BASE_LABELS: Record<RetentionBase, string> = {
  ht: "Montant HT",
  ttc: "Montant TTC",
};

export const DEFAULT_RETENTION_BASE: RetentionBase = "ttc";

export interface RetentionTerms {
  pct: string | number;
  capPct?: string | number | null;
  base: RetentionBase;
}

export function computeRetention(
  terms: RetentionTerms | null,
  invoice: { htCents: number; ttcCents: number },
  contract?: { htCents: number; ttcCents: number; otherRetentionCents: number },
): number {
  if (!terms) return 0;
  const pct = parseScaled(terms.pct, 2);
  if (pct === null || pct <= 0n) return 0;
  const base = BigInt(terms.base === "ht" ? invoice.htCents : invoice.ttcCents);
  if (base <= 0n) return 0;
  let ret = divRound(base * pct, 10000n);
  const cap = terms.capPct === null || terms.capPct === undefined || terms.capPct === "" ? null : parseScaled(terms.capPct, 2);
  if (cap !== null && contract) {
    const capCents = divRound(BigInt(terms.base === "ht" ? contract.htCents : contract.ttcCents) * cap, 10000n);
    const left = capCents - BigInt(contract.otherRetentionCents);
    ret = ret < left ? ret : left < 0n ? 0n : left;
  }
  return Number(ret);
}
