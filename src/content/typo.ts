/**
 * Typographie française : espaces insécables avant les ponctuations hautes, entre les groupes de chiffres
 * et entre un nombre et son unité, pour éviter les retours à la ligne mal placés (« 180 » / « 000 DH », « extensions » / « : »).
 */
const NBSP = " ";

export function typo(text: string) {
  let s = text.replace(/ ([:;?!»])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);
  // Groupes de chiffres : répété pour les nombres à plusieurs groupes
  for (let i = 0; i < 3; i++) s = s.replace(/(\d) (\d{3})(?!\d)/g, `$1${NBSP}$2`);
  return s.replace(/(\d) (?=(?:kWc|kWh|kW|MW|Wc|DH|%|V\b|W\b|m\b|mètres|Gbit|pixels|ans|centimes|cm)\b|%)/g, `$1${NBSP}`);
}

/** Applique `typo` à toutes les chaînes d'un objet de contenu (les chemins et identifiants n'ont pas d'espaces) */
export function withTypo<T>(value: T): T {
  if (typeof value === "string") return typo(value) as T;
  if (Array.isArray(value)) return value.map((v) => withTypo(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withTypo(v)])) as T;
  }
  return value;
}
