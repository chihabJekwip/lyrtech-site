"use client";

import { useEffect } from "react";

/**
 * Comportements propres au mobile :
 * - le contenu qui remonte se dissout avant d'atteindre l'ampoule, réduite en haut de l'écran
 *   (chaque bloc reçoit --lamp-y, la position de cette limite dans son propre repère) ;
 * - la frise de la méthode s'allume d'elle-même, de la première à la dernière étape, dès qu'elle est visible.
 */
export function MobileStage() {
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 63.99rem)");
    let raf = 0;
    let blocks: HTMLElement[] = [];
    const seen = new WeakSet<Element>();

    const live = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) e.target.setAttribute("data-live", "");
      },
      { threshold: 0.35 },
    );

    const collect = () => {
      blocks = Array.from(document.querySelectorAll<HTMLElement>('.stage-block, .stage-hero, [data-stage="hero"]'));
      for (const wire of document.querySelectorAll(".wire")) {
        if (!seen.has(wire)) {
          seen.add(wire);
          live.observe(wire);
        }
      }
    };

    const update = () => {
      raf = 0;
      const limit = narrow.matches ? window.innerHeight * 0.27 : -1;
      for (const el of blocks) {
        if (limit < 0) el.style.removeProperty("--lamp-y");
        else el.style.setProperty("--lamp-y", `${Math.round(limit - el.getBoundingClientRect().top)}px`);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    collect();
    update();
    // Les pages changent sans rechargement : on relève les blocs quand le contenu change
    const observer = new MutationObserver(() => {
      collect();
      schedule();
    });
    observer.observe(document.getElementById("contenu") ?? document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      live.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
