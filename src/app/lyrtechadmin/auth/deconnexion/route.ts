import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/admin/supabase/server.ts";

const REASONS = new Set(["domaine", "non_autorise", "google"]);

async function signOut(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  const erreur = request.nextUrl.searchParams.get("erreur");
  const target = new URL("/lyrtechadmin/connexion", request.nextUrl.origin);
  if (erreur && REASONS.has(erreur)) target.searchParams.set("erreur", erreur);
  return NextResponse.redirect(target, { status: 303 });
}

/** Déconnexion (bouton du menu) */
export async function POST(request: NextRequest) {
  return signOut(request);
}

/** Déconnexion forcée après un refus d'accès (redirection du proxy ou de la couche d'accès) */
export async function GET(request: NextRequest) {
  return signOut(request);
}
