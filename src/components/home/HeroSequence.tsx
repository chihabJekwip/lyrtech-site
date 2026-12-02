"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HeroSignals } from "@/components/three/HeroScene";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import { BreakerLink } from "@/components/ui/Breaker";
import { metierLinkLabel, metiers, type Metier } from "@/content/site";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** La progression va de 0 (hero) à 5 : une unité par métier, plus l'arrivée */
const STEPS = 5;

function Intro() {
  return (
    <div className="max-w-[40rem]">
      <h1 className="text-display text-white">Votre bâtiment entre les mains d&apos;une équipe d&apos;experts.</h1>
      <p className="text-lead mt-6 max-w-[34rem] text-mist">
        Courant fort, courant faible, audiovisuel, solaire et domotique : Lyrtech conçoit et installe les réseaux des villas,
        bureaux et commerces, de l&apos;étude à la mise en service.
      </p>
      <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
        <BreakerLink href="/contact">Demander un devis</BreakerLink>
        <a href="#metiers" className="link-line font-medium text-white">
          Découvrir nos métiers
        </a>
      </div>
    </div>
  );
}

function StepContent({ metier, index, headingId }: { metier: Metier; index: number; headingId?: string }) {
  return (
    <div className="max-w-[31rem]" style={{ "--trade": metier.color } as CSSProperties}>
      <p className="flex items-center gap-3 font-medium text-white">
        <span className="h-[3px] w-9 rounded-full bg-[var(--trade)]" aria-hidden="true" />
        {metier.name}
        <span className="sr-only">, étape {index} sur 4</span>
      </p>
      <h2 id={headingId} className="text-title mt-4 text-white">
        {metier.step.title}
      </h2>
      <p className="mt-4 max-w-md text-mist">{metier.step.text}</p>
      <ul className="mt-6 grid gap-2 text-cloud max-sm:hidden">
        {metier.step.items.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="mt-[0.62em] size-1.5 shrink-0 rounded-full bg-[var(--trade)]" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      <Link href={`/metiers/${metier.slug}`} className="link-line mt-7 inline-block font-medium text-white">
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

  // Le scroll pilote la progression : écrite dans une ref (lue par la scène) et une variable CSS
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
      el.style.setProperty("--hero-p", p.toFixed(3));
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
        <HeroScene signals={signals} active={visible} still={reduced} maxDpr={coarse ? 1.5 : 1.75} />
      </SceneBoundary>
    </div>
  );

  const scrims = (
    <>
      <div
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-[62%] bg-linear-to-r from-night via-night/75 to-transparent lg:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-linear-to-t from-night via-night/85 to-transparent lg:hidden"
        aria-hidden="true"
      />
    </>
  );

  if (reduced) {
    return (
      <>
        <section ref={sectionRef} className="relative h-svh min-h-[40rem] overflow-hidden bg-night text-cloud" aria-label="Présentation">
          {scene}
          {scrims}
          <div className="absolute inset-x-0 bottom-0 pb-14 lg:inset-y-0 lg:flex lg:items-center lg:pb-0 lg:pt-18">
            <div className="container-site">
              <Intro />
            </div>
          </div>
        </section>
        <section className="bg-night pb-24 text-cloud" aria-label="Nos métiers en bref">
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
    <section
      ref={sectionRef}
      className="relative bg-night text-cloud"
      style={{ height: "560svh" }}
      aria-label="Présentation de Lyrtech et de ses quatre métiers"
    >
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
        <p
          className="hero-step pointer-events-none absolute inset-x-0 bottom-6 hidden text-center text-sm text-mist lg:block"
          data-active={active === 0}
          aria-hidden="true"
        >
          Faites défiler pour mettre le bâtiment sous tension
        </p>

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

        {/* Avancement : un nœud par métier, cliquable */}
        <nav
          aria-label="Étapes de la présentation"
          className={`absolute inset-x-0 bottom-8 hidden transition-opacity duration-300 lg:block ${
            active >= 1 ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          inert={active === 0}
        >
          <div className="container-site">
            <ol className="flex items-center">
              {metiers.map((m, i) => {
                const reached = active >= i + 1;
                return (
                  <li key={m.slug} className="flex items-center">
                    {i > 0 ? (
                      <span
                        className="mx-3 h-[2px] w-10 rounded-full transition-colors duration-300"
                        style={{ backgroundColor: reached ? m.color : "rgba(201,216,207,0.22)" }}
                        aria-hidden="true"
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => goTo(i + 1)}
                      aria-current={active === i + 1 ? "step" : undefined}
                      className="group flex items-center gap-2.5 rounded-sm py-1 text-sm"
                    >
                      <span
                        className="size-3.5 rounded-full border-2 transition-colors duration-300"
                        style={{ borderColor: m.color, backgroundColor: reached ? m.color : "transparent" }}
                        aria-hidden="true"
                      />
                      <span className={active === i + 1 ? "text-white" : "text-mist/80 group-hover:text-white"}>{m.name}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        {/* Avancement sur mobile */}
        <div className="absolute inset-x-0 top-20 lg:hidden" aria-hidden="true">
          <div className="container-site flex gap-1.5">
            {metiers.map((m, i) => (
              <span
                key={m.slug}
                className="h-[3px] flex-1 rounded-full transition-colors"
                style={{ backgroundColor: active >= i + 1 ? m.color : "rgba(201,216,207,0.2)" }}
              />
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
