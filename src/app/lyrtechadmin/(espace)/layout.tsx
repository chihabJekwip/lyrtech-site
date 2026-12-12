import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, NavLinks } from "@/components/admin/AdminNav";
import { Loading } from "@/components/admin/ui";
import { LogoSymbol } from "@/components/brand/Logo";
import { requireAdmin } from "@/lib/admin/auth.ts";

/** Espace connecté : menu latéral, puis la page. Chaque page vérifie elle-même l'accès (requireAdmin). */
export default function EspaceLayout({ children }: LayoutProps<"/lyrtechadmin">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="border-b border-beton-3 bg-beton-2/50 lg:sticky lg:top-0 lg:h-svh lg:w-56 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:py-5">
          <Link href="/lyrtechadmin" className="flex items-center gap-2">
            <LogoSymbol className="h-8 w-auto text-encre" />
            <span className="font-semibold">
              Lyrtech <span className="font-normal text-encre-2">admin</span>
            </span>
          </Link>
          <Suspense fallback={null}>
            <UserBox className="lg:hidden" />
          </Suspense>
        </div>
        <div className="px-2 pb-2 lg:pb-0">
          <Suspense fallback={<NavLinks />}>
            <AdminNav />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <UserBox className="hidden lg:absolute lg:inset-x-0 lg:bottom-0 lg:block lg:border-t lg:border-beton-3 lg:px-4 lg:py-3" />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-5 lg:px-8 lg:py-7">
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </main>
    </div>
  );
}

async function UserBox({ className }: { className: string }) {
  const { session } = await requireAdmin();
  return (
    <div className={className}>
      <p className="truncate text-xs text-encre-2" title={session.email}>
        {session.email}
      </p>
      <form action="/lyrtechadmin/auth/deconnexion" method="post">
        <button type="submit" className="text-xs text-encre-2 underline hover:text-encre">
          Se déconnecter
        </button>
      </form>
    </div>
  );
}
