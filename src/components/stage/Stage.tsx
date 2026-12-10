"use client";

import Link from "next/link";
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
  const linksRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const ui = useRef({ hover: -1 });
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
          anchors: linksRef.current.filter((a): a is HTMLAnchorElement => !!a),
          ui: ui.current,
          onReady: () => setLive(true),
        });
      })
      .catch(() => setLive(false));
    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, [reduced, gpu]);

  // Sans 3D : l'image de l'ampoule s'efface dès qu'on quitte le hero, pour ne pas gêner la lecture
  const [dim, setDim] = useState(false);
  useEffect(() => {
    if (live) return;
    const update = () => {
      const hero = document.querySelector<HTMLElement>('[data-stage="hero"], [data-stage="page"], [data-stage^="metier:"]');
      setDim(!hero || hero.getBoundingClientRect().bottom < window.innerHeight * 0.6);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [live]);

  return (
    <>
      <div className="stage pointer-events-none fixed inset-0 z-0 overflow-hidden bg-beton" aria-hidden="true">
        <div className={`stage-still transition-opacity duration-700 ${live ? "opacity-0" : dim ? "opacity-15" : "opacity-100"}`} />
        <canvas ref={canvasRef} className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? "opacity-100" : "opacity-0"}`} />
        <div className="stage-shade absolute inset-0" />
      </div>
      {/* Liens cliquables posés sur les plaques des métiers (la scène les déplace) */}
      <div className={`pointer-events-none fixed inset-0 z-20 overflow-hidden ${live ? "" : "hidden"}`}>
        {metiers.map((m, i) => (
          <Link
            key={m.slug}
            href={`/metiers/${m.slug}`}
            ref={(el) => {
              linksRef.current[i] = el;
            }}
            tabIndex={-1}
            aria-label={m.name}
            onPointerEnter={() => (ui.current.hover = i)}
            onPointerLeave={() => (ui.current.hover = ui.current.hover === i ? -1 : ui.current.hover)}
            className="stage-link group pointer-events-auto invisible absolute left-0 top-0 block rounded-[14%]"
          >
            <span className="pointer-events-none absolute left-1/2 top-full mt-3 -translate-x-1/2 whitespace-nowrap bg-beton/90 px-3 py-1.5 text-sm font-medium text-encre opacity-0 ring-1 ring-ambre/50 transition-opacity duration-200 group-hover:opacity-100">
              {m.name}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
