"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type V3 = [number, number, number];
export type Getter = () => number;
export interface TimeUniform {
  value: number;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Ramène v de [a, b] vers [0, 1] */
export const sub = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

/* ------------------------------------------------------------------ */
/* Géométries et textures partagées                                    */
/* ------------------------------------------------------------------ */

export const SPHERE = new THREE.SphereGeometry(1, 14, 10);
export const BOX = new THREE.BoxGeometry(1, 1, 1);

let glow: THREE.Texture | null = null;
/** Halo radial blanc, teinté par la couleur du sprite */
export function glowTexture() {
  if (glow) return glow;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glow = new THREE.CanvasTexture(c);
  glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}

/* ------------------------------------------------------------------ */
/* Tracés                                                              */
/* ------------------------------------------------------------------ */

/** Polyligne aux angles arrondis, pour des câbles qui suivent les murs */
export function roundedPath(points: V3[], radius = 0.22) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const v = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  let current = v[0].clone();
  for (let i = 1; i < v.length; i++) {
    const p = v[i];
    if (i < v.length - 1) {
      const next = v[i + 1];
      const inDir = p.clone().sub(v[i - 1]).normalize();
      const outDir = next.clone().sub(p).normalize();
      const r = Math.min(radius, p.distanceTo(v[i - 1]) / 2, next.distanceTo(p) / 2);
      const a = p.clone().addScaledVector(inDir, -r);
      const b = p.clone().addScaledVector(outDir, r);
      if (current.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(current.clone(), a));
      if (inDir.dot(outDir) < 0.999) path.add(new THREE.QuadraticBezierCurve3(a, p.clone(), b));
      else path.add(new THREE.LineCurve3(a, b));
      current = b;
    } else if (current.distanceTo(p) > 1e-4) {
      path.add(new THREE.LineCurve3(current.clone(), p.clone()));
    }
  }
  return path;
}

/* ------------------------------------------------------------------ */
/* Flux lumineux le long d'un câble                                    */
/* ------------------------------------------------------------------ */

const flowVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const flowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uReveal;
  uniform float uTime;
  uniform float uLength;
  uniform float uSpeed;
  uniform float uIntensity;
  uniform float uGain;
  varying vec2 vUv;
  void main() {
    float x = vUv.x;
    if (uReveal <= 0.0001 || x > uReveal) discard;
    float d = x * uLength;
    float pulse = pow(0.5 + 0.5 * sin(d * 2.4 - uTime * uSpeed), 14.0);
    float head = (1.0 - smoothstep(0.0, 0.6 / uLength, uReveal - x)) * step(uReveal, 0.999);
    vec3 col = uColor * (0.5 + 0.85 * pulse + 1.4 * head) * uGain * uIntensity;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createFlowMaterial(color: string, length: number, time: TimeUniform, speed = 5, gain = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uReveal: { value: 0 },
      uTime: time,
      uLength: { value: length },
      uSpeed: { value: speed },
      uIntensity: { value: 1 },
      uGain: { value: gain },
    },
    vertexShader: flowVertex,
    fragmentShader: flowFragment,
  });
}

interface FlowTubeProps {
  points: V3[];
  color: string;
  time: TimeUniform;
  getReveal: Getter;
  getIntensity?: Getter;
  getSpeed?: Getter;
  radius?: number;
  corner?: number;
  /** Intensité lumineuse (au-delà de 1, le flux déclenche le halo de post-traitement) */
  gain?: number;
}

export function FlowTube({ points, color, time, getReveal, getIntensity, getSpeed, radius = 0.055, corner = 0.22, gain = 1 }: FlowTubeProps) {
  const { geometry, length } = useMemo(() => {
    const path = roundedPath(points, corner);
    const len = path.getLength();
    const geo = new THREE.TubeGeometry(path, Math.max(12, Math.ceil(len * 12)), radius, 6, false);
    return { geometry: geo, length: len };
  }, [points, radius, corner]);
  const material = useMemo(() => createFlowMaterial(color, length, time, 5, gain), [color, length, time, gain]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    material.uniforms.uReveal.value = getReveal();
    if (getIntensity) material.uniforms.uIntensity.value = getIntensity();
    if (getSpeed) material.uniforms.uSpeed.value = getSpeed();
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

/* ------------------------------------------------------------------ */
/* Éléments réutilisables                                              */
/* ------------------------------------------------------------------ */

export function Halo({ position = [0, 0, 0], color, scale = 1, getOpacity }: { position?: V3; color: string; scale?: number; getOpacity: Getter }) {
  const mat = useRef<THREE.SpriteMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.opacity = getOpacity();
  });
  return (
    <sprite position={position} scale={[scale, scale, scale]}>
      <spriteMaterial
        ref={mat}
        map={glowTexture()}
        color={color}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  );
}

const DIM = new THREE.Color("#3a403e");

/** Point lumineux qui passe de l'éteint à la couleur du flux */
export function Lamp({ position, color, getOn, size = 0.075, halo = 0.9 }: { position: V3; color: string; getOn: Getter; size?: number; halo?: number }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const lit = useMemo(() => new THREE.Color(color), [color]);
  useFrame(() => {
    if (mat.current) mat.current.color.copy(DIM).lerp(lit, getOn());
  });
  return (
    <group position={position}>
      <mesh geometry={SPHERE} scale={size}>
        <meshBasicMaterial ref={mat} color={DIM} toneMapped={false} />
      </mesh>
      <Halo color={color} scale={halo} getOpacity={() => getOn() * 0.8} />
    </group>
  );
}
