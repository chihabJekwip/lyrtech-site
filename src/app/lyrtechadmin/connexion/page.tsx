import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LogoSymbol } from "@/components/brand/Logo";
import { Alert, buttonClass } from "@/components/admin/ui";
import { signInWithGoogle } from "@/lib/admin/actions/session.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";
import { getSupabaseEnv } from "@/lib/admin/supabase/env.ts";

export const metadata: Metadata = { title: "Connexion" };

const ERRORS: Record<string, string> = {
  domaine: "Utilisez votre compte Google @lyrtech.ma ou @ekwip.ma.",
  non_autorise: "Ce compte n'est pas dans la liste des administrateurs. Demandez à un administrateur de vous ajouter.",
  google: "La connexion se fait uniquement avec un compte Google.",
  oauth: "La connexion Google n'a pas abouti. Réessayez.",
  non_configure: "La base de données n'est pas encore configurée.",
};

export default function LoginPage({ searchParams }: PageProps<"/lyrtechadmin/connexion">) {
  return (
    <main className="grid flex-1 place-items-center px-4 py-16">
      <div className="w-full max-w-sm rounded-[2px] border border-beton-3 bg-beton-2/60 p-6">
        <div className="flex items-center gap-3">
          <LogoSymbol className="h-12 w-auto text-encre" />
          <div>
            <p className="text-lg font-semibold">Lyrtech</p>
            <p className="text-encre-2">Administration</p>
          </div>
        </div>
        <Suspense fallback={<p className="mt-6 text-encre-2">Chargement…</p>}>
          <LoginBox searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginBox({ searchParams }: { searchParams: PageProps<"/lyrtechadmin/connexion">["searchParams"] }) {
  const params = await searchParams;
  const erreur = typeof params.erreur === "string" ? params.erreur : null;
  const suite = typeof params.suite === "string" ? params.suite : "/lyrtechadmin";

  if (!getSupabaseEnv()) {
    return (
      <div className="mt-6 grid gap-3">
        <Alert tone="warning">
          La base de données n&apos;est pas encore configurée. Renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY (voir
          supabase/README.md).
        </Alert>
      </div>
    );
  }

  if (!erreur) {
    const check = await checkAdmin();
    if (check.ok) redirect(suite.startsWith("/lyrtechadmin") ? suite : "/lyrtechadmin");
  }

  return (
    <div className="mt-6 grid gap-4">
      {erreur ? <Alert>{ERRORS[erreur] ?? "Connexion impossible."}</Alert> : null}
      <p className="text-encre-2">Accès réservé à l&apos;équipe, avec un compte Google @lyrtech.ma ou @ekwip.ma.</p>
      <form action={signInWithGoogle}>
        <input type="hidden" name="suite" value={suite} />
        <button type="submit" className={`${buttonClass.primary} w-full py-2`}>
          Se connecter avec Google
        </button>
      </form>
    </div>
  );
}
