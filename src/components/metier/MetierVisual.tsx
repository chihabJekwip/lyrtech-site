"use client";

import dynamic from "next/dynamic";
import { useRef, type ComponentType } from "react";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import type { StageProps } from "@/components/three/objects/common";
import { getMetier, type MetierSlug } from "@/content/site";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center text-sm text-encre-2" aria-hidden="true">
      Mise sous tension…
    </div>
  );
}

const scenes: Record<MetierSlug, ComponentType<StageProps>> = {
  "courant-fort": dynamic(() => import("@/components/three/objects/ArmoireScene"), { ssr: false, loading: Loading }),
  "courant-faible": dynamic(() => import("@/components/three/objects/RackScene"), { ssr: false, loading: Loading }),
  audiovisuel: dynamic(() => import("@/components/three/objects/MeetingScene"), { ssr: false, loading: Loading }),
  "solaire-domotique": dynamic(() => import("@/components/three/objects/SolarScene"), { ssr: false, loading: Loading }),
};

export function MetierVisual({ slug }: { slug: MetierSlug }) {
  const ref = useRef<HTMLElement>(null);
  const active = useInView(ref, { rootMargin: "120px" });
  const still = useReducedMotion();
  const coarse = useMediaQuery("(pointer: coarse)");
  const metier = getMetier(slug)!;
  const Scene = scenes[slug];

  return (
    <figure ref={ref} className="w-full">
      <div className="relative h-[min(72svh,620px)] min-h-[420px] w-full overflow-hidden rounded-[2px] bg-beton-2">
        <SceneBoundary
          fallback={
            <div className="absolute inset-0 grid place-items-center p-8 text-center text-encre-2">
              {metier.visual.label} : l&apos;animation 3D n&apos;est pas disponible sur cet appareil.
            </div>
          }
        >
          <Scene active={active} still={still} maxDpr={coarse ? 1.5 : 1.75} />
        </SceneBoundary>
      </div>
      <figcaption className="mt-4 text-sm text-encre-2">
        <span className="font-medium text-encre">{metier.visual.label}.</span> {metier.visual.hint}
      </figcaption>
    </figure>
  );
}
