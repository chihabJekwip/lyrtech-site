"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/useInView";

/**
 * Prise murale vue de profil. La fiche s'enfiche et la LED s'allume :
 * - pilotée par le câble fil conducteur (controlled) sur l'accueil,
 * - ou à l'arrivée à l'écran ailleurs.
 */
export function Socket({ controlled = false }: { controlled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.6, once: true });

  return (
    <div
      ref={ref}
      data-cable-socket={controlled ? "" : undefined}
      data-live={controlled ? undefined : inView}
      className="flex items-center gap-5"
    >
      <svg viewBox="0 0 240 140" className="w-52 shrink-0 sm:w-60" aria-hidden="true" focusable="false">
        <g className="socket-plug">
          <path d="M-60 70H74" stroke="#0B4F3A" strokeWidth="11" strokeLinecap="round" />
          <path className="socket-cable" d="M-60 70H74" strokeWidth="5" strokeLinecap="round" />
          <rect x="70" y="44" width="48" height="52" rx="14" fill="#E8F0EB" />
          <path d="M84 56v28M92 56v28M100 56v28" stroke="#0B4F3A" strokeOpacity=".3" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="116" y="56" width="42" height="8" rx="4" fill="#9DB0A7" />
          <rect x="116" y="76" width="42" height="8" rx="4" fill="#9DB0A7" />
        </g>
        <rect x="168" y="38" width="44" height="64" rx="6" fill="#03211A" stroke="#3D6153" strokeWidth="2" />
        <rect x="150" y="18" width="20" height="104" rx="5" fill="#0A3A2D" stroke="#3D6153" strokeWidth="2" />
        <circle className="socket-led" cx="160" cy="32" r="4.5" />
      </svg>
      <p className="text-sm text-mist">
        <span className="socket-status-off">Hors tension</span>
        <span className="socket-status-on font-medium text-lime">Sous tension</span>
      </p>
    </div>
  );
}
