"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { metierIcons } from "@/content/icons";
import { metiers } from "@/content/site";
import { useReducedMotion } from "@/hooks/useMediaQuery";

let gpuCache: boolean | null = null;
const noSubscribe = () => () => {};
const readGpu = () => (gpuCache ??= hasGpu());

/** Vrai si une carte graphique peut afficher la scène (pas de rendu logiciel) */
function hasGpu() {
  const forced = new URLSearchParams(window.location.search).get("gpu");
  if (forced === "none") return false;
  if (forced === "on") return true;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
  } catch {
    return false;
  }
}

/**
 * Scène 3D du site, fixée derrière le contenu : l'ampoule suspendue et les quatre métiers.
 * Sans carte graphique, une image de l'ampoule prend sa place.
 */
export function Stage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const gpu = useSyncExternalStore(noSubscribe, readGpu, () => null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gpu) return;
    let stage: { dispose: () => void } | undefined;
    let cancelled = false;
    import("./engine")
      .then(({ createStage }) => {
        if (cancelled) return;
        stage = createStage(canvas, {
          icons: metiers.map((m) => metierIcons[m.slug]),
          slugs: metiers.map((m) => m.slug),
          reduced,
          onReady: () => setLive(true),
        });
      })
      .catch(() => setLive(false));
    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, [reduced, gpu]);

  return (
    <div className="stage pointer-events-none fixed inset-0 z-0 overflow-hidden bg-beton" aria-hidden="true">
      <div className={`stage-still transition-opacity duration-700 ${live ? "opacity-0" : "opacity-100"}`} />
      <canvas ref={canvasRef} className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? "opacity-100" : "opacity-0"}`} />
      <div className="stage-shade absolute inset-0" />
    </div>
  );
}
