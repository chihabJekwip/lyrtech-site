"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { V3 } from "../kit";

export interface StageProps {
  /** La scène est visible : on anime. Sinon, aucune image n'est calculée. */
  active: boolean;
  /** Mouvement réduit : rendu fixe, à la demande */
  still: boolean;
  maxDpr: number;
}

/** Cadre la caméra sur la cible et recule en format portrait pour que l'objet reste entier. */
function CameraFit({ position, target }: { position: V3; target: V3 }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const [px, py, pz] = position;
  const [tx, ty, tz] = target;
  useEffect(() => {
    const aspect = width / Math.max(1, height);
    const k = aspect < 1.2 ? 1 + (1.2 - aspect) * 0.85 : 1;
    camera.position.set(tx + (px - tx) * k, ty + (py - ty) * k, tz + (pz - tz) * k);
    camera.lookAt(tx, ty, tz);
    invalidate();
  }, [camera, invalidate, width, height, px, py, pz, tx, ty, tz]);
  return null;
}

export function ObjectCanvas({
  children,
  active,
  still,
  maxDpr,
  position,
  target,
  fov = 32,
  lights = true,
}: StageProps & { children: ReactNode; position: V3; target: V3; fov?: number; lights?: boolean }) {
  return (
    <Canvas
      dpr={[1, maxDpr]}
      flat
      frameloop={still ? "demand" : active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov, position, near: 0.1, far: 80 }}
      style={{ touchAction: "pan-y" }}
    >
      <CameraFit position={position} target={target} />
      {lights ? (
        <>
          <ambientLight intensity={0.85} color="#d6e8de" />
          <directionalLight position={[4, 6, 5]} intensity={1.5} />
          <directionalLight position={[-5, 3, -4]} intensity={0.4} color="#9ad0b5" />
        </>
      ) : null}
      {children}
    </Canvas>
  );
}

/**
 * Faire tourner l'objet en le faisant glisser horizontalement.
 * Un léger balancement invite à le manipuler tant qu'on n'y a pas touché.
 */
export function DragRotate({
  children,
  limit,
  sway = 0.22,
  still,
  initial = 0,
}: {
  children: ReactNode;
  limit?: number;
  sway?: number;
  still: boolean;
  initial?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const st = useRef({ dragging: false, x: 0, target: initial, current: initial, t: 0, touched: false });

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      st.current.dragging = true;
      st.current.x = e.clientX;
      st.current.touched = true;
    };
    const move = (e: PointerEvent) => {
      const s = st.current;
      if (!s.dragging) return;
      const dx = e.clientX - s.x;
      s.x = e.clientX;
      s.target += dx * 0.009;
      if (limit !== undefined) s.target = Math.max(initial - limit, Math.min(initial + limit, s.target));
      invalidate();
    };
    const up = () => {
      st.current.dragging = false;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl, limit, initial, invalidate]);

  useFrame((_, delta) => {
    const s = st.current;
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.1);
    s.t += dt;
    if (still) {
      s.current = s.target;
    } else {
      const idle = s.touched ? 0 : Math.sin(s.t * 0.4) * sway;
      s.current = THREE.MathUtils.damp(s.current, s.target + idle, 5, dt);
    }
    g.rotation.y = s.current;
  });

  return <group ref={group}>{children}</group>;
}

/** Curseur main au survol d'un élément cliquable de la scène */
export function setPointer(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}
