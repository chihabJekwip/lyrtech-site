import { NextResponse, type NextRequest } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth.ts";
import { createSupabaseServerClient } from "@/lib/admin/supabase/server.ts";

/** Retour de Google via Supabase Auth : échange du code contre une session, puis contrôle d'accès. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const go = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  const suite = url.searchParams.get("suite") ?? "";
  const next = suite.startsWith("/lyrtechadmin") && !suite.startsWith("//") ? suite : "/lyrtechadmin";

  const supabase = await createSupabaseServerClient();
  if (!supabase) return go("/lyrtechadmin/connexion?erreur=non_configure");
  const code = url.searchParams.get("code");
  if (!code) return go("/lyrtechadmin/connexion?erreur=oauth");
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return go("/lyrtechadmin/connexion?erreur=oauth");

  const check = await verifyAdmin(supabase);
  if (!check.ok) {
    await supabase.auth.signOut();
    return go(`/lyrtechadmin/connexion?erreur=${check.reason}`);
  }
  return go(next);
}
