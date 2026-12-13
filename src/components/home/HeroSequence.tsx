"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { MetierIcon } from "@/components/ui/MetierIcon";
import { metierLinkLabel, metiers, type Metier } from "@/content/site";
import { useReducedMotion } from "@/hooks/useMediaQuery";

/** La progression va de 0 (hero) au nombre de métiers plus un : une unité par métier, plus la sortie. La scène 3D lit la même valeur. */
const STEPS = metiers.length + 1;

function Intro() {
  return (
    <div>
      <h1 className="text-hero">Une seule équipe pour toute la technique du bâtiment.</h1>
      <p className="mt-6 text-[1.0625rem] leading-relaxed text-encre-2 lg:text-lg">
        Lyrtech réalise le courant fort, le courant faible, l&apos;audiovisuel, le solaire photovoltaïque et la domotique des
        bâtiments professionnels et des villas, partout au Maroc : de l&apos;étude d&apos;exécution aux essais de mise en service.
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

function StepContent({ metier }: { metier: Metier }) {
  return (
    <div>
      <p className="flex items-center gap-3 font-medium text-ambre">
        <MetierIcon slug={metier.slug} className="size-6" />
        {metier.name}
      </p>
      <h2 className="text-title mt-4">{metier.step.title}</h2>
      <p className="mt-4 text-encre-2">{metier.step.text}</p>
      <ul className="mt-5 border-t border-beton-3 text-[0.975rem]">
        {metier.step.items.map((item) => (
          <li key={item} className="border-b border-beton-3 py-2.5">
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

export function HeroSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reduced) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = (total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0) * STEPS;
      const index = p < 0.55 ? 0 : Math.min(metiers.length, Math.max(1, Math.round(p)));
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
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (step / STEPS) * total, behavior: "smooth" });
  };

  // Sans animation : le hero, puis les métiers à la suite
  if (reduced) {
    return (
      <>
        <section ref={sectionRef} data-stage="hero" data-steps="0" className="hero-frame relative flex min-h-svh items-end pb-16 pt-[var(--stage-h)] lg:items-center lg:py-28" aria-label="Présentation">
          <div className="container-site">
            <div className="max-w-[var(--hero-text)]">
              <Intro />
            </div>
          </div>
        </section>
        <section className="bg-beton pb-24" aria-label="Nos métiers en bref">
          <div className="container-site grid gap-16 pt-8 md:grid-cols-2">
            {metiers.map((m) => (
              <StepContent key={m.slug} metier={m} />
            ))}
          </div>
        </section>
      </>
    );
  }

  const stepClass = "hero-step absolute inset-x-0 bottom-0 top-[var(--stage-h)] pt-7 lg:inset-y-0 lg:flex lg:items-center lg:pt-18";

  return (
    <section ref={sectionRef} data-stage="hero" data-steps={STEPS} className="relative" style={{ height: `${STEPS * 104}svh` }} aria-label="Présentation de Lyrtech et de ses métiers">
      <div className="hero-frame sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <div className={stepClass} data-active={active === 0} inert={active !== 0}>
          <div className="container-site">
            <div className="max-w-[var(--hero-text)]">
              <Intro />
            </div>
          </div>
        </div>
        <div className="hero-step pointer-events-none absolute inset-x-0 bottom-8 hidden lg:block" data-active={active === 0} aria-hidden="true">
          <p className="container-site flex items-center gap-3 text-sm text-encre-2">
            <span className="h-px w-8 bg-encre/40" />
            Faites défiler : chaque métier passe dans la lumière
          </p>
        </div>

        {metiers.map((m, i) => (
          <div key={m.slug} className={`${stepClass} max-lg:top-[30svh] lg:pb-20`} data-active={active === i + 1} inert={active !== i + 1}>
            <div className="container-site">
              <div className="max-w-[var(--hero-text)]">
                <StepContent metier={m} />
              </div>
            </div>
          </div>
        ))}

        <nav
          aria-label="Étapes de la présentation"
          className={`absolute inset-x-0 bottom-8 hidden transition-opacity duration-300 lg:block ${active >= 1 ? "opacity-100" : "pointer-events-none opacity-0"}`}
          inert={active === 0}
        >
          <div className="container-site">
            <ol className="grid max-w-[var(--hero-text)] gap-4" style={{ gridTemplateColumns: `repeat(${metiers.length}, minmax(0, 1fr))` }}>
              {metiers.map((m, i) => (
                <li key={m.slug}>
                  <button
                    type="button"
                    onClick={() => goTo(i + 1)}
                    aria-current={active === i + 1 ? "step" : undefined}
                    className={`block w-full pb-2 text-left text-[0.8125rem] leading-tight transition-colors ${active === i + 1 ? "text-encre" : "text-encre-2 hover:text-encre"}`}
                  >
                    {m.name}
                    <span className="mt-2 block h-[2px] bg-encre/15" aria-hidden="true">
                      <span className="block h-full origin-left bg-ambre transition-transform duration-500" style={{ transform: `scaleX(${active >= i + 1 ? 1 : 0})` }} />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className={`absolute inset-x-0 top-[30svh] transition-opacity duration-300 lg:hidden ${active >= 1 ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <div className="flex gap-1">
            {metiers.map((m, i) => (
              <span key={m.slug} className="h-[2px] flex-1 bg-encre/10">
                <span className="block h-full origin-left bg-ambre transition-transform duration-500" style={{ transform: `scaleX(${active >= i + 1 ? 1 : 0})` }} />
              </span>
            ))}
          </div>
        </div>
      </div>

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
