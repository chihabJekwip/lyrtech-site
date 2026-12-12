/**
 * Montant en toutes lettres, en dirhams et centimes, orthographe traditionnelle :
 * « vingt et un », « quatre-vingts », « deux cents », « deux cent mille », « mille » invariable,
 * « deux millions de dirhams ».
 */

const UNITS = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf",
];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function below100(n: number, final: boolean): string {
  if (n < 20) return UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (t <= 6) {
    if (u === 0) return TENS[t];
    if (u === 1) return `${TENS[t]} et un`;
    return `${TENS[t]}-${UNITS[u]}`;
  }
  if (t === 7) return u === 1 ? "soixante et onze" : `soixante-${UNITS[10 + u]}`;
  if (t === 8) return u === 0 ? (final ? "quatre-vingts" : "quatre-vingt") : `quatre-vingt-${UNITS[u]}`;
  return `quatre-vingt-${UNITS[10 + u]}`;
}

/** 0 à 999. « final » : le nombre n'est pas suivi de « mille » (accord de cents et quatre-vingts). */
function below1000(n: number, final: boolean): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return below100(r, final);
  const hundred = h === 1 ? "cent" : `${UNITS[h]} cent${r === 0 && final ? "s" : ""}`;
  return r === 0 ? hundred : `${hundred} ${below100(r, final)}`;
}

/** Entier positif en toutes lettres (jusqu'à 999 999 999 999). */
export function integerInWords(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0 || n > 999_999_999_999) throw new RangeError("Nombre hors limites");
  if (n === 0) return "zéro";
  const parts: string[] = [];
  const billions = Math.floor(n / 1_000_000_000);
  const millions = Math.floor((n % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  if (billions) parts.push(`${below1000(billions, true)} milliard${billions > 1 ? "s" : ""}`);
  if (millions) parts.push(`${below1000(millions, true)} million${millions > 1 ? "s" : ""}`);
  if (thousands) parts.push(thousands === 1 ? "mille" : `${below1000(thousands, false)} mille`);
  if (rest) parts.push(below1000(rest, true));
  return parts.join(" ");
}

/** 123456 centimes -> « Mille deux cent trente-quatre dirhams et cinquante-six centimes » */
export function amountInWords(cents: number | bigint): string {
  const v = BigInt(cents);
  if (v < 0n) return `Moins ${lowerFirst(amountInWords(-v))}`;
  const dh = Number(v / 100n);
  const c = Number(v % 100n);
  // « de » après un nombre rond de millions ou de milliards : « deux millions de dirhams »
  const roundLarge = dh >= 1_000_000 && dh % 1_000_000 === 0;
  let text = `${integerInWords(dh)} ${roundLarge ? "de " : ""}dirham${dh > 1 ? "s" : ""}`;
  if (c > 0) text += ` et ${integerInWords(c)} centime${c > 1 ? "s" : ""}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
