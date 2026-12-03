import Image from "next/image";
import type { CSSProperties } from "react";
import { stopSprites, type LayerRole, type StopKind } from "@/content/stops";
import type { RailSide } from "@/components/ui/Section";

const roleClass: Record<LayerRole, string> = {
  base: "",
  off: "stop-off",
  on: "stop-on",
  slide: "stop-slide",
};

export const stopLabels: Record<StopKind, { name: string; off: string; on: string }> = {
  connecteur: { name: "Connecteur à levier", off: "Leviers ouverts", on: "Leviers fermés" },
  disjoncteur: { name: "Disjoncteur 16 A", off: "Ouvert", on: "Fermé" },
  prolongateur: { name: "Prolongateur", off: "Débranché", on: "Raccordé" },
  prise: { name: "Prise 16 A", off: "Hors tension", on: "Sous tension" },
};

/** Appareil en 3D réaliste : ses calques, et les points d'entrée et de sortie du câble */
export function StopDevice({ kind, className = "" }: { kind: StopKind; className?: string }) {
  const s = stopSprites[kind];
  const slide = s.slide ? ({ "--slide-x": `${s.slide.x}px`, "--slide-y": `${s.slide.y}px` } as CSSProperties) : undefined;
  // Quand une pièce glisse en place, le voyant ne s'allume qu'une fois le contact établi
  const box = { width: s.width, height: s.height, ...(s.slide ? { "--on-delay": "560ms" } : {}) } as CSSProperties;
  return (
    <div className={`relative shrink-0 ${className}`} style={box}>
      {s.layers.map((layer) => (
        <Image
          key={layer.src}
          src={layer.src}
          alt=""
          width={s.width}
          height={s.height}
          sizes={`${s.width}px`}
          quality={90}
          className={`absolute inset-0 h-full w-full ${roleClass[layer.role]}`}
          style={layer.role === "slide" ? slide : undefined}
        />
      ))}
      <span data-cable="in" data-dir={s.in.dir} className="absolute size-0" style={{ left: s.in.x, top: s.in.y }} />
      {s.out ? <span data-cable="out" data-dir={s.out.dir} className="absolute size-0" style={{ left: s.out.x, top: s.out.y }} /> : null}
    </div>
  );
}

export function StopCaption({ kind, dark = false, className = "" }: { kind: StopKind; dark?: boolean; className?: string }) {
  const label = stopLabels[kind];
  return (
    <p className={`text-[0.8125rem] leading-snug ${dark ? "text-brume" : "text-encre-2"} ${className}`}>
      <span className={dark ? "text-white" : "text-encre"}>{label.name}</span>
      <span className="mt-1 flex items-center justify-center gap-1.5">
        <span className="stop-led inline-block size-1.5 rounded-full" />
        <span className="stop-status-off">{label.off}</span>
        <span className="stop-status-on">{label.on}</span>
      </span>
    </p>
  );
}

/** Arrêt du câble dans la gouttière d'une section (à partir de lg) */
export function CableStop({ kind, side, dark = false }: { kind: Exclude<StopKind, "prise">; side: RailSide; dark?: boolean }) {
  return (
    <div
      data-cable-stop=""
      data-live="false"
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 z-20 hidden w-36 flex-col items-center lg:flex ${side === "left" ? "left-0" : "right-0"}`}
    >
      <StopDevice kind={kind} />
      <StopCaption kind={kind} dark={dark} className="mt-4 text-center" />
    </div>
  );
}

/** Rangée de passage horizontal du câble (dans l'espace entre deux blocs) */
export function CableVia({ className = "" }: { className?: string }) {
  return <span data-cable="via" aria-hidden="true" className={`pointer-events-none absolute inset-x-0 hidden h-0 lg:block ${className}`} />;
}
