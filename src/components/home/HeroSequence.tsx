"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HeroSignals } from "@/components/three/HeroScene";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import { ButtonLink } from "@/components/ui/Button";
import { metierLinkLabel, metiers, type Metier } from "@/content/site";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** La progression va de 0 (hero) à 5 : une unité par métier, plus l'arrivée */
const STEPS = 5;

function Intro() {
  return (
    <div className="max-w-[40rem]">
      <h1 className="text-display">Votre bâtiment entre les mains d&apos;une équipe d&apos;experts.</h1>
      <p className="text-lead mt-7 max-w-[34rem] text-encre-2">
        Courant fort, courant faible, audiovisuel, solaire et domotique : Lyrtech conçoit et installe les réseaux des villas,
        bureaux et commerces, de l&apos;étude à la mise en service.
      </p>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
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
    <div className="max-w-[31rem]">
      <p className="flex items-center gap-3 font-medium">
        <span className="h-[2px] w-7" style={{ backgroundColor: metier.color }} aria-hidden="true" />
        {metier.name}
        <span className="sr-only">, étape {index} sur 4</span>
      </p>
      <h2 className="text-title mt-5">{metier.step.title}</h2>
      <p className="mt-5 max-w-md text-encre-2">{metier.step.text}</p>
      <ul className="mt-6 grid border-t border-encre/15 max-sm:hidden">
        {metier.step.items.map((item) => (
          <li key={item} className="border-b border-encre/15 py-2.5 text-[0.975rem]">
            {item}
          </li>
        ))}
      </ul>
      <Link href={`/metiers/${metier.slug}`} className="link-line mt-7 inline-block font-medium">
        {metierLinkLabel[metier.slug]}
      </Link>
    </div>
  );
}

export function HeroSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const signals = useRef<HeroSignals>({ target: 0, px: 0, py: 0 });
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const coarse = useMediaQuery("(pointer: coarse)");
  const visible = useInView(sectionRef, { rootMargin: "160px" });

  // Le défilement pilote la progression : écrite dans une ref, lue par la scène à chaque image
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reduced) {
      signals.current.target = STEPS;
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      const p = progress * STEPS;
      signals.current.target = p;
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

  // Léger parallaxe à la souris, uniquement avec un pointeur précis
  useEffect(() => {
    if (reduced || coarse) return;
    const onMove = (e: PointerEvent) => {
      signals.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      signals.current.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, coarse]);

  const goTo = (step: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (step / STEPS) * total;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const scene = (
    <div className="absolute inset-0" aria-hidden="true">
      <SceneBoundary>
        <HeroScene signals={signals} active={visible} still={reduced} quality={coarse ? "low" : "high"} />
      </SceneBoundary>
    </div>
  );

  // Voiles clairs derrière le texte, pour garder le contraste sur la maquette
  const scrims = (
    <>
      <div
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-[58%] bg-linear-to-r from-beton/90 via-beton/55 to-transparent lg:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] bg-linear-to-t from-beton via-beton/90 to-transparent lg:hidden"
        aria-hidden="true"
      />
    </>
  );

  if (reduced) {
    return (
      <>
        <section ref={sectionRef} className="relative h-svh min-h-[40rem] overflow-hidden bg-beton" aria-label="Présentation">
          {scene}
          {scrims}
          <div className="absolute inset-x-0 bottom-0 pb-14 lg:inset-y-0 lg:flex lg:items-center lg:pb-0 lg:pt-18">
            <div className="container-site">
              <Intro />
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
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        {scene}
        {scrims}

        {/* Étape 0 : le hero */}
        <div
          className="hero-step absolute inset-x-0 bottom-0 pb-[max(3rem,7svh)] lg:inset-y-0 lg:flex lg:items-center lg:pb-0 lg:pt-18"
          data-active={active === 0}
          inert={active !== 0}
        >
          <div className="container-site">
            <Intro />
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
            className="hero-step absolute inset-x-0 bottom-0 pb-[max(2.5rem,6svh)] lg:inset-y-0 lg:flex lg:items-center lg:pb-20 lg:pt-18"
            data-active={active === i + 1}
            inert={active !== i + 1}
          >
            <div className="container-site">
              <StepContent metier={m} index={i + 1} />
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
            <ol className="flex gap-8">
              {metiers.map((m, i) => {
                const reached = active >= i + 1;
                return (
                  <li key={m.slug}>
                    <button
                      type="button"
                      onClick={() => goTo(i + 1)}
                      aria-current={active === i + 1 ? "step" : undefined}
                      className={`block w-40 pb-2.5 text-left text-sm transition-colors ${
                        active === i + 1 ? "text-encre" : "text-encre-2 hover:text-encre"
                      }`}
                    >
                      {m.name}
                      <span className="mt-2.5 block h-[2px] bg-encre/15" aria-hidden="true">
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

        {/* Avancement sur mobile */}
        <div className={`absolute inset-x-0 top-20 transition-opacity duration-300 lg:hidden ${active >= 1 ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <div className="container-site flex gap-1.5">
            {metiers.map((m, i) => (
              <span key={m.slug} className="h-[2px] flex-1 bg-encre/15">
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
