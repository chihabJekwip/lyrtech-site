"use client";

import { useEffect } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Mobile : le texte est posé directement sur la scène 3D. Chaque carte apparaît en montant,
 * puis s'efface quand la suivante arrive ou quand elle remonte vers l'ampoule.
 */
export function DeckFader() {
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 63.99rem)");
    let raf = 0;
    let items: HTMLElement[] = [];

    const collect = () => {
      items = Array.from(document.querySelectorAll<HTMLElement>(".deck-head, .deck-card, [data-fade]"));
    };

    const update = () => {
      raf = 0;
      if (!narrow.matches) {
        for (const el of items) {
          el.style.opacity = "";
          el.style.pointerEvents = "";
        }
        return;
      }
      const vh = window.innerHeight;
      const rects = items.map((el) => el.getBoundingClientRect());
      items.forEach((el, i) => {
        const { top, bottom } = rects[i];
        const fadeIn = clamp((vh * 0.9 - top) / (vh * 0.2));
        let o: number;
        if (el.hasAttribute("data-fade")) {
          // Bloc qui défile librement : il s'efface quand il a presque fini de passer sur l'ampoule
          o = Math.min(fadeIn, clamp((bottom - vh * 0.3) / (vh * 0.2)));
        } else {
          // Carte épinglée : elle s'efface quand la suivante arrive, ou quand elle se détache et remonte
          const next = i + 1 < items.length ? rects[i + 1].top : Infinity;
          o = Math.min(fadeIn, clamp((next - vh * 0.8) / (vh * 0.16)), clamp((top - vh * 0.2) / (vh * 0.16)));
        }
        el.style.opacity = o.toFixed(3);
        el.style.pointerEvents = o < 0.5 ? "none" : "";
      });
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    collect();
    update();
    // Les pages changent sans rechargement : on relève les cartes quand le contenu change
    const observer = new MutationObserver(() => {
      collect();
      schedule();
    });
    observer.observe(document.getElementById("contenu") ?? document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
