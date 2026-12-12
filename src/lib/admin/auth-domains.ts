/**
 * Domaines autorisés pour la connexion à l'administration.
 * À garder identique à private.email_domain_allowed (migration 20261212000100).
 */
export const ADMIN_EMAIL_DOMAINS = ["lyrtech.ma", "ekwip.ma"] as const;

export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const match = /^[^@\s]+@([^@\s]+)$/.exec(normalized);
  return !!match && (ADMIN_EMAIL_DOMAINS as readonly string[]).includes(match[1]);
}
