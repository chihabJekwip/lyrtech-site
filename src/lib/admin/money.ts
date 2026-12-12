import { divRound, parseScaled, scaledToString } from "./decimal.ts";

/** Espace insécable utilisée comme séparateur de milliers (lisible à l'écran et dans les PDF). */
const NBSP = " ";

function group(int: string) {
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 123456 -> « 1 234,56 » */
export function formatCents(cents: number | bigint): string {
  const v = BigInt(cents);
  const negative = v < 0n;
  const abs = negative ? -v : v;
  const int = (abs / 100n).toString();
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${group(int)},${frac}`;
}

/** 123456 -> « 1 234,56 MAD » */
export function formatMad(cents: number | bigint): string {
  return `${formatCents(cents)}${NBSP}MAD`;
}

/** « 1 234,56 » ou « 1234.5 » -> 123456 ; null si la saisie n'est pas un montant. */
export function parseCents(input: string | number | null | undefined): number | null {
  const v = parseScaled(input, 2);
  return v === null ? null : Number(v);
}

/** Centimes -> valeur de saisie « 1234,56 » (sans séparateur de milliers). */
export function centsToInput(cents: number | bigint): string {
  return scaledToString(BigInt(cents), 2, false).replace(".", ",");
}

/** Quantité ou taux -> affichage français sans zéros inutiles (« 1,5 », « 20 »). */
export function formatDecimal(value: string | number, scale = 3): string {
  const v = parseScaled(value, scale);
  if (v === null) return "";
  const [int, frac] = scaledToString(v, scale).split(".");
  const negative = int.startsWith("-");
  const digits = negative ? int.slice(1) : int;
  return `${negative ? "-" : ""}${group(digits)}${frac ? `,${frac}` : ""}`;
}

/** Taux en pourcentage -> « 20 % » */
export function formatRate(rate: string | number): string {
  return `${formatDecimal(rate, 2)}${NBSP}%`;
}

/** Montant × taux en pourcentage, arrondi au centime. */
export function percentOf(cents: number | bigint, ratePct: string | number): number {
  const bp = parseScaled(ratePct, 2) ?? 0n;
  return Number(divRound(BigInt(cents) * bp, 10000n));
}
