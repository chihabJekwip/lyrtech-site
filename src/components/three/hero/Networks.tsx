"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BOX, FlowTube, Halo, sub, type Getter, type V3 } from "../kit";
import { arrivalOf, layerOn, useScene } from "./context";
import { useMats } from "./materials";
import { screenTexture } from "./textures";

/* Couleurs des quatre réseaux (repères de la charte) */
export const NET = { fort: "#E8A23A", faible: "#3FA3E0", av: "#8F7CF0", solaire: "#9CBF2A" } as const;
const GAIN = 3.2;
const WARM = new THREE.Color("#ffd9a8");
const DARK_LED = new THREE.Color("#2a302e");

const DISC = new THREE.CircleGeometry(1, 28);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);

/* ------------------------------------------------------------------ */
/* Tracés (mêmes plans que les métiers décrits dans le texte)          */
/* ------------------------------------------------------------------ */

const LEVELS = [0, 3, 6, 9];

// Courant fort
const FORT_MAIN: V3[] = [
  [0.8, 0.08, 5.6],
  [0.8, 0.08, -3.62],
  [3.35, 0.08, -3.62],
];
const FORT_RISER: V3[] = [
  [3.1, 1.8, -3.55],
  [3.1, 11.75, -3.55],
];
const FORT_BRANCHES: V3[][] = LEVELS.map((l) => {
  const y = l + 2.75;
  return [
    [3.1, y, -3.55],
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
  ).map(([x, z]) => [x, l + 2.83, z] as V3),
);
const VILLA_FEED: V3[] = [
  [0.8, 0.08, 5.6],
  [-2.0, 0.08, 5.6],
  [-2.0, 0.08, -2.62],
  [-3.6, 0.08, -2.62],
  [-3.6, 0.7, -2.62],
];
const VILLA_GF: V3[] = [
  [-3.6, 1.5, -2.62],
  [-3.6, 2.75, -2.62],
  [-3.6, 2.75, -1.2],
  [-9.5, 2.75, -1.2],
  [-9.5, 2.75, 1.4],
  [-4.5, 2.75, 1.4],
];
const VILLA_UP: V3[] = [
  [-3.6, 2.75, -2.62],
  [-5.9, 2.75, -2.62],
  [-5.9, 5.75, -2.62],
  [-5.9, 5.75, -1.2],
  [-10.2, 5.75, -1.2],
  [-10.2, 5.75, 1.4],
  [-6.5, 5.75, 1.4],
];
const GARDEN: V3[] = [
  [-2.0, 0.08, 5.6],
  [-2.0, 0.08, 8.3],
  [-10.6, 0.08, 8.3],
];
const VILLA_LAMPS_GF: V3[] = [
  [-4.5, 2.96, -1.2],
  [-7, 2.96, -1.2],
  [-9.5, 2.96, -1.2],
  [-9.5, 2.96, 1.4],
  [-7, 2.96, 1.4],
  [-4.5, 2.96, 1.4],
];
const VILLA_LAMPS_UP: V3[] = [
  [-7.2, 5.96, -1.2],
  [-9.8, 5.96, -1.2],
  [-9.8, 5.96, 1.4],
  [-7.2, 5.96, 1.4],
];
const GARDEN_LAMPS: V3[] = [
  [-4.2, 0, 8.3],
  [-7.4, 0, 8.3],
  [-10.6, 0, 8.3],
];

// Courant faible
const DATA_RISER: V3[] = [
  [4.75, 1.9, -3.45],
  [4.75, 2.5, -3.45],
  [3.7, 2.5, -3.45],
  [3.7, 11.55, -3.45],
];
const DATA_BRANCHES: V3[][] = LEVELS.map((l) => {
  const y = l + 2.55;
  return [
    [3.7, y, -3.45],
    [6.3, y, -3.45],
    [6.3, y, -0.9],
  ];
});
const ROOF_CAM_A: V3[] = [
  [3.7, 11.55, -3.45],
  [3.7, 11.55, 1.75],
  [2.85, 11.55, 1.75],
];
const ROOF_CAM_B: V3[] = [
  [3.7, 11.55, 1.75],
  [9.15, 11.55, 1.75],
];
const ACCESS: V3[] = [
  [4.75, 0.12, -3.05],
  [4.75, 0.12, 1.85],
  [5.05, 0.12, 1.85],
  [5.05, 1.1, 2.0],
];
const VILLA_NET_A: V3[] = [
  [-4.4, 1.15, -2.7],
  [-4.4, 2.55, -2.7],
  [-3.4, 2.55, -2.7],
  [-3.4, 2.55, 2.6],
];
const VILLA_NET_B: V3[] = [
  [-4.4, 2.55, -2.7],
  [-10.6, 2.55, -2.7],
  [-10.6, 2.55, 2.6],
];

// Audiovisuel
const AV_MAIN: V3[] = [
  [4.2, 1.85, -3.85],
  [4.2, 7.0, -3.85],
  [7.2, 7.0, -3.85],
];
const AV_SPK_A: V3[] = [
  [5.6, 7.0, -3.85],
  [5.6, 8.35, -3.85],
];
const AV_SPK_B: V3[] = [
  [7.2, 7.0, -3.85],
  [8.8, 7.0, -3.85],
  [8.8, 8.35, -3.85],
];
const AV_VILLA: V3[] = [
  [-4.4, 0.9, -2.85],
  [-4.4, 0.35, -2.85],
  [-7.0, 0.35, -2.85],
  [-7.0, 0.95, -2.85],
];

// Solaire et domotique
const PANEL_ROWS = [-1.55, 0.75];
const PANEL_COLS = [-10.15, -8.95, -7.75, -6.55];
const PV_DOWN: V3[] = [
  [-6.55, 6.4, 1.05],
  [-5.35, 6.4, 1.05],
  [-5.35, 3.3, 1.05],
  [-3.3, 3.3, 1.05],
  [-3.3, 3.3, -1.3],
  [-3.3, 2.05, -1.3],
];
const PV_BATT: V3[] = [
  [-3.3, 1.4, -1.3],
  [-3.3, 1.4, -0.35],
  [-3.3, 1.05, -0.35],
];
const PV_TAB: V3[] = [
  [-3.3, 1.6, -1.55],
  [-3.3, 1.6, -2.55],
  [-3.55, 1.6, -2.62],
];
const DOMO_A: V3[] = [
  [-7.2, 2.9, 0.2],
  [-9.4, 2.9, 0.2],
  [-9.4, 2.9, 2.6],
];
const DOMO_B: V3[] = [
  [-7.2, 2.9, 0.2],
  [-6.0, 2.9, 0.2],
  [-6.0, 2.9, 2.6],
];
const DOMO_C: V3[] = [
  [-7.2, 2.9, 0.2],
  [-7.2, 5.9, 0.2],
  [-8.6, 5.9, 0.2],
  [-8.6, 5.9, 2.6],
];

/* ------------------------------------------------------------------ */
/* Équipements                                                         */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Voyants et plafonniers : regroupés en maillages instanciés           */
/* (un appel de rendu pour tous, au lieu d'un par objet)               */
/* ------------------------------------------------------------------ */

interface LedEntry {
  anchor: THREE.Object3D;
  lit: THREE.Color;
  getOn: Getter;
  blink?: Getter;
  size: number;
}

interface LampEntry {
  position: V3;
  size: number;
  getOn: Getter;
}

interface Registry {
  leds: LedEntry[];
  lamps: LampEntry[];
  version: { value: number };
}

const RegistryContext = createContext<Registry | null>(null);
const useRegistry = () => {
  const r = useContext(RegistryContext);
  if (!r) throw new Error("Voyant hors du registre");
  return r;
};

const MAX_LEDS = 96;
const MAX_LAMPS = 48;
const tmpColor = new THREE.Color();
const tmpMatrix = new THREE.Matrix4();
const tmpScale = new THREE.Vector3();
const tmpPos = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const DOWN = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));

/** Dessine tous les voyants et plafonniers inscrits par les équipements */
function InstancedLights({ registry }: { registry: Registry }) {
  const { m } = useMats();
  const leds = useRef<THREE.InstancedMesh>(null);
  const lampBodies = useRef<THREE.InstancedMesh>(null);
  const lampGlow = useRef<THREE.InstancedMesh>(null);
  const placed = useRef(-1);
  const ledMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), []);
  useEffect(
    () => () => {
      ledMat.dispose();
      glowMat.dispose();
    },
    [ledMat, glowMat],
  );

  useFrame(() => {
    const L = leds.current;
    const B = lampBodies.current;
    const G = lampGlow.current;
    if (!L || !B || !G) return;
    // Positions : calculées une fois que tous les équipements sont montés
    if (placed.current !== registry.version.value) {
      placed.current = registry.version.value;
      registry.leds.forEach((e, i) => {
        e.anchor.updateWorldMatrix(true, false);
        e.anchor.matrixWorld.decompose(tmpPos, tmpQuat, tmpScale);
        tmpMatrix.compose(tmpPos, tmpQuat, tmpScale.setScalar(e.size));
        L.setMatrixAt(i, tmpMatrix);
      });
      L.count = registry.leds.length;
      L.instanceMatrix.needsUpdate = true;
      registry.lamps.forEach((e, i) => {
        tmpPos.set(e.position[0], e.position[1] + 0.02, e.position[2]);
        tmpMatrix.compose(tmpPos, tmpQuat.identity(), tmpScale.set(e.size * 1.15, 0.03, e.size * 1.15));
        B.setMatrixAt(i, tmpMatrix);
        tmpPos.set(e.position[0], e.position[1], e.position[2]);
        tmpMatrix.compose(tmpPos, DOWN, tmpScale.setScalar(e.size));
        G.setMatrixAt(i, tmpMatrix);
      });
      B.count = G.count = registry.lamps.length;
      B.instanceMatrix.needsUpdate = true;
      G.instanceMatrix.needsUpdate = true;
      B.computeBoundingSphere();
      G.computeBoundingSphere();
      L.computeBoundingSphere();
    }
    registry.leds.forEach((e, i) => {
      const o = e.getOn() * (e.blink ? e.blink() : 1);
      tmpColor.copy(DARK_LED).lerp(e.lit, o);
      L.setColorAt(i, tmpColor);
    });
    if (L.instanceColor) L.instanceColor.needsUpdate = true;
    registry.lamps.forEach((e, i) => {
      tmpColor.copy(WARM).multiplyScalar(0.25 + e.getOn() * 7);
      G.setColorAt(i, tmpColor);
    });
    if (G.instanceColor) G.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={leds} args={[BOX, ledMat, MAX_LEDS]} frustumCulled={false} />
      <instancedMesh ref={lampBodies} args={[CYL, m.plastique, MAX_LAMPS]} frustumCulled={false} />
      <instancedMesh ref={lampGlow} args={[DISC, glowMat, MAX_LAMPS]} frustumCulled={false} />
    </group>
  );
}

/** Voyant : sombre hors tension, coloré et lumineux sous tension (inscrit dans le maillage instancié) */
function Led({ position, color, getOn, size = 0.03, intensity = 5, blink }: { position: V3; color: string; getOn: Getter; size?: number; intensity?: number; blink?: Getter }) {
  const registry = useRegistry();
  const anchor = useRef<THREE.Group>(null);
  const lit = useMemo(() => new THREE.Color(color).multiplyScalar(intensity), [color, intensity]);
  const latest = useRef({ getOn, blink });
  useEffect(() => {
    latest.current = { getOn, blink };
  });
  useEffect(() => {
    const object = anchor.current;
    if (!object) return;
    const entry: LedEntry = { anchor: object, lit, size, getOn: () => latest.current.getOn(), blink: blink ? () => latest.current.blink?.() ?? 1 : undefined };
    registry.leds.push(entry);
    registry.version.value++;
    return () => {
      registry.leds.splice(registry.leds.indexOf(entry), 1);
      registry.version.value++;
    };
  }, [registry, lit, size, blink]);
  return <group ref={anchor} position={position} />;
}

/** Plafonnier encastré : diffuseur blanc chaud sous tension (inscrit dans le maillage instancié) */
function CeilingLight({ position, getOn, size = 0.13 }: { position: V3; getOn: Getter; size?: number }) {
  const registry = useRegistry();
  const latest = useRef(getOn);
  useEffect(() => {
    latest.current = getOn;
  });
  const [x, y, z] = position;
  useEffect(() => {
    const entry: LampEntry = { position: [x, y, z], size, getOn: () => latest.current() };
    registry.lamps.push(entry);
    registry.version.value++;
    return () => {
      registry.lamps.splice(registry.lamps.indexOf(entry), 1);
      registry.version.value++;
    };
  }, [registry, x, y, z, size]);
  return null;
}

/** Borne lumineuse de jardin */
function Bollard({ position, getOn }: { position: V3; getOn: Getter }) {
  const { m } = useMats();
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (glow.current) glow.current.color.copy(WARM).multiplyScalar(0.3 + getOn() * 6);
  });
  return (
    <group position={position}>
      <mesh geometry={CYL} material={m.alu} scale={[0.075, 0.62, 0.075]} position={[0, 0.31, 0]} castShadow />
      <mesh geometry={CYL} scale={[0.07, 0.1, 0.07]} position={[0, 0.55, 0]}>
        <meshBasicMaterial ref={glow} color={WARM} />
      </mesh>
      <mesh geometry={CYL} material={m.alu} scale={[0.09, 0.03, 0.09]} position={[0, 0.63, 0]} />
      <Halo position={[0, 0.5, 0]} color="#ffd9a8" scale={1.3} getOpacity={() => getOn() * 0.5} />
    </group>
  );
}

/** Armoire, baie ou coffret : caisson réaliste et rangée de voyants */
function Cabinet({
  position,
  size,
  facing = "z",
  color,
  getOn,
  material = "tole",
  leds = 3,
}: {
  position: V3;
  size: V3;
  facing?: "z" | "-x" | "-z";
  color: string;
  getOn: Getter;
  material?: "tole" | "noir" | "plastique";
  leds?: number;
}) {
  const { m } = useMats();
  const rot = facing === "z" ? 0 : facing === "-x" ? -Math.PI / 2 : Math.PI;
  const [w, h, d] = size;
  return (
    <group position={position} rotation-y={rot}>
      <mesh geometry={BOX} material={m[material]} scale={[w, h, d]} castShadow receiveShadow />
      {/* Joint de porte */}
      <mesh geometry={BOX} material={m.noir} scale={[0.008, h * 0.92, 0.004]} position={[w * 0.12, 0, d / 2 + 0.002]} />
      {Array.from({ length: leds }, (_, i) => (
        <Led key={i} position={[-w * 0.3 + i * 0.05, h * 0.36, d / 2 + 0.012]} color={color} getOn={getOn} size={0.028} />
      ))}
    </group>
  );
}

const CONE = (() => {
  const g = new THREE.ConeGeometry(0.9, 2.6, 24, 1, true);
  g.translate(0, -1.3, 0);
  return g;
})();

/** Caméra tube : boîtier blanc, objectif, champ de vision discret */
function Cctv({ position, rotY, getOn }: { position: V3; rotY: number; getOn: Getter }) {
  const { m } = useMats();
  const cone = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (cone.current) cone.current.opacity = getOn() * 0.08;
  });
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={BOX} material={m.alu} scale={[0.05, 0.2, 0.05]} position={[0, 0.12, -0.12]} />
      <mesh geometry={CYL} material={m.plastique} scale={[0.09, 0.42, 0.09]} rotation-x={Math.PI / 2 - 0.35} castShadow />
      <mesh geometry={CYL} material={m.noir} scale={[0.065, 0.02, 0.065]} rotation-x={Math.PI / 2 - 0.35} position={[0, -0.07, 0.2]} />
      <Led position={[0.06, 0.04, 0.17]} color={NET.faible} getOn={getOn} size={0.018} />
      <mesh geometry={CONE} rotation={[-Math.PI / 2 + 0.35, 0, 0]} position={[0, -0.07, 0.2]}>
        <meshBasicMaterial
          ref={cone}
          color={NET.faible}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/** Écran mural : dalle noire, image lumineuse quand il est alimenté */
function Screen({ position, size, getOn, rotY = 0 }: { position: V3; size: [number, number]; getOn: Getter; rotY?: number }) {
  const { m } = useMats();
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.color.setScalar(0.02 + getOn() * 1.6);
  });
  return (
    <group position={position} rotation-y={rotY}>
      <mesh geometry={BOX} material={m.noir} scale={[size[0] + 0.06, size[1] + 0.06, 0.05]} />
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={size} />
        <meshBasicMaterial ref={mat} map={screenTexture()} color="#050505" />
      </mesh>
    </group>
  );
}

/** Enceinte murale */
function Speaker({ position, getOn, pulse }: { position: V3; getOn: Getter; pulse: Getter }) {
  const { m } = useMats();
  return (
    <group position={position}>
      <mesh geometry={BOX} material={m.noir} scale={[0.3, 0.46, 0.2]} castShadow />
      <mesh geometry={DISC} material={m.tissu} scale={0.1} position={[0, -0.06, 0.101]} />
      <Led position={[0, 0.17, 0.105]} color={NET.av} getOn={getOn} blink={pulse} size={0.02} />
    </group>
  );
}

/** Champ photovoltaïque sur la toiture de la villa (trois géométries fusionnées) */
function SolarArray() {
  const { m } = useMats();
  const { panels, frames, posts } = useMemo(() => {
    const panels: THREE.BufferGeometry[] = [];
    const frames: THREE.BufferGeometry[] = [];
    const posts: THREE.BufferGeometry[] = [];
    const tilt = new THREE.Matrix4().makeRotationX(0.28);
    for (const x of PANEL_COLS) {
      for (const z of PANEL_ROWS) {
        const at = new THREE.Matrix4().makeTranslation(x, 6.62, z).multiply(tilt);
        const panel = new THREE.BoxGeometry(1.08, 0.04, 1.7);
        panel.applyMatrix4(at);
        panels.push(panel);
        for (const dz of [0.86, -0.86]) {
          const f = new THREE.BoxGeometry(1.12, 0.05, 0.04);
          f.translate(0, -0.005, dz);
          f.applyMatrix4(at);
          frames.push(f);
        }
        const post = new THREE.BoxGeometry(0.05, 0.42, 0.05);
        post.translate(x, 6.42, z - 0.6);
        posts.push(post);
      }
    }
    const merge = (list: THREE.BufferGeometry[]) => {
      const g = mergeGeometries(list, false) ?? new THREE.BufferGeometry();
      list.forEach((x) => x.dispose());
      return g;
    };
    return { panels: merge(panels), frames: merge(frames), posts: merge(posts) };
  }, []);
  useEffect(
    () => () => {
      panels.dispose();
      frames.dispose();
      posts.dispose();
    },
    [panels, frames, posts],
  );
  return (
    <group>
      <mesh geometry={panels} material={m.pv} castShadow receiveShadow />
      <mesh geometry={frames} material={m.aluClair} castShadow />
      <mesh geometry={posts} material={m.alu} castShadow />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Les quatre couches                                                  */
/* ------------------------------------------------------------------ */

export function Networks() {
  const registry = useMemo<Registry>(() => ({ leds: [], lamps: [], version: { value: 0 } }), []);
  return (
    <RegistryContext.Provider value={registry}>
      <NetworkItems />
      <InstancedLights registry={registry} />
    </RegistryContext.Provider>
  );
}

function NetworkItems() {
  const { st, time, layers, xray } = useScene();
  const { m } = useMats();
  const calm = () => (xray !== undefined ? (xray > 0.5 ? 0.9 : 0.12) : 1 - 0.7 * arrivalOf(st.p));
  /** Allumage d'un élément de la couche `layer` entre a et b (fractions de la couche) */
  const on =
    (layer: number, a: number, b: number): Getter =>
    () =>
      layers.includes(layer) ? sub(layerOn(layer, st.p), a, b) : 0;
  const pulse =
    (phase: number): Getter =>
    () =>
      0.55 + 0.45 * Math.sin(st.t * 9 + phase);

  return (
    <group>
      {/* Coffret de comptage, entre les deux parcelles */}
      <group position={[0.8, 0, 5.95]}>
        <mesh geometry={BOX} material={m.dalle} scale={[1.0, 1.35, 0.5]} position={[0, 0.675, 0]} castShadow receiveShadow />
        <mesh geometry={BOX} material={m.tole} scale={[0.78, 0.95, 0.03]} position={[0, 0.72, 0.26]} />
      </group>
      <StandbyLed />

      {/* 1. Courant fort */}
      {layers.includes(1) ? (
        <>
          <FlowTube points={FORT_MAIN} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0, 0.3)} radius={0.055} gain={GAIN} />
          <FlowTube points={VILLA_FEED} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.05, 0.36)} radius={0.055} gain={GAIN} />
          <FlowTube points={FORT_RISER} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.28, 0.55)} radius={0.055} gain={GAIN} />
          {FORT_BRANCHES.map((pts, i) => (
            <FlowTube key={i} points={pts} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.45 + i * 0.1, 0.7 + i * 0.1)} gain={GAIN} />
          ))}
          <FlowTube points={VILLA_GF} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.36, 0.66)} gain={GAIN} />
          <FlowTube points={VILLA_UP} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.46, 0.82)} gain={GAIN} />
          <FlowTube points={GARDEN} getIntensity={calm} color={NET.fort} time={time} getReveal={on(1, 0.3, 0.5)} gain={GAIN} />
        </>
      ) : null}
      {OFFICE_LAMPS.map((lamps, i) =>
        lamps.map((pos, k) => {
          const a = 0.45 + i * 0.1 + 0.25 * ((k + 0.6) / 6);
          return <CeilingLight key={`${i}-${k}`} position={pos} getOn={on(1, a, a + 0.04)} />;
        }),
      )}
      {VILLA_LAMPS_GF.map((pos, k) => {
        const a = 0.42 + 0.24 * (k / 6);
        return <CeilingLight key={k} position={pos} getOn={on(1, a, a + 0.04)} />;
      })}
      {VILLA_LAMPS_UP.map((pos, k) => {
        const a = 0.62 + 0.18 * (k / 4);
        return <CeilingLight key={k} position={pos} getOn={on(1, a, a + 0.04)} />;
      })}
      {GARDEN_LAMPS.map((pos, k) => (
        <Bollard key={k} position={pos} getOn={on(1, 0.36 + k * 0.05, 0.4 + k * 0.05)} />
      ))}
      <Cabinet position={[3.35, 0.98, -3.48]} size={[0.9, 1.6, 0.4]} color={NET.fort} getOn={on(1, 0.24, 0.32)} leds={4} />
      <Cabinet position={[-3.6, 1.1, -2.67]} size={[0.6, 0.8, 0.16]} color={NET.fort} getOn={on(1, 0.32, 0.4)} material="plastique" />

      {/* 2. Courant faible */}
      <Cabinet position={[4.75, 1.08, -3.25]} size={[0.62, 1.8, 0.8]} color={NET.faible} getOn={on(2, 0, 0.12)} material="noir" leds={5} />
      {layers.includes(2) ? (
        <>
          <FlowTube points={DATA_RISER} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0, 0.35)} gain={GAIN} />
          {DATA_BRANCHES.map((pts, i) => (
            <FlowTube key={i} points={pts} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.3 + i * 0.1, 0.52 + i * 0.1)} gain={GAIN} />
          ))}
          <FlowTube points={ROOF_CAM_A} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.6, 0.84)} gain={GAIN} />
          <FlowTube points={ROOF_CAM_B} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.66, 0.92)} gain={GAIN} />
          <FlowTube points={ACCESS} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.15, 0.45)} gain={GAIN} />
          <FlowTube points={VILLA_NET_A} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.2, 0.5)} gain={GAIN} />
          <FlowTube points={VILLA_NET_B} getIntensity={calm} color={NET.faible} time={time} getReveal={on(2, 0.25, 0.6)} gain={GAIN} />
        </>
      ) : null}
      {LEVELS.map((l, i) => (
        <group key={l} position={[6.3, l + 2.86, -0.9]}>
          <mesh geometry={CYL} material={m.plastique} scale={[0.11, 0.035, 0.11]} />
          <Led position={[0, -0.025, 0]} color={NET.faible} getOn={on(2, 0.5 + i * 0.1, 0.56 + i * 0.1)} size={0.025} />
        </group>
      ))}
      <Cctv position={[2.75, 11.5, 1.9]} rotY={-Math.PI / 4} getOn={on(2, 0.84, 0.92)} />
      <Cctv position={[9.25, 11.5, 1.9]} rotY={Math.PI / 4} getOn={on(2, 0.92, 1)} />
      <group position={[5.05, 1.3, 2.05]}>
        <mesh geometry={BOX} material={m.noir} scale={[0.12, 0.18, 0.03]} />
        <Led position={[0, 0.06, 0.02]} color={NET.faible} getOn={on(2, 0.45, 0.5)} size={0.022} />
      </group>
      <Cabinet position={[-4.4, 1.0, -2.68]} size={[0.42, 0.3, 0.12]} color={NET.faible} getOn={on(2, 0.05, 0.15)} material="plastique" leds={2} />
      <Cctv position={[-3.1, 2.75, 3.12]} rotY={Math.PI / 4} getOn={on(2, 0.5, 0.58)} />
      <Cctv position={[-10.9, 2.75, 3.12]} rotY={-Math.PI / 4} getOn={on(2, 0.6, 0.68)} />

      {/* 3. Audiovisuel */}
      {layers.includes(3) ? (
        <>
          <FlowTube points={AV_MAIN} getIntensity={calm} color={NET.av} time={time} getReveal={on(3, 0, 0.5)} gain={GAIN} />
          <FlowTube points={AV_SPK_A} getIntensity={calm} color={NET.av} time={time} getReveal={on(3, 0.45, 0.66)} gain={GAIN} />
          <FlowTube points={AV_SPK_B} getIntensity={calm} color={NET.av} time={time} getReveal={on(3, 0.48, 0.72)} gain={GAIN} />
          <FlowTube points={AV_VILLA} getIntensity={calm} color={NET.av} time={time} getReveal={on(3, 0.2, 0.55)} gain={GAIN} />
        </>
      ) : null}
      <Screen position={[7.2, 7.75, -3.67]} size={[2.4, 1.35]} getOn={on(3, 0.5, 0.65)} />
      <Speaker position={[5.6, 8.45, -3.58]} getOn={on(3, 0.66, 0.74)} pulse={pulse(0)} />
      <Speaker position={[8.8, 8.45, -3.58]} getOn={on(3, 0.7, 0.78)} pulse={pulse(1.7)} />
      <Screen position={[-7, 1.5, -2.71]} size={[1.8, 1.0]} getOn={on(3, 0.55, 0.7)} />
      <Speaker position={[-8.3, 0.4, -2.55]} getOn={on(3, 0.68, 0.76)} pulse={pulse(0.6)} />
      <Speaker position={[-5.7, 0.4, -2.55]} getOn={on(3, 0.7, 0.78)} pulse={pulse(2.4)} />

      {/* 4. Solaire et domotique */}
      <SolarArray />
      {layers.includes(4) ? (
        <>
          <FlowTube points={PV_DOWN} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.1, 0.5)} radius={0.05} gain={GAIN} />
          <FlowTube points={PV_BATT} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.5, 0.65)} gain={GAIN} />
          <FlowTube points={PV_TAB} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.5, 0.7)} gain={GAIN} />
          <FlowTube points={DOMO_A} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.55, 0.85)} radius={0.03} gain={GAIN} />
          <FlowTube points={DOMO_B} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.6, 0.88)} radius={0.03} gain={GAIN} />
          <FlowTube points={DOMO_C} getIntensity={calm} color={NET.solaire} time={time} getReveal={on(4, 0.62, 0.95)} radius={0.03} gain={GAIN} />
        </>
      ) : null}
      <Cabinet position={[-3.34, 1.72, -1.3]} size={[0.45, 0.6, 0.16]} facing="-x" color={NET.solaire} getOn={on(4, 0.45, 0.52)} material="plastique" leds={2} />
      <Cabinet position={[-3.38, 0.55, -0.35]} size={[0.55, 0.9, 0.22]} facing="-x" color={NET.solaire} getOn={on(4, 0.62, 0.7)} material="plastique" leds={4} />
      <group position={[-7.2, 2.95, 0.2]}>
        <mesh geometry={CYL} material={m.plastique} scale={[0.12, 0.04, 0.12]} />
        <Led position={[0, -0.03, 0]} color={NET.solaire} getOn={on(4, 0.5, 0.56)} size={0.03} />
      </group>
      {(
        [
          [-9.4, 2.62, 2.62],
          [-6.0, 2.62, 2.62],
          [-8.6, 5.6, 2.62],
        ] as V3[]
      ).map((p, i) => (
        <group key={i} position={p}>
          <mesh geometry={BOX} material={m.plastique} scale={[1.2, 0.16, 0.16]} />
          <Led position={[0.5, 0, 0.09]} color={NET.solaire} getOn={on(4, 0.85 + i * 0.05, 0.9 + i * 0.05)} size={0.025} />
        </group>
      ))}
    </group>
  );
}

/** Voyant du coffret de comptage : clignote tant que rien n'est sous tension */
function StandbyLed() {
  const { st, layers } = useScene();
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const lime = useMemo(() => new THREE.Color("#B5D334"), []);
  const getOn = () => {
    const live = layers.includes(1) ? layerOn(1, st.p) : 1;
    return live > 0.05 ? 1 : 0.25 + 0.75 * Math.max(0, Math.sin(st.t * 3));
  };
  useFrame(() => {
    if (mat.current) mat.current.color.copy(lime).multiplyScalar(0.3 + getOn() * 5);
  });
  return (
    <group position={[0.55, 1.12, 6.23]}>
      <mesh geometry={BOX} scale={0.045}>
        <meshBasicMaterial ref={mat} color={lime} />
      </mesh>
      <Halo color="#B5D334" scale={0.7} getOpacity={() => getOn() * 0.55} />
    </group>
  );
}
