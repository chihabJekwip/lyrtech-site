"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { HeroSignals } from "@/components/three/HeroScene";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import { ButtonLink } from "@/components/ui/Button";
import { metierLinkLabel, metiers, type Metier } from "@/content/site";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { detectGpuTier, type GpuTier } from "@/lib/gpu";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** La progression va de 0 (hero) à 5 : une unité par métier, plus l'arrivée */
const STEPS = 5;

/** Rendus fixes de la maquette, un par étape : affichés pendant le chargement, ou à la place de la 3D */
const STILLS = [0, 1, 2, 3, 4].map((i) => `/renders/hero-${i}.webp`);

let tierCache: GpuTier | null = null;
/** Niveau graphique de la machine ; « ?gpu=high|low|none » le force (vérifications) */
function readTier() {
  if (tierCache) return tierCache;
  const forced = new URLSearchParams(window.location.search).get("gpu");
  tierCache = forced === "high" || forced === "low" || forced === "none" ? forced : detectGpuTier(window.matchMedia("(pointer: coarse)").matches);
  return tierCache;
}
const noSubscribe = () => () => {};

function Intro() {
  return (
    <div>
      <h1 className="text-hero">Votre bâtiment entre les mains d&apos;une équipe d&apos;experts.</h1>
      <p className="mt-6 text-[1.0625rem] leading-relaxed text-encre-2 lg:text-lg">
        Courant fort, courant faible, audiovisuel, solaire et domotique : Lyrtech conçoit et installe les réseaux des villas,
        bureaux et commerces, de l&apos;étude à la mise en service.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
        <ButtonLink href="/contact">Demander un devis</ButtonLink>
        <a href="#metiers" className="link-line font-medium">
          Découvrir nos métiers
        </a>
      </div>
    </div>
  );
}

function StepContent({ metier, index }: { metier: Metier; index: number }) {
  return (
    <div>
      <p className="flex items-center gap-3 font-medium">
        <span className="h-[2px] w-7" style={{ backgroundColor: metier.color }} aria-hidden="true" />
        {metier.name}
        <span className="sr-only">, étape {index} sur 4</span>
      </p>
      <h2 className="text-title mt-4">{metier.step.title}</h2>
      <p className="mt-4 text-encre-2">{metier.step.text}</p>
      <ul className="mt-5 grid border-t border-encre/15 max-lg:hidden">
        {metier.step.items.map((item) => (
          <li key={item} className="border-b border-encre/15 py-2.5 text-[0.975rem]">
            {item}
          </li>
        ))}
      </ul>
      <Link href={`/metiers/${metier.slug}`} className="link-line mt-6 inline-block font-medium">
        {metierLinkLabel[metier.slug]}
      </Link>
    </div>
  );
}

/** Zone de la maquette : à droite sur ordinateur, en haut sur mobile */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div
      className="absolute inset-x-0 top-0 h-[var(--stage-h)] overflow-hidden bg-beton-2 lg:inset-y-0 lg:left-[var(--hero-split)] lg:right-0 lg:h-auto"
      aria-hidden="true"
    >
      {children}
    </div>
  );
}

export function HeroSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const signals = useRef<HeroSignals>({ target: 0, px: 0, py: 0 });
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const tier = useSyncExternalStore(noSubscribe, readTier, () => null);
  const visible = useInView(sectionRef, { rootMargin: "160px" });
  const webgl = !reduced && (tier === "high" || tier === "low");
  const onReady = useCallback(() => setReady(true), []);

  // Le défilement pilote la progression et réveille le rendu 3D (qui ne calcule rien au repos)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      const p = progress * STEPS;
      if (p !== signals.current.target) {
        signals.current.target = p;
        signals.current.wake?.();
      }
      const index = p < 0.55 ? 0 : Math.min(4, Math.max(1, Math.round(p)));
      setActive((prev) => (prev === index ? prev : index));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  const goTo = (step: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (step / STEPS) * total;
    window.scrollTo({ top, behavior: "smooth" });
  };

  // Images fixes : la première sert d'affiche le temps que la 3D se charge ; sans 3D, elles suivent les étapes.
  // Les quatre suivantes ne sont montées qu'une fois l'absence de 3D confirmée, pour ne pas les télécharger pour rien.
  const followSteps = tier !== null && !webgl && !reduced;
  const stills = STILLS.map((src, i) => {
    if (i > 0 && !followSteps) return null;
    const shown = webgl ? !ready : i === (followSteps ? active : 0);
    return (
      <Image
        key={src}
        src={src}
        alt=""
        fill
        priority={i === 0}
        sizes="(min-width: 1024px) 60vw, 100vw"
        className={`object-cover transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}
      />
    );
  });

  const stage = (
    <Stage>
      {stills}
      {webgl ? (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <SceneBoundary>
            <HeroScene signals={signals} active={visible} still={false} quality={tier === "high" ? "high" : "low"} onReady={onReady} />
          </SceneBoundary>
        </div>
      ) : null}
    </Stage>
  );

  const rule = <div className="absolute inset-y-0 left-[var(--hero-split)] hidden w-px bg-beton-3 lg:block" aria-hidden="true" />;

  if (reduced) {
    return (
      <>
        <section ref={sectionRef} className="hero-frame relative h-svh min-h-[40rem] overflow-hidden bg-beton" aria-label="Présentation">
          {stage}
          {rule}
          <div className="absolute inset-x-0 bottom-0 top-[var(--stage-h)] pt-8 lg:inset-y-0 lg:flex lg:items-center lg:pt-18">
            <div className="container-site">
              <div className="max-w-[var(--hero-text)]">
                <Intro />
              </div>
            </div>
          </div>
        </section>
        <section className="bg-beton pb-24" aria-label="Nos métiers en bref">
          <div className="container-site grid gap-16 pt-8 md:grid-cols-2">
            {metiers.map((m, i) => (
              <StepContent key={m.slug} metier={m} index={i + 1} />
            ))}
          </div>
        </section>
      </>
    );
  }

  return (
    <section ref={sectionRef} className="relative bg-beton" style={{ height: "560svh" }} aria-label="Présentation de Lyrtech et de ses quatre métiers">
      <div className="hero-frame sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        {stage}
        {rule}

        {/* Étape 0 : le hero */}
        <div
          className="hero-step absolute inset-x-0 bottom-0 top-[var(--stage-h)] pt-7 lg:inset-y-0 lg:flex lg:items-center lg:pt-18"
          data-active={active === 0}
          inert={active !== 0}
        >
          <div className="container-site">
            <div className="max-w-[var(--hero-text)]">
              <Intro />
            </div>
          </div>
        </div>
        <div className="hero-step pointer-events-none absolute inset-x-0 bottom-8 hidden lg:block" data-active={active === 0} aria-hidden="true">
          <p className="container-site flex items-center gap-3 text-sm text-encre-2">
            <span className="h-px w-8 bg-encre/40" />
            Faites défiler pour mettre le bâtiment sous tension
          </p>
        </div>

        {/* Étapes 1 à 4 : un métier chacune */}
        {metiers.map((m, i) => (
          <div
            key={m.slug}
            className="hero-step absolute inset-x-0 bottom-0 top-[var(--stage-h)] pt-7 lg:inset-y-0 lg:flex lg:items-center lg:pb-20 lg:pt-18"
            data-active={active === i + 1}
            inert={active !== i + 1}
          >
            <div className="container-site">
              <div className="max-w-[var(--hero-text)]">
                <StepContent metier={m} index={i + 1} />
              </div>
            </div>
          </div>
        ))}

        {/* Avancement : un repère par métier, cliquable */}
        <nav
          aria-label="Étapes de la présentation"
          className={`absolute inset-x-0 bottom-8 hidden transition-opacity duration-300 lg:block ${
            active >= 1 ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          inert={active === 0}
        >
          <div className="container-site">
            <ol className="grid max-w-[var(--hero-text)] grid-cols-4 gap-4">
              {metiers.map((m, i) => {
                const reached = active >= i + 1;
                return (
                  <li key={m.slug}>
                    <button
                      type="button"
                      onClick={() => goTo(i + 1)}
                      aria-current={active === i + 1 ? "step" : undefined}
                      className={`block w-full pb-2 text-left text-[0.8125rem] leading-tight transition-colors ${
                        active === i + 1 ? "text-encre" : "text-encre-2 hover:text-encre"
                      }`}
                    >
                      {m.name}
                      <span className="mt-2 block h-[2px] bg-encre/15" aria-hidden="true">
                        <span
                          className="block h-full origin-left transition-transform duration-500"
                          style={{ backgroundColor: m.color, transform: `scaleX(${reached ? 1 : 0})` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        {/* Avancement sur mobile, à la jonction de la maquette et du texte */}
        <div
          className={`absolute inset-x-0 top-[var(--stage-h)] transition-opacity duration-300 lg:hidden ${active >= 1 ? "opacity-100" : "opacity-0"}`}
          aria-hidden="true"
        >
          <div className="flex gap-1">
            {metiers.map((m, i) => (
              <span key={m.slug} className="h-[3px] flex-1 bg-encre/10">
                <span
                  className="block h-full origin-left transition-transform duration-500"
                  style={{ backgroundColor: m.color, transform: `scaleX(${active >= i + 1 ? 1 : 0})` }}
                />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Accès direct aux quatre métiers pour les lecteurs d'écran */}
      <ul className="sr-only">
        {metiers.map((m) => (
          <li key={m.slug}>
            <Link href={`/metiers/${m.slug}`}>
              {m.name} : {m.summary}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
