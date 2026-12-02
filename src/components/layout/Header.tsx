"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { BreakerLink } from "@/components/ui/Breaker";
import { Icon } from "@/components/ui/Icon";
import { company, metiers, nav, whatsappLink } from "@/content/site";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [metiersOpen, setMetiersOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const dropdownRef = useRef<HTMLLIElement>(null);

  // Fermer les menus après une navigation
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setMetiersOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!metiersOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) setMetiersOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMetiersOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [metiersOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const solid = scrolled || menuOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 text-white transition-[background-color,box-shadow] duration-300 ${
        solid ? "bg-night/95 shadow-[0_1px_0_rgba(201,216,207,0.12)]" : "bg-transparent"
      }`}
    >
      <a
        href="#contenu"
        className="sr-only rounded-md bg-lime px-4 py-2 font-medium text-forest focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Aller au contenu
      </a>
      <div className="container-site flex h-18 items-center justify-between gap-6">
        <Link href="/" className="shrink-0 rounded-sm" aria-label="Lyrtech, retour à l'accueil">
          <Logo className="h-11 w-auto lg:h-12" title="Lyrtech" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <li className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={metiersOpen}
                aria-controls="menu-metiers"
                onClick={() => setMetiersOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 transition-colors hover:bg-white/10 ${
                  isActive("/metiers") ? "text-lime" : ""
                }`}
              >
                Métiers
                <Icon name="chevron" className={`size-4 transition-transform ${metiersOpen ? "rotate-180" : ""}`} />
              </button>
              {metiersOpen ? (
                <div id="menu-metiers" className="absolute left-0 top-full mt-2 w-[27rem] rounded-lg bg-night-2 p-2 shadow-2xl ring-1 ring-white/10">
                  <ul>
                    {metiers.map((m) => (
                      <li key={m.slug}>
                        <Link
                          href={`/metiers/${m.slug}`}
                          aria-current={isActive(`/metiers/${m.slug}`) ? "page" : undefined}
                          className="flex gap-3 rounded-md p-3 transition-colors hover:bg-white/[0.06]"
                        >
                          <span className="mt-2 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
                          <span>
                            <span className="block font-medium">{m.name}</span>
                            <span className="block text-sm leading-snug text-mist">{m.summary}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`rounded-md px-3 py-2 transition-colors hover:bg-white/10 ${isActive(item.href) ? "text-lime" : ""}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <a href={company.phoneHref} className="text-[0.95rem] text-mist transition-colors hover:text-white">
            {company.phoneDisplay}
          </a>
          <BreakerLink href="/contact">Demander un devis</BreakerLink>
        </div>

        <button
          type="button"
          className="inline-flex h-11 items-center gap-2 rounded-md px-3 ring-1 ring-white/25 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span>{menuOpen ? "Fermer" : "Menu"}</span>
          <Icon name={menuOpen ? "close" : "menu"} className="size-5" />
        </button>
      </div>

      {menuOpen ? (
        <div id="menu-mobile" className="fixed inset-x-0 bottom-0 top-18 overflow-y-auto bg-night lg:hidden">
          <nav aria-label="Navigation mobile" className="container-site pb-12 pt-6">
            <p className="text-sm text-mist">Métiers</p>
            <ul className="mt-3 grid gap-1">
              {metiers.map((m) => (
                <li key={m.slug}>
                  <Link href={`/metiers/${m.slug}`} className="flex items-center gap-3 rounded-md py-3 text-xl font-medium">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
                    {m.name}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-6 grid gap-1 border-t border-white/10 pt-6">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block py-3 text-xl font-medium">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 grid gap-4">
              <BreakerLink href="/contact" className="justify-center">
                Demander un devis
              </BreakerLink>
              <div className="flex flex-wrap gap-x-6 gap-y-3 text-mist">
                <a href={company.phoneHref} className="inline-flex items-center gap-2">
                  <Icon name="call" className="size-5" />
                  {company.phoneDisplay}
                </a>
                <a href={whatsappLink()} className="inline-flex items-center gap-2">
                  <Icon name="chat" className="size-5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
