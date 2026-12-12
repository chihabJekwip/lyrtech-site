import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isAllowedAdminEmail } from "./auth-domains.ts";
import { createSupabaseServerClient, type SupabaseServerClient } from "./supabase/server.ts";

export interface AdminSession {
  email: string;
  role: "admin";
  fullName: string | null;
}

type Check =
  | { ok: true; session: AdminSession; supabase: SupabaseServerClient }
  | { ok: false; reason: "non_configure" | "non_connecte" | "domaine" | "google" | "non_autorise" };

/**
 * Couche d'accès : vérifie la session côté serveur (jeton validé par Supabase), le domaine,
 * la connexion Google et la présence active dans la liste blanche. Une fois par requête.
 */
export const checkAdmin = cache(async (): Promise<Check> => {
  // Toujours évalué à la requête, jamais figé au moment du build
  await connection();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, reason: "non_configure" };
  return verifyAdmin(supabase);
});

/** Vérifications sur un client Supabase déjà créé (utilisé aussi par le retour OAuth) */
export async function verifyAdmin(supabase: SupabaseServerClient): Promise<Check> {
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return { ok: false, reason: "non_connecte" };
  const email = String(claims.email ?? "").toLowerCase();
  if (!isAllowedAdminEmail(email)) return { ok: false, reason: "domaine" };
  if ((claims.app_metadata as { provider?: string } | undefined)?.provider !== "google") return { ok: false, reason: "google" };
  const { data: row } = await supabase.from("admin_users").select("email, role, full_name, active").eq("email", email).maybeSingle();
  if (!row || !row.active) return { ok: false, reason: "non_autorise" };
  return { ok: true, session: { email, role: row.role, fullName: row.full_name }, supabase };
}

/** À appeler en tête de chaque page, action et route de l'administration. */
export async function requireAdmin(): Promise<{ session: AdminSession; supabase: SupabaseServerClient }> {
  const check = await checkAdmin();
  if (check.ok) return { session: check.session, supabase: check.supabase };
  if (check.reason === "non_configure" || check.reason === "non_connecte") redirect("/lyrtechadmin/connexion");
  redirect(`/lyrtechadmin/auth/deconnexion?erreur=${check.reason}`);
}
