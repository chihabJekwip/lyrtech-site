"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/useInView";

/** Barres d'égaliseur discrètes, animées seulement quand elles sont visibles. */
export function Equalizer({ bars = 16, className = "" }: { bars?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const play = useInView(ref);
  return (
    <span ref={ref} data-play={play} className={`inline-flex h-6 items-end gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="eq-bar block h-full w-[3px] rounded-full bg-av"
          style={{
            animationDuration: `${0.75 + ((i * 37) % 9) / 10}s`,
            animationDelay: `${-((i * 53) % 10) / 10}s`,
          }}
        />
      ))}
    </span>
  );
}
