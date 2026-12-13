"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useQueue } from "./capture/LocalQueue";

const LINKS = [
  { href: "/lyrtechadmin", label: "Tableau de bord", exact: true },
  { href: "/lyrtechadmin/devis", label: "Devis" },
  { href: "/lyrtechadmin/bons-de-commande", label: "Bons de commande" },
  { href: "/lyrtechadmin/factures", label: "Factures" },
  { href: "/lyrtechadmin/avoirs", label: "Avoirs" },
  { href: "/lyrtechadmin/clients", label: "Clients" },
  { href: "/lyrtechadmin/chantiers", label: "Chantiers" },
  { href: "/lyrtechadmin/catalogue", label: "Catalogue" },
  { href: "/lyrtechadmin/recherche", label: "Recherche" },
  { href: "/lyrtechadmin/comptabilite", label: "Comptabilité" },
  { href: "/lyrtechadmin/captures", label: "Captures photo" },
  { href: "/lyrtechadmin/parametres", label: "Paramètres" },
];

const isActive = (pathname: string, href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

/** Menu avec l'entrée courante mise en avant (lit l'URL : à placer dans un <Suspense>) */
export function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Même menu sans entrée active, affiché pendant le chargement */
export function NavLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="Administration" className="flex flex-col gap-1">
      {LINKS.map((l) => {
        const active = isActive(pathname, l.href, l.exact);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-[2px] px-3 py-1.5 transition-colors max-lg:py-2.5 max-lg:text-base ${
              active ? "bg-beton-3 font-semibold text-encre" : "text-encre-2 hover:bg-beton-2 hover:text-encre"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

const TABS = [
  { href: "/lyrtechadmin", label: "Accueil", exact: true, icon: "M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/lyrtechadmin/devis", label: "Devis", icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" },
  { href: "/lyrtechadmin/factures", label: "Factures", icon: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/**
 * Téléphone : barre d'onglets en bas de l'écran (Accueil, Devis, Capturer, Factures, Menu), à portée de pouce.
 * Masquée dans les éditeurs (création et modification), qui ont leur propre barre d'enregistrement.
 * `account` : e-mail et déconnexion, rendus côté serveur et affichés dans le menu.
 */
export function MobileTabBar({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const queue = useQueue();
  const waiting = queue?.length ?? 0;

  // Menu refermé à chaque changement de page
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (/\/(nouveau|modifier)$/.test(pathname) || /^\/lyrtechadmin\/captures\/[^/]+$/.test(pathname)) return null;

  const tab = (href: string, label: string, icon: string, exact?: boolean) => {
    const active = isActive(pathname, href, exact);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.6875rem] ${active ? "text-lime" : "text-encre-2"}`}
      >
        <Icon d={icon} />
        {label}
      </Link>
    );
  };

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Fermer le menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="admin-tabbar absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto rounded-t-[6px] border-t border-beton-3 bg-beton-2 px-3 pt-3">
            <NavLinks pathname={pathname} />
            <div className="mt-3 border-t border-beton-3 px-3 py-3">{account}</div>
            <div className="h-16" />
          </div>
        </div>
      ) : null}
      <nav aria-label="Navigation principale" className="admin-tabbar fixed inset-x-0 bottom-0 z-50 border-t border-beton-3 bg-beton/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch">
          {tab(TABS[0].href, TABS[0].label, TABS[0].icon, TABS[0].exact)}
          {tab(TABS[1].href, TABS[1].label, TABS[1].icon)}
          {/* Lien classique : la page de capture fonctionne aussi hors ligne (servie par le service worker) */}
          <a href="/lyrtechadmin/capture" className="relative flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[0.6875rem] text-encre">
            <span className="grid size-9 place-items-center rounded-full bg-lime text-nuit">
              <Icon d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
            </span>
            Capturer
            {waiting ? (
              <span className="absolute right-[calc(50%-1.6rem)] top-0.5 grid min-w-4 place-items-center rounded-full bg-ambre px-1 text-[0.625rem] font-semibold text-nuit" aria-label={`${waiting} photo(s) en attente`}>
                {waiting}
              </span>
            ) : null}
          </a>
          {tab(TABS[2].href, TABS[2].label, TABS[2].icon)}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.6875rem] ${open ? "text-lime" : "text-encre-2"}`}
          >
            <Icon d="M4 6h16M4 12h16M4 18h16" />
            Menu
          </button>
        </div>
      </nav>
    </>
  );
}
