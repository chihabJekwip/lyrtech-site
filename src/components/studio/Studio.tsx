"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DeviceLayer, DeviceName } from "@/components/three/devices/Devices";
import type { HeroShot, HeroSignals } from "@/components/three/HeroScene";
import { heroShots } from "./shots";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });
const DeviceStudio = dynamic(() => import("@/components/three/devices/DeviceStudio"), { ssr: false });
const objectScenes = {
  "courant-fort": dynamic(() => import("@/components/three/objects/ArmoireScene"), { ssr: false }),
  "courant-faible": dynamic(() => import("@/components/three/objects/RackScene"), { ssr: false }),
  audiovisuel: dynamic(() => import("@/components/three/objects/MeetingScene"), { ssr: false }),
  "solaire-domotique": dynamic(() => import("@/components/three/objects/SolarScene"), { ssr: false }),
};

declare global {
  interface Window {
    __studioReady?: boolean;
  }
}

/**
 * Studio de rendu (développement uniquement).
 *   ?mode=hero&p=1.5        la maquette du hero à une progression donnée
 *   ?mode=shot&name=maquette une prise de vue fixe de la liste `heroShots`
 *   ?mode=device&name=disjoncteur&state=on&layer=all   un appareil du câble, sur fond transparent
 *   ?mode=object&name=courant-fort   la scène 3D d'une page métier, sans son interface
 * Le script scripts/render_studio.py capture le canevas quand window.__studioReady passe à true.
 */
/** Les scènes d'objets n'exposent pas d'événement de fin de chargement : on attend un délai fixe */
function ObjectReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onReady, 2500);
    return () => window.clearTimeout(id);
  }, [onReady]);
  return null;
}

export function Studio() {
  const [params, setParams] = useState<URLSearchParams | null>(null);
  const signals = useRef<HeroSignals>({ target: 0, px: 0, py: 0 });

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    signals.current.target = Number(p.get("p") ?? 0);
    // Lecture unique des paramètres d'URL au montage (outil interne)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setParams(p);
    document.documentElement.dataset.studio = "true";
  }, []);

  const onReady = useMemo(
    () => () => {
      window.setTimeout(() => {
        window.__studioReady = true;
      }, Number(params?.get("wait") ?? 1500));
    },
    [params],
  );

  if (!params) return null;
  const mode = params.get("mode") ?? "hero";
  if (mode === "object") {
    const Scene = objectScenes[(params.get("name") ?? "courant-fort") as keyof typeof objectScenes];
    return (
      <div className="fixed inset-0 z-[200] bg-beton-2 [&_[data-scene-ui]]:hidden">
        <ObjectReady onReady={onReady} />
        <Scene active still capture maxDpr={2} />
      </div>
    );
  }
  if (mode === "device") {
    return (
      <div className="fixed inset-0 z-[200] bg-beton-2">
        <DeviceStudio
          name={(params.get("name") ?? "disjoncteur") as DeviceName}
          live={params.get("state") === "on"}
          layer={(params.get("layer") ?? "all") as DeviceLayer}
          onReady={onReady}
        />
      </div>
    );
  }
  const quality = params.get("q") === "low" ? "low" : "high";
  let shot: HeroShot | undefined;
  if (mode === "shot") shot = heroShots[params.get("name") ?? ""];

  return (
    <div className="fixed inset-0 z-[200] bg-beton">
      <HeroScene
        signals={mode === "hero" ? signals : undefined}
        shot={shot}
        active
        still
        capture
        quality={quality}
        onReady={onReady}
      />
    </div>
  );
}
