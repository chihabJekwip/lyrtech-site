import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, MobileTabBar, NavLinks } from "@/components/admin/AdminNav";
import { Loading } from "@/components/admin/ui";
import { LogoSymbol } from "@/components/brand/Logo";
import { requireAdmin } from "@/lib/admin/auth.ts";

/**
 * Espace connecté. Ordinateur : menu latéral. Téléphone : en-tête compact et barre d'onglets en bas (MobileTabBar).
 * Chaque page vérifie elle-même l'accès (requireAdmin).
 */
export default function EspaceLayout({ children }: LayoutProps<"/lyrtechadmin">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="hidden border-r border-beton-3 bg-beton-2/50 lg:sticky lg:top-0 lg:block lg:h-svh lg:w-56 lg:shrink-0">
        <div className="px-4 py-5">
          <Brand />
        </div>
        <div className="px-2">
          <Suspense fallback={<NavLinks />}>
            <AdminNav />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <div className="absolute inset-x-0 bottom-0 border-t border-beton-3 px-4 py-3">
            <UserBox />
          </div>
        </Suspense>
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-beton-3 bg-beton/95 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur lg:hidden">
        <Brand />
      </header>
      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 lg:px-8 lg:py-7">
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </main>
      <Suspense fallback={null}>
        <MobileTabBar
          account={
            <Suspense fallback={null}>
              <UserBox />
            </Suspense>
          }
        />
      </Suspense>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/lyrtechadmin" className="flex items-center gap-2">
      <LogoSymbol className="h-8 w-auto text-encre" />
      <span className="font-semibold">
        Lyrtech <span className="font-normal text-encre-2">admin</span>
      </span>
    </Link>
  );
}

async function UserBox() {
  const { session } = await requireAdmin();
  return (
    <>
      <p className="truncate text-xs text-encre-2" title={session.email}>
        {session.email}
      </p>
      <form action="/lyrtechadmin/auth/deconnexion" method="post">
        <button type="submit" className="text-xs text-encre-2 underline hover:text-encre">
          Se déconnecter
        </button>
      </form>
    </>
  );
}
