import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CaptureClient } from "@/components/admin/capture/CaptureClient";
import { LogoSymbol } from "@/components/brand/Logo";
import { requireAdmin } from "@/lib/admin/auth.ts";

export const metadata: Metadata = { title: "Capturer un document" };

/**
 * Capture photo. Page volontairement sans aucune donnée (ni client, ni montant, ni e-mail) : c'est la seule que
 * le service worker garde pour le hors-ligne. Accès vérifié par le proxy, par AccessCheck ci-dessous et, pour
 * l'envoi, par la route /lyrtechadmin/captures/envoi.
 */
export default function CapturePage() {
  return (
    <main className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-5 px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-3 border-b border-beton-3 pb-3">
        <Link href="/lyrtechadmin" className="flex items-center gap-2">
          <LogoSymbol className="h-8 w-auto text-encre" />
          <span className="font-semibold">
            Lyrtech <span className="font-normal text-encre-2">admin</span>
          </span>
        </Link>
        <Link href="/lyrtechadmin/captures" className="text-encre-2 underline hover:text-encre">
          Captures envoyées
        </Link>
      </header>
      <div>
        <h1 className="text-[1.375rem] font-semibold leading-tight tracking-tight [font-stretch:88%]">Capturer un document</h1>
        <p className="mt-1 text-encre-2">
          Bon de commande, liste manuscrite, plan annoté ou devis fournisseur : l&apos;IA en tire un brouillon de devis que vous relisez. Rien
          n&apos;est envoyé au client.
        </p>
      </div>
      <CaptureClient />
      <Suspense fallback={null}>
        <AccessCheck />
      </Suspense>
    </main>
  );
}

/** Revérifie la liste blanche (redirige vers la connexion sinon) ; n'affiche rien. */
async function AccessCheck() {
  await requireAdmin();
  return null;
}
