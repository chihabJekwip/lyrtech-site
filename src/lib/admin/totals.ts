import { divRound, parseScaled } from "./decimal.ts";

/**
 * Calcul des totaux d'un devis, bon de commande, facture ou avoir.
 * Règle identique à private.refresh_document_totals (migration 20261212000200) :
 * - HT de ligne = arrondi(quantité × PU HT × (1 − remise %)) au centime ;
 * - TVA = pour chaque taux, arrondi(somme des HT du taux × taux %) au centime ;
 * - TTC = HT + TVA.
 * Les lignes de déduction (acomptes remboursés, factures précédentes déduites : V2) ont un prix négatif et entrent
 * dans le HT de leur taux.
 * Les arrondis se font au plus proche, les demis s'éloignant de zéro.
 */

export type LineKind = "article" | "section" | "texte" | "deduction";

/** Lignes chiffrées : elles entrent dans les totaux */
export function isPricedLine(kind: LineKind): boolean {
  return kind === "article" || kind === "deduction";
}

export interface LineAmountsInput {
  kind: LineKind;
  quantity: string | number;
  unitPriceCents: number | bigint;
  discountPct?: string | number | null;
  vatRate: string | number;
}

export interface VatBucket {
  /** Taux en pourcentage, sous forme de chaîne normalisée (« 20 », « 7 », « 5.5 ») */
  rate: string;
  baseCents: number;
  vatCents: number;
}

export interface DocumentTotals {
  /** HT de chaque ligne (0 pour les sections et les textes) */
  lineHtCents: number[];
  /** Sous-total HT de chaque section, indexé par la position de la ligne de section */
  sectionSubtotals: Record<number, number>;
  vat: VatBucket[];
  htCents: number;
  vatCents: number;
  ttcCents: number;
}

const QTY_SCALE = 3;
const PCT_SCALE = 2;

function scaled(value: string | number | null | undefined, scale: number): bigint {
  return parseScaled(value ?? 0, scale) ?? 0n;
}

/** HT d'une ligne, en centimes */
export function lineHtCents(line: LineAmountsInput): number {
  if (!isPricedLine(line.kind)) return 0;
  const qty = scaled(line.quantity, QTY_SCALE); // millièmes
  const discount = scaled(line.discountPct, PCT_SCALE); // centièmes de pour cent
  const price = BigInt(line.unitPriceCents);
  const num = qty * price * (10000n - discount);
  return Number(divRound(num, 1000n * 10000n));
}

function rateKey(rate: string | number): { key: string; bp: bigint } {
  const bp = scaled(rate, PCT_SCALE);
  const int = bp / 100n;
  const frac = (bp % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  return { key: frac ? `${int}.${frac}` : `${int}`, bp };
}

export function computeTotals(lines: LineAmountsInput[]): DocumentTotals {
  const lineHt: number[] = [];
  const sectionSubtotals: Record<number, number> = {};
  const buckets = new Map<string, { bp: bigint; base: bigint }>();
  let currentSection: number | null = null;

  lines.forEach((line, index) => {
    if (line.kind === "section") {
      currentSection = index;
      sectionSubtotals[index] = 0;
      lineHt.push(0);
      return;
    }
    const ht = lineHtCents(line);
    lineHt.push(ht);
    if (!isPricedLine(line.kind)) return;
    if (currentSection !== null) sectionSubtotals[currentSection] += ht;
    const { key, bp } = rateKey(line.vatRate);
    const bucket = buckets.get(key) ?? { bp, base: 0n };
    bucket.base += BigInt(ht);
    buckets.set(key, bucket);
  });

  const vat: VatBucket[] = [...buckets.entries()]
    .sort((a, b) => (a[1].bp < b[1].bp ? 1 : a[1].bp > b[1].bp ? -1 : 0))
    .map(([rate, { bp, base }]) => ({
      rate,
      baseCents: Number(base),
      vatCents: Number(divRound(base * bp, 10000n)),
    }));

  const htCents = vat.reduce((s, b) => s + b.baseCents, 0);
  const vatCents = vat.reduce((s, b) => s + b.vatCents, 0);
  return { lineHtCents: lineHt, sectionSubtotals, vat, htCents, vatCents, ttcCents: htCents + vatCents };
}
