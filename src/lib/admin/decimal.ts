/**
 * Arithmétique décimale exacte (entiers BigInt mis à l'échelle) pour les montants, quantités et taux.
 * Aucun calcul monétaire ne passe par des flottants.
 */

/** Convertit « 1 234,5 », « 1234.50 » ou 12.5 en entier mis à l'échelle (scale = nombre de décimales). */
export function parseScaled(value: string | number | null | undefined, scale: number): bigint | null {
  if (value === null || value === undefined) return null;
  let s = typeof value === "number" ? numberToPlain(value) : value;
  s = s.replace(/[\s  ]/g, "").replace(",", ".");
  if (s === "" || s === "-" || s === ".") return null;
  const m = /^(-)?(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === "" && (m[3] ?? "") === "")) return null;
  const negative = m[1] === "-";
  const intPart = m[2] || "0";
  const frac = m[3] ?? "";
  const unit = 10n ** BigInt(scale);
  let scaled = BigInt(intPart) * unit;
  if (frac.length <= scale) {
    scaled += BigInt((frac + "0".repeat(scale)).slice(0, scale) || "0");
  } else {
    // Plus de décimales que l'échelle : arrondi au plus proche (demi vers l'extérieur)
    const kept = BigInt(frac.slice(0, scale) || "0");
    const nextDigit = Number(frac[scale]);
    scaled += kept + (nextDigit >= 5 ? 1n : 0n);
  }
  return negative ? -scaled : scaled;
}

function numberToPlain(n: number): string {
  if (!Number.isFinite(n)) return "";
  // Évite la notation scientifique pour les petits et grands nombres
  return n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
}

/** Division entière arrondie au plus proche, les demis s'éloignant de zéro (comme round() de Postgres). */
export function divRound(num: bigint, den: bigint): bigint {
  if (den === 0n) throw new Error("Division par zéro");
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  if (num >= 0n) return (2n * num + den) / (2n * den);
  return -((2n * -num + den) / (2n * den));
}

/** Entier mis à l'échelle vers chaîne décimale (« 1.500 » pour 1500n à l'échelle 3), sans zéros inutiles si trim. */
export function scaledToString(value: bigint, scale: number, trim = true): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const unit = 10n ** BigInt(scale);
  const int = abs / unit;
  let frac = (abs % unit).toString().padStart(scale, "0");
  if (trim) frac = frac.replace(/0+$/, "");
  return `${negative ? "-" : ""}${int}${frac ? `.${frac}` : ""}`;
}
