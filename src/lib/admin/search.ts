import { parseCents } from "./money.ts";

/** Montant recherché si la saisie ressemble à un montant (« 5 250,00 », « 5250 », « 5250.5 ») ; sinon null */
export function searchAmount(q: string): number | null {
  const t = q.trim();
  if (!/^\d[\d\s  .,]*$/.test(t)) return null;
  // « 1.234,56 » ou « 1,234.56 » : on ne garde que le dernier séparateur comme décimal
  const normalized = t.replace(/[\s  ]/g, "");
  const last = Math.max(normalized.lastIndexOf(","), normalized.lastIndexOf("."));
  const candidate = last >= 0 && normalized.length - last - 1 <= 2 ? `${normalized.slice(0, last).replace(/[.,]/g, "")}.${normalized.slice(last + 1)}` : normalized.replace(/[.,]/g, "");
  const cents = parseCents(candidate);
  return cents !== null && cents > 0 ? cents : null;
}
