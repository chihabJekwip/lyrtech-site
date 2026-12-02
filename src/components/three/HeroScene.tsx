"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  BOX,
  Device,
  FlowTube,
  Halo,
  Lamp,
  Lines,
  OCTA,
  SPHERE,
  Shell,
  Slab,
  clamp01,
  panelTexture,
  rectXY,
  smooth,
  sub,
  type Getter,
  type TimeUniform,
  type V3,
} from "./kit";

/** Valeurs écrites par la page (scroll, souris) et lues à chaque image */
export interface HeroSignals {
  /** Progression visée, de 0 (hero) à 5 (tout est sous tension) */
  target: number;
  px: number;
  py: number;
}

const C = { fort: "#F5B83D", faible: "#4CC3FF", av: "#A98BFF", solaire: "#B5D334" } as const;

/** Révélation d'une couche (1 fort, 2 faible, 3 audiovisuel, 4 solaire) selon la progression p */
const layerOn = (layer: number, p: number) => clamp01((p - (layer - 0.6)) / 0.7);

interface SceneState {
  st: { p: number; t: number };
  time: TimeUniform;
}
const SceneContext = createContext<SceneState | null>(null);
function useScene() {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error("useScene en dehors de la scène");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Plan masse                                                          */
/*   Villa  : x ∈ [-11, -3], z ∈ [-3, 3], RDC + étage (x ∈ [-11, -5.5]) */
/*   Bureaux: x ∈ [2.5, 9.5], z ∈ [-4, 2], 4 niveaux de 3 m            */
/* ------------------------------------------------------------------ */

const LEVELS = [0, 3, 6, 9];

// Courant fort
const FORT_MAIN: V3[] = [
  [0.8, 0.08, 5.6],
  [0.8, 0.08, -3.62],
  [3.35, 0.08, -3.62],
];
const FORT_RISER: V3[] = [
  [3.1, 1.8, -3.62],
  [3.1, 11.75, -3.62],
];
const FORT_BRANCHES: V3[][] = LEVELS.map((l) => {
  const y = l + 2.75;
  return [
    [3.1, y, -3.62],
    [3.1, y, -2.2],
    [8.3, y, -2.2],
    [8.3, y, 0.4],
    [4.3, y, 0.4],
  ];
});
const OFFICE_LAMPS: V3[][] = LEVELS.map((l) =>
  (
    [
      [4.3, -2.2],
      [6.3, -2.2],
      [8.3, -2.2],
      [8.3, 0.4],
      [6.3, 0.4],
      [4.3, 0.4],
    ] as const
  ).map(([x, z]) => [x, l + 2.6, z] as V3),
);
const VILLA_FEED: V3[] = [
  [0.8, 0.08, 5.6],
  [-2.0, 0.08, 5.6],
  [-2.0, 0.08, -2.75],
  [-3.6, 0.08, -2.75],
  [-3.6, 0.7, -2.75],
];
const VILLA_GF: V3[] = [
  [-3.6, 1.5, -2.75],
  [-3.6, 2.75, -2.75],
  [-3.6, 2.75, -1.2],
  [-9.5, 2.75, -1.2],
  [-9.5, 2.75, 1.4],
  [-4.5, 2.75, 1.4],
];
const VILLA_UP: V3[] = [
  [-3.6, 2.75, -2.75],
  [-5.9, 2.75, -2.75],
  [-5.9, 5.75, -2.75],
  [-5.9, 5.75, -1.2],
  [-10.2, 5.75, -1.2],
  [-10.2, 5.75, 1.4],
  [-6.5, 5.75, 1.4],
];
const GARDEN: V3[] = [
  [-2.0, 0.08, 5.6],
  [-2.0, 0.08, 7.7],
  [-10.6, 0.08, 7.7],
];
const VILLA_LAMPS_GF: V3[] = [
  [-4.5, 2.6, -1.2],
  [-7, 2.6, -1.2],
  [-9.5, 2.6, -1.2],
  [-9.5, 2.6, 1.4],
  [-7, 2.6, 1.4],
  [-4.5, 2.6, 1.4],
];
const VILLA_LAMPS_UP: V3[] = [
  [-7.2, 5.6, -1.2],
  [-9.8, 5.6, -1.2],
  [-9.8, 5.6, 1.4],
  [-7.2, 5.6, 1.4],
];
const GARDEN_LAMPS: V3[] = [
  [-4.2, 0.32, 7.7],
  [-7.4, 0.32, 7.7],
  [-10.6, 0.32, 7.7],
];

// Courant faible
const DATA_RISER: V3[] = [
  [4.75, 1.9, -3.5],
  [4.75, 2.5, -3.5],
  [3.7, 2.5, -3.5],
  [3.7, 11.55, -3.5],
];
const DATA_BRANCHES: V3[][] = LEVELS.map((l) => {
  const y = l + 2.5;
  return [
    [3.7, y, -3.5],
    [6.3, y, -3.5],
    [6.3, y, -0.9],
  ];
});
const ROOF_CAM_A: V3[] = [
  [3.7, 11.55, -3.5],
  [3.7, 11.55, 1.85],
  [2.8, 11.55, 1.85],
];
const ROOF_CAM_B: V3[] = [
  [3.7, 11.55, 1.85],
  [9.25, 11.55, 1.85],
];
const ACCESS: V3[] = [
  [4.75, 0.12, -3.05],
  [4.75, 0.12, 1.9],
  [5.05, 0.12, 1.9],
  [5.05, 1.1, 1.95],
];
const VILLA_NET_A: V3[] = [
  [-4.4, 1.15, -2.85],
  [-4.4, 2.5, -2.85],
  [-3.25, 2.5, -2.85],
  [-3.25, 2.5, 2.85],
];
const VILLA_NET_B: V3[] = [
  [-4.4, 2.5, -2.85],
  [-10.8, 2.5, -2.85],
  [-10.8, 2.5, 2.85],
];

// Audiovisuel
const AV_MAIN: V3[] = [
  [4.2, 1.85, -3.85],
  [4.2, 7.0, -3.85],
  [7.2, 7.0, -3.85],
];
const AV_SPK_A: V3[] = [
  [5.6, 7.0, -3.85],
  [5.6, 8.15, -3.85],
];
const AV_SPK_B: V3[] = [
  [7.2, 7.0, -3.85],
  [8.8, 7.0, -3.85],
  [8.8, 8.15, -3.85],
];
const AV_VILLA: V3[] = [
  [-4.4, 0.9, -2.85],
  [-4.4, 0.35, -2.85],
  [-7.0, 0.35, -2.85],
  [-7.0, 0.95, -2.85],
];

// Solaire et domotique
const PANELS: V3[] = [-10.15, -8.95, -7.75, -6.55].flatMap((x) => [-1.7, 0.6].map((z) => [x, 6.5, z] as V3));
const PV_DOWN: V3[] = [
  [-6.55, 6.4, 1.05],
  [-5.35, 6.4, 1.05],
  [-5.35, 3.22, 1.05],
  [-3.3, 3.22, 1.05],
  [-3.3, 3.22, -1.3],
  [-3.3, 2.0, -1.3],
];
const PV_BATT: V3[] = [
  [-3.3, 1.4, -1.3],
  [-3.3, 1.4, -0.35],
  [-3.3, 1.05, -0.35],
];
const PV_TAB: V3[] = [
  [-3.3, 1.6, -1.55],
  [-3.3, 1.6, -2.6],
  [-3.55, 1.6, -2.75],
];
const DOMO_A: V3[] = [
  [-7.2, 2.62, 0.2],
  [-9.4, 2.62, 0.2],
  [-9.4, 2.62, 2.9],
  [-9.4, 2.4, 2.96],
];
const DOMO_B: V3[] = [
  [-7.2, 2.62, 0.2],
  [-6.0, 2.62, 0.2],
  [-6.0, 2.62, 2.9],
  [-6.0, 2.4, 2.96],
];
const DOMO_C: V3[] = [
  [-7.2, 2.62, 0.2],
  [-7.2, 5.62, 0.2],
  [-8.6, 5.62, 0.2],
  [-8.6, 5.62, 2.9],
  [-8.6, 5.4, 2.96],
];

// Façades
const OFFICE_MULLIONS = [3.9, 5.3, 6.7, 8.1].flatMap((x) => [x, 0.12, 2.0, x, 11.93, 2.0]);
const VILLA_WINDOWS = [
  ...rectXY(-10.2, 0.9, -8.6, 2.3, 3.0),
  ...rectXY(-6.8, 0.9, -5.2, 2.3, 3.0),
  ...rectXY(-4.6, 0.12, -3.4, 2.4, 3.0),
  ...rectXY(-9.5, 3.9, -7.7, 5.3, 3.0),
  ...rectXY(-7.0, 3.9, -6.0, 5.3, 3.0),
];
const PLOT = [
  -13.5, 0.01, -6, 12, 0.01, -6, 12, 0.01, -6, 12, 0.01, 9.5, 12, 0.01, 9.5, -13.5, 0.01, 9.5, -13.5, 0.01, 9.5, -13.5, 0.01, -6,
];

/* ------------------------------------------------------------------ */
/* Caméra                                                              */
/* ------------------------------------------------------------------ */

const KEYFRAMES: { pos: V3; look: V3 }[] = [
  { pos: [3, 17, 42], look: [0, 4.2, 0] }, // hero : les deux bâtiments
  { pos: [23, 11, 23], look: [4.5, 5.2, -1] }, // courant fort : colonne montante des bureaux
  { pos: [-7, 25, 36], look: [1.5, 4.6, -0.5] }, // courant faible : vue haute, caméras
  { pos: [12.5, 7.8, 11.5], look: [7, 7.3, -2.5] }, // audiovisuel : salle de réunion
  { pos: [-23, 14.5, 15], look: [-7.5, 4.3, 0] }, // solaire : toiture de la villa
  { pos: [4, 19, 46], look: [0, 4.6, 0] }, // fin : tout est sous tension
];

function Rig({ signals, still }: { signals: RefObject<HeroSignals>; still: boolean }) {
  const { st } = useScene();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const portrait = width / height < 1;
  const frames = useMemo(
    () => KEYFRAMES.map((k) => ({ pos: new THREE.Vector3(...k.pos), look: new THREE.Vector3(...k.look) })),
    [],
  );
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), px: 0, py: 0 }), []);

  useEffect(() => {
    camera.fov = portrait ? 44 : 35;
    if (width >= 1024) camera.setViewOffset(width, height, -width * 0.16, 0, width, height);
    else camera.setViewOffset(width, height, 0, height * (portrait ? 0.16 : 0.05), width, height);
    camera.updateProjectionMatrix();
  }, [camera, width, height, portrait]);

  useFrame((_, delta) => {
    const s = signals.current;
    const dt = Math.min(delta, 0.1);
    st.p = still ? s.target : THREE.MathUtils.damp(st.p, s.target, 3.2, dt);
    const p = Math.min(5, Math.max(0, st.p));
    const i = Math.min(4, Math.floor(p));
    const t = smooth(p - i);
    tmp.pos.lerpVectors(frames[i].pos, frames[i + 1].pos, t);
    tmp.look.lerpVectors(frames[i].look, frames[i + 1].look, t);
    if (portrait) tmp.pos.sub(tmp.look).multiplyScalar(1.5).add(tmp.look);
    if (!still) {
      tmp.px = THREE.MathUtils.damp(tmp.px, s.px, 2.5, dt);
      tmp.py = THREE.MathUtils.damp(tmp.py, s.py, 2.5, dt);
      const idle = 1 - clamp01(p);
      tmp.pos.x += tmp.px * 0.9 + Math.sin(st.t * 0.15) * 0.6 * idle;
      tmp.pos.y += -tmp.py * 0.45;
    }
    camera.position.copy(tmp.pos);
    camera.lookAt(tmp.look);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Architecture                                                        */
/* ------------------------------------------------------------------ */

function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#08382b" roughness={1} />
      </mesh>
      <gridHelper args={[160, 80, "#10503e", "#0c4334"]} position={[0, 0.002, 0]} />
      <Lines segments={PLOT} color="#b5d334" opacity={0.22} />
    </group>
  );
}

function Office() {
  return (
    <group>
      <Slab size={[7.3, 0.12, 6.3]} position={[6, 0.06, -1]} />
      {[3, 6, 9].map((y) => (
        <Slab key={y} size={[7, 0.14, 6]} position={[6, y, -1]} color="#104a3a" />
      ))}
      <Slab size={[7.3, 0.18, 6.3]} position={[6, 12, -1]} color="#104a3a" />
      <Shell size={[7, 12, 6]} position={[6, 6, -1]} />
      <Lines segments={OFFICE_MULLIONS} opacity={0.3} />
      {/* Salle de réunion du 2e étage */}
      <mesh geometry={BOX} position={[7.2, 6.76, -1.6]} scale={[2.8, 0.07, 1.2]}>
        <meshStandardMaterial color="#2a6b55" roughness={0.6} />
      </mesh>
      <mesh geometry={BOX} position={[7.2, 6.4, -1.6]} scale={[0.5, 0.7, 0.45]}>
        <meshStandardMaterial color="#1d5847" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Villa() {
  return (
    <group>
      <Slab size={[8.3, 0.12, 6.3]} position={[-7, 0.06, 0]} />
      <Slab size={[8, 0.14, 6]} position={[-7, 3, 0]} color="#104a3a" />
      <Slab size={[5.5, 0.16, 6]} position={[-8.25, 6, 0]} color="#104a3a" />
      <Shell size={[8, 3, 6]} position={[-7, 1.5, 0]} />
      <Shell size={[5.5, 3, 6]} position={[-8.25, 4.5, 0]} />
      <Lines segments={VILLA_WINDOWS} opacity={0.5} />
      {/* Piscine */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7.5, 0.03, 5.6]}>
        <planeGeometry args={[6, 2.6]} />
        <meshStandardMaterial color="#0f5560" roughness={0.15} metalness={0.2} />
      </mesh>
      {/* Coffret de comptage en limite de parcelle */}
      <mesh geometry={BOX} position={[0.8, 0.55, 5.75]} scale={[0.6, 1.0, 0.3]}>
        <meshStandardMaterial color="#1f5a48" roughness={0.6} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Équipements                                                         */
/* ------------------------------------------------------------------ */

const CONE = (() => {
  const g = new THREE.ConeGeometry(0.9, 2.6, 20, 1, true);
  g.translate(0, -1.3, 0);
  return g;
})();
const OFF = new THREE.Color("#24493c");
const FAIBLE = new THREE.Color(C.faible);

function Cctv({ position, rotY, getOn }: { position: V3; rotY: number; getOn: Getter }) {
  const cone = useRef<THREE.MeshBasicMaterial>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const o = getOn();
    if (cone.current) cone.current.opacity = o * 0.1;
    if (led.current) led.current.color.copy(OFF).lerp(FAIBLE, o);
  });
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={BOX} scale={[0.22, 0.18, 0.42]}>
        <meshStandardMaterial color="#dde7e1" roughness={0.5} />
      </mesh>
      <mesh geometry={SPHERE} position={[0, 0, 0.23]} scale={0.07}>
        <meshBasicMaterial ref={led} color={OFF} toneMapped={false} />
      </mesh>
      <mesh geometry={CONE} rotation={[-Math.PI / 2 + 0.62, 0, 0]} position={[0, 0, 0.2]}>
        <meshBasicMaterial
          ref={cone}
          color={C.faible}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

let screenTex: THREE.Texture | null = null;
function screenTexture() {
  if (screenTex) return screenTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 144;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 256, 144);
  grad.addColorStop(0, "#3b2a7a");
  grad.addColorStop(1, "#a98bff");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 144);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.fillRect(22, 26, 120, 12);
  g.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 3; i++) g.fillRect(22, 56 + i * 18, 90 - i * 14, 7);
  g.fillStyle = "rgba(181,211,52,0.9)";
  [40, 62, 30, 78].forEach((h, i) => g.fillRect(160 + i * 20, 118 - h, 12, h));
  screenTex = new THREE.CanvasTexture(c);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  return screenTex;
}

function Screen({ position, size, getOn }: { position: V3; size: [number, number]; getOn: Getter }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.color.setScalar(0.004 + getOn() * 0.996);
  });
  return (
    <group position={position}>
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial ref={mat} map={screenTexture()} toneMapped={false} />
      </mesh>
      <Halo position={[0, 0, 0.05]} color={C.av} scale={size[0] * 1.9} getOpacity={() => getOn() * 0.45} />
    </group>
  );
}

function SolarArray({ getOn }: { getOn: Getter }) {
  const { st } = useScene();
  const material = useMemo(() => {
    const tex = panelTexture();
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(C.solaire),
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.3,
    });
  }, []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    material.emissiveIntensity = getOn() * (0.32 + 0.12 * Math.sin(st.t * 1.6));
  });
  return (
    <group>
      {PANELS.map((p) => (
        <group key={`${p[0]}:${p[2]}`} position={p}>
          <mesh geometry={BOX} rotation={[0.35, 0, 0]} scale={[1.1, 0.05, 0.75]} material={material} />
          <mesh geometry={BOX} position={[0, -0.25, -0.15]} scale={[0.06, 0.4, 0.06]}>
            <meshStandardMaterial color="#577367" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Les quatre couches                                                  */
/* ------------------------------------------------------------------ */

function Layers() {
  const { st, time } = useScene();
  /** Allumage d'un élément de la couche `layer` entre a et b (fractions de la couche) */
  const on = (layer: number, a: number, b: number): Getter => () => sub(layerOn(layer, st.p), a, b);
  const pulse = (phase: number): Getter => () => 0.55 + 0.45 * Math.sin(st.t * 9 + phase);

  return (
    <group>
      {/* 1. Courant fort */}
      <FlowTube points={FORT_MAIN} color={C.fort} time={time} getReveal={on(1, 0, 0.3)} radius={0.06} />
      <FlowTube points={VILLA_FEED} color={C.fort} time={time} getReveal={on(1, 0.05, 0.36)} radius={0.06} />
      <FlowTube points={FORT_RISER} color={C.fort} time={time} getReveal={on(1, 0.28, 0.55)} radius={0.06} />
      {FORT_BRANCHES.map((pts, i) => (
        <FlowTube key={i} points={pts} color={C.fort} time={time} getReveal={on(1, 0.45 + i * 0.1, 0.7 + i * 0.1)} />
      ))}
      {OFFICE_LAMPS.map((lamps, i) =>
        lamps.map((pos, k) => {
          const a = 0.45 + i * 0.1 + 0.25 * ((k + 0.6) / 6);
          return <Lamp key={`${i}-${k}`} position={pos} color={C.fort} getOn={on(1, a, a + 0.04)} />;
        }),
      )}
      <FlowTube points={VILLA_GF} color={C.fort} time={time} getReveal={on(1, 0.36, 0.66)} />
      {VILLA_LAMPS_GF.map((pos, k) => {
        const a = 0.42 + 0.24 * (k / 6);
        return <Lamp key={k} position={pos} color={C.fort} getOn={on(1, a, a + 0.04)} />;
      })}
      <FlowTube points={VILLA_UP} color={C.fort} time={time} getReveal={on(1, 0.46, 0.82)} />
      {VILLA_LAMPS_UP.map((pos, k) => {
        const a = 0.62 + 0.18 * (k / 4);
        return <Lamp key={k} position={pos} color={C.fort} getOn={on(1, a, a + 0.04)} />;
      })}
      <FlowTube points={GARDEN} color={C.fort} time={time} getReveal={on(1, 0.3, 0.5)} />
      {GARDEN_LAMPS.map((pos, k) => (
        <Lamp key={k} position={pos} color={C.fort} getOn={on(1, 0.36 + k * 0.05, 0.4 + k * 0.05)} halo={1.3} />
      ))}
      <Device position={[3.35, 0.95, -3.62]} size={[0.9, 1.7, 0.42]} color={C.fort} getOn={on(1, 0.24, 0.32)} />
      <Device position={[-3.6, 1.1, -2.88]} size={[0.6, 0.8, 0.18]} color={C.fort} getOn={on(1, 0.32, 0.4)} />

      {/* 2. Courant faible */}
      <Device position={[4.75, 0.95, -3.5]} size={[0.7, 1.8, 0.8]} color={C.faible} getOn={on(2, 0, 0.12)} />
      <FlowTube points={DATA_RISER} color={C.faible} time={time} getReveal={on(2, 0, 0.35)} />
      {DATA_BRANCHES.map((pts, i) => (
        <FlowTube key={i} points={pts} color={C.faible} time={time} getReveal={on(2, 0.3 + i * 0.1, 0.52 + i * 0.1)} />
      ))}
      {LEVELS.map((l, i) => (
        <Lamp key={l} position={[6.3, l + 2.42, -0.9]} color={C.faible} getOn={on(2, 0.5 + i * 0.1, 0.56 + i * 0.1)} size={0.1} />
      ))}
      <FlowTube points={ROOF_CAM_A} color={C.faible} time={time} getReveal={on(2, 0.6, 0.84)} />
      <FlowTube points={ROOF_CAM_B} color={C.faible} time={time} getReveal={on(2, 0.66, 0.92)} />
      <Cctv position={[2.75, 11.62, 1.95]} rotY={-Math.PI / 4} getOn={on(2, 0.84, 0.92)} />
      <Cctv position={[9.3, 11.62, 1.95]} rotY={Math.PI / 4} getOn={on(2, 0.92, 1)} />
      <FlowTube points={ACCESS} color={C.faible} time={time} getReveal={on(2, 0.15, 0.45)} />
      <Device position={[5.05, 1.3, 2.06]} size={[0.22, 0.32, 0.05]} color={C.faible} getOn={on(2, 0.45, 0.5)} />
      <Device position={[-4.4, 1.0, -2.9]} size={[0.4, 0.25, 0.12]} color={C.faible} getOn={on(2, 0.05, 0.15)} />
      <FlowTube points={VILLA_NET_A} color={C.faible} time={time} getReveal={on(2, 0.2, 0.5)} />
      <FlowTube points={VILLA_NET_B} color={C.faible} time={time} getReveal={on(2, 0.25, 0.6)} />
      <Cctv position={[-3.15, 2.62, 3.05]} rotY={Math.PI / 4} getOn={on(2, 0.5, 0.58)} />
      <Cctv position={[-10.85, 2.62, 3.05]} rotY={-Math.PI / 4} getOn={on(2, 0.6, 0.68)} />

      {/* 3. Audiovisuel */}
      <FlowTube points={AV_MAIN} color={C.av} time={time} getReveal={on(3, 0, 0.5)} />
      <FlowTube points={AV_SPK_A} color={C.av} time={time} getReveal={on(3, 0.45, 0.66)} />
      <FlowTube points={AV_SPK_B} color={C.av} time={time} getReveal={on(3, 0.48, 0.72)} />
      <Screen position={[7.2, 7.75, -3.9]} size={[2.4, 1.35]} getOn={on(3, 0.5, 0.65)} />
      <Device position={[5.6, 8.4, -3.78]} size={[0.35, 0.5, 0.22]} color={C.av} getOn={on(3, 0.66, 0.74)} pulse={pulse(0)} />
      <Device position={[8.8, 8.4, -3.78]} size={[0.35, 0.5, 0.22]} color={C.av} getOn={on(3, 0.7, 0.78)} pulse={pulse(1.7)} />
      <Lamp position={[6.6, 6.84, -1.6]} color={C.av} getOn={on(3, 0.72, 0.8)} size={0.06} halo={0.6} />
      <Lamp position={[7.8, 6.84, -1.6]} color={C.av} getOn={on(3, 0.74, 0.82)} size={0.06} halo={0.6} />
      <FlowTube points={AV_VILLA} color={C.av} time={time} getReveal={on(3, 0.2, 0.55)} />
      <Screen position={[-7, 1.45, -2.9]} size={[1.8, 1.0]} getOn={on(3, 0.55, 0.7)} />
      <Device position={[-8.3, 0.55, -2.7]} size={[0.3, 1.0, 0.3]} color={C.av} getOn={on(3, 0.68, 0.76)} pulse={pulse(0.6)} />
      <Device position={[-5.7, 0.55, -2.7]} size={[0.3, 1.0, 0.3]} color={C.av} getOn={on(3, 0.7, 0.78)} pulse={pulse(2.4)} />

      {/* 4. Solaire et domotique */}
      <SolarArray getOn={on(4, 0, 0.25)} />
      <FlowTube points={PV_DOWN} color={C.solaire} time={time} getReveal={on(4, 0.1, 0.5)} radius={0.055} />
      <Device position={[-3.22, 1.7, -1.3]} size={[0.16, 0.6, 0.45]} color={C.solaire} getOn={on(4, 0.45, 0.52)} />
      <FlowTube points={PV_BATT} color={C.solaire} time={time} getReveal={on(4, 0.5, 0.65)} />
      <Device position={[-3.25, 0.55, -0.35]} size={[0.22, 0.9, 0.55]} color={C.solaire} getOn={on(4, 0.62, 0.7)} />
      <FlowTube points={PV_TAB} color={C.solaire} time={time} getReveal={on(4, 0.5, 0.7)} />
      <mesh geometry={OCTA} position={[-7.2, 2.5, 0.2]} scale={0.14}>
        <meshStandardMaterial color="#e8f0eb" emissive={C.solaire} emissiveIntensity={0.4} />
      </mesh>
      <FlowTube points={DOMO_A} color={C.solaire} time={time} getReveal={on(4, 0.55, 0.85)} radius={0.028} />
      <FlowTube points={DOMO_B} color={C.solaire} time={time} getReveal={on(4, 0.6, 0.88)} radius={0.028} />
      <FlowTube points={DOMO_C} color={C.solaire} time={time} getReveal={on(4, 0.62, 0.95)} radius={0.028} />
      <Lamp position={[-9.4, 2.36, 3.0]} color={C.solaire} getOn={on(4, 0.85, 0.9)} size={0.09} />
      <Lamp position={[-6.0, 2.36, 3.0]} color={C.solaire} getOn={on(4, 0.88, 0.93)} size={0.09} />
      <Lamp position={[-8.6, 5.36, 3.0]} color={C.solaire} getOn={on(4, 0.95, 1)} size={0.09} />
    </group>
  );
}

/** Voyant du coffret : clignote tant que rien n'est sous tension */
function StandbyLed() {
  const { st } = useScene();
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const getOpacity = () => {
    const live = layerOn(1, st.p);
    return live > 0.05 ? 0.9 : 0.35 + 0.35 * Math.max(0, Math.sin(st.t * 3));
  };
  useFrame(() => {
    if (mat.current) mat.current.opacity = Math.min(1, getOpacity() + 0.1);
  });
  return (
    <group position={[0.8, 0.95, 5.92]}>
      <mesh geometry={SPHERE} scale={0.06}>
        <meshBasicMaterial ref={mat} color={C.solaire} transparent toneMapped={false} />
      </mesh>
      <Halo color={C.solaire} scale={0.8} getOpacity={getOpacity} />
    </group>
  );
}

function SceneRoot({ signals, still }: { signals: RefObject<HeroSignals>; still: boolean }) {
  const st = useMemo(() => ({ p: still ? signals.current.target : 0, t: 0 }), [still, signals]);
  const time = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const ctx = useMemo(() => ({ st, time }), [st, time]);
  useFrame((_, delta) => {
    if (still) return;
    const dt = Math.min(delta, 0.1);
    time.value += dt;
    st.t += dt;
  });
  return (
    <SceneContext.Provider value={ctx}>
      <fog attach="fog" args={["#072e23", 34, 82]} />
      <ambientLight intensity={0.8} color="#d6e8de" />
      <directionalLight position={[12, 22, 14]} intensity={1.25} />
      <Rig signals={signals} still={still} />
      <Ground />
      <Office />
      <Villa />
      <Layers />
      <StandbyLed />
    </SceneContext.Provider>
  );
}

export default function HeroScene({
  signals,
  active,
  still,
  maxDpr = 1.75,
}: {
  signals: RefObject<HeroSignals>;
  active: boolean;
  still: boolean;
  maxDpr?: number;
}) {
  return (
    <Canvas
      dpr={[1, maxDpr]}
      flat
      frameloop={still ? "demand" : active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 35, near: 0.5, far: 150, position: [1.5, 13, 31] }}
      style={{ pointerEvents: "none" }}
    >
      <SceneRoot signals={signals} still={still} />
    </Canvas>
  );
}
