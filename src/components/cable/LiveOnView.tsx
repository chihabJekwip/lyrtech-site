"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Met un appareil sous tension quand il entre dans la fenêtre (hors du rail du câble) */
export function LiveOnView({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.live = "true";
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.live = "true";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -28% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-cable-stop="" data-live="false" aria-hidden="true" className={className}>
      {children}
    </div>
  );
}
