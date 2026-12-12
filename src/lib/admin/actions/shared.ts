import "server-only";

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  fields?: Record<string, string>;
}

/** Texte nettoyé d'un champ de formulaire, ou null s'il est vide */
export function field(fd: FormData, name: string, max = 500): string | null {
  const v = fd.get(name);
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t === "" ? null : t;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
}

/** Message lisible à partir d'une erreur Supabase / Postgres */
export function dbMessage(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return "Erreur inconnue.";
  switch (error.code) {
    case "42501":
      return "Accès refusé.";
    case "23503":
      return "Cet élément est utilisé par d'autres enregistrements : il ne peut pas être supprimé.";
    case "23505":
      return "Cette valeur existe déjà.";
    case "23514":
      return `Valeur refusée par la base (${error.message ?? "contrôle"}).`;
    case "P0001":
    case "P0002":
      return error.message ?? "Opération refusée.";
    default:
      return error.message ? `Erreur : ${error.message}` : "Erreur inconnue.";
  }
}
