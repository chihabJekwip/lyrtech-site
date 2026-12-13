import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAllowedAdminEmail } from "@/lib/admin/auth-domains.ts";
import { getSupabaseEnv } from "@/lib/admin/supabase/env.ts";

/**
 * Garde de l'administration (/lyrtechadmin) : rafraîchit la session Supabase et refuse, avant tout rendu,
 * les visiteurs non connectés, les comptes hors domaines @lyrtech.ma / @ekwip.ma et les connexions non Google.
 * La liste blanche est vérifiée ensuite côté serveur (src/lib/admin/auth.ts) et par la RLS de la base.
 */
export async function proxy(request: NextRequest) {
  // Fichiers de l'application installable (manifeste, service worker, icônes) : sans donnée, chargés par le
  // navigateur sans les cookies de session (manifeste, icônes) ou au moment d'une mise à jour. Pas de redirection.
  if (isPwaFile(request.nextUrl.pathname)) return NextResponse.next();
  const env = getSupabaseEnv();
  let response = NextResponse.next({ request });
  // Projet Supabase non configuré : la page de connexion l'indique
  if (!env) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const path = request.nextUrl.pathname;
  const isPublic = path === "/lyrtechadmin/connexion" || path.startsWith("/lyrtechadmin/auth/");
  if (isPublic) return response;

  const redirectTo = (pathname: string, params: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = new URLSearchParams(params).toString();
    const redirect = NextResponse.redirect(url);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!claims) return redirectTo("/lyrtechadmin/connexion", { suite: path });

  const provider = (claims.app_metadata as { provider?: string } | undefined)?.provider;
  if (!isAllowedAdminEmail(claims.email as string | undefined)) return redirectTo("/lyrtechadmin/auth/deconnexion", { erreur: "domaine" });
  if (provider !== "google") return redirectTo("/lyrtechadmin/auth/deconnexion", { erreur: "google" });

  return response;
}

function isPwaFile(path: string): boolean {
  return path === "/lyrtechadmin/sw.js" || path === "/lyrtechadmin/manifest.webmanifest" || /^\/lyrtechadmin\/icons\/[a-z0-9-]+\.png$/.test(path);
}

export const config = {
  matcher: ["/lyrtechadmin/:path*"],
};
