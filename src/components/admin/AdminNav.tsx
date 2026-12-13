"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
  { href: "/lyrtechadmin/parametres", label: "Paramètres" },
];

/** Menu avec l'entrée courante mise en avant (lit l'URL : à placer dans un <Suspense>) */
export function AdminNav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Même menu sans entrée active, affiché pendant le chargement */
export function NavLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="Administration" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {LINKS.map((l) => {
        const active = l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-[2px] px-3 py-1.5 transition-colors ${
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
