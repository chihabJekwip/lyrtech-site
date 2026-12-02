"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { BOX, FlowTube, type TimeUniform, type V3 } from "../kit";
import { DragRotate, ObjectCanvas, setPointer, type StageProps } from "./common";

const BLUE = "#4CC3FF";
const LIME = "#B5D334";
const U = 0.074;
const FACE = 0.8;
const FRONT = 0.44;
const TOP = 0.66;

type Kind = "patch" | "manager" | "switch" | "router" | "nvr" | "ups" | "blank";
interface Unit {
  name: string;
  kind: Kind;
  u: number;
  depth: number;
}

const UNITS: Unit[] = [
  { name: "Panneau de brassage : chaque prise du bâtiment arrive ici", kind: "patch", u: 1, depth: 0.1 },
  { name: "Passe-câbles", kind: "manager", u: 1, depth: 0.08 },
  { name: "Switch réseau : il distribue le réseau à tous les postes", kind: "switch", u: 1, depth: 0.32 },
  { name: "Panneau de brassage : chaque prise du bâtiment arrive ici", kind: "patch", u: 1, depth: 0.1 },
  { name: "Passe-câbles", kind: "manager", u: 1, depth: 0.08 },
  { name: "Switch réseau : il distribue le réseau à tous les postes", kind: "switch", u: 1, depth: 0.32 },
  { name: "", kind: "blank", u: 1, depth: 0.012 },
  { name: "Routeur et pare-feu : la sortie vers Internet, protégée", kind: "router", u: 1, depth: 0.28 },
  { name: "", kind: "blank", u: 1, depth: 0.012 },
  { name: "Enregistreur vidéo : les images des caméras", kind: "nvr", u: 2, depth: 0.38 },
  { name: "", kind: "blank", u: 2, depth: 0.012 },
  { name: "Onduleur : l'alimentation de secours de la baie", kind: "ups", u: 3, depth: 0.46 },
];

const LAYOUT = (() => {
  let y = TOP;
  return UNITS.map((unit) => {
    const h = unit.u * U;
    const center = y - h / 2;
    y -= h;
    return { ...unit, y: center, h };
  });
})();

const portX = (i: number, count: number) => -0.33 + i * 0.026 + (i >= count / 2 ? 0.04 : 0);

function Ports({ y, z, count = 24 }: { y: number; z: number; count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      m.makeScale(0.02, 0.019, 0.01).setPosition(portX(i, count), y, z);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  }, [y, z, count]);
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, count]}>
      <meshStandardMaterial color="#0b1411" roughness={0.7} />
    </instancedMesh>
  );
}

const LED_OFF = new THREE.Color("#1d2a25");
const LED_A = new THREE.Color(BLUE);
const LED_B = new THREE.Color(LIME);

function SwitchLeds({ y, z, getBoot, still }: { y: number; z: number; getBoot: () => number; still: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 24;
  const clock = useRef({ t: 0, next: 0, seed: 1 });
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      m.makeScale(0.012, 0.007, 0.004).setPosition(portX(i, count), y, z);
      im.setMatrixAt(i, m);
      im.setColorAt(i, LED_OFF);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [y, z]);
  useFrame((_, delta) => {
    const im = ref.current;
    if (!im) return;
    const c = clock.current;
    c.t += Math.min(delta, 0.1);
    if (c.t < c.next) return;
    c.next = c.t + 0.13;
    const boot = getBoot();
    for (let i = 0; i < count; i++) {
      // pseudo-aléatoire déterministe : clignotement d'activité
      c.seed = (c.seed * 16807) % 2147483647;
      const r = c.seed / 2147483647;
      const lit = boot > i / count && (still || r > 0.22);
      im.setColorAt(i, lit ? (i % 5 === 0 ? LED_B : LED_A) : LED_OFF);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, count]}>
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

function Details({ kind, h, getBoot, still }: { kind: Kind; h: number; getBoot: () => number; still: boolean }) {
  const z = FRONT + 0.014;
  switch (kind) {
    case "patch":
      return <Ports y={-0.005} z={z} />;
    case "switch":
      return (
        <>
          <Ports y={-0.012} z={z} />
          <SwitchLeds y={0.02} z={z} getBoot={getBoot} still={still} />
        </>
      );
    case "manager":
      return (
        <>
          <mesh geometry={BOX} position={[0, 0, z]} scale={[0.68, 0.016, 0.01]}>
            <meshStandardMaterial color="#0b1411" />
          </mesh>
          {[-0.3, -0.15, 0, 0.15, 0.3].map((x) => (
            <mesh key={x} geometry={BOX} position={[x, 0, z + 0.012]} scale={[0.03, 0.05, 0.03]}>
              <meshStandardMaterial color="#56665f" />
            </mesh>
          ))}
        </>
      );
    case "router":
      return (
        <>
          <Ports y={0} z={z} count={6} />
          <Indicator position={[0.28, 0, z]} getOn={getBoot} color={LIME} />
          <Indicator position={[0.31, 0, z]} getOn={getBoot} color={BLUE} />
        </>
      );
    case "nvr":
      return (
        <>
          {[-0.27, -0.13, 0.01, 0.15].map((x) => (
            <mesh key={x} geometry={BOX} position={[x, -0.01, z]} scale={[0.12, h * 0.6, 0.012]}>
              <meshStandardMaterial color="#1a2621" />
            </mesh>
          ))}
          <Indicator position={[0.29, 0.02, z]} getOn={getBoot} color={BLUE} size={[0.08, 0.012, 0.004]} />
        </>
      );
    case "ups":
      return (
        <>
          <Indicator position={[-0.22, 0.03, z]} getOn={getBoot} color={LIME} size={[0.12, 0.06, 0.004]} />
          {[-0.04, 0.02, 0.08, 0.14, 0.2, 0.26].map((x) => (
            <mesh key={x} geometry={BOX} position={[x, 0, z]} scale={[0.025, h * 0.6, 0.006]}>
              <meshStandardMaterial color="#1a2621" />
            </mesh>
          ))}
        </>
      );
    default:
      return null;
  }
}

function Indicator({ position, getOn, color, size = [0.012, 0.012, 0.004] }: { position: V3; getOn: () => number; color: string; size?: V3 }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const lit = useMemo(() => new THREE.Color(color), [color]);
  useFrame(() => {
    if (mat.current) mat.current.color.copy(LED_OFF).lerp(lit, getOn());
  });
  return (
    <mesh geometry={BOX} position={position} scale={size}>
      <meshBasicMaterial ref={mat} color={LED_OFF} toneMapped={false} />
    </mesh>
  );
}

interface RigState {
  t: number;
  explode: number;
  hovered: number | null;
}

function RackUnit({
  index,
  rig,
  exploded,
  onHover,
  still,
}: {
  index: number;
  rig: RefObject<RigState>;
  exploded: boolean;
  onHover: (i: number | null) => void;
  still: boolean;
}) {
  const unit = LAYOUT[index];
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<THREE.Group>(null);
  const plate = useRef<THREE.MeshStandardMaterial>(null);
  const getBoot = () => (still ? 1 : THREE.MathUtils.clamp((rig.current.t - 0.4 - index * 0.12) / 0.3, 0, 1));
  const interactive = unit.kind !== "blank";

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.1);
    const hovered = rig.current.hovered === index;
    const target = (exploded ? 0.16 + (index % 3) * 0.13 : 0) + (hovered ? 0.14 : 0);
    g.position.z = still ? target : THREE.MathUtils.damp(g.position.z, target, 7, dt);
    if (plate.current) plate.current.emissiveIntensity = hovered ? 0.35 : 0;
  });

  const color = unit.kind === "ups" ? "#3c4f48" : unit.kind === "blank" ? "#2a3934" : "#45594f";
  return (
    <group
      ref={group}
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              rig.current.hovered = index;
              onHover(index);
              setPointer(true);
              invalidate();
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? () => {
              if (rig.current.hovered === index) rig.current.hovered = null;
              onHover(null);
              setPointer(false);
              invalidate();
            }
          : undefined
      }
    >
      <group position={[0, unit.y, 0]}>
        <mesh geometry={BOX} position={[0, 0, FRONT - unit.depth / 2]} scale={[FACE - 0.04, unit.h - 0.006, unit.depth]}>
          <meshStandardMaterial color="#33443d" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh geometry={BOX} position={[0, 0, FRONT + 0.004]} scale={[FACE, unit.h - 0.004, 0.012]}>
          <meshStandardMaterial ref={plate} color={color} emissive={BLUE} emissiveIntensity={0} roughness={0.55} metalness={0.25} />
        </mesh>
        <Details kind={unit.kind} h={unit.h} getBoot={getBoot} still={still} />
      </group>
    </group>
  );
}

// Cordons de brassage entre panneau et switch
const CORDS: V3[][] = [0, 3].flatMap((patchIndex) => {
  const yP = LAYOUT[patchIndex].y - 0.005;
  const yS = LAYOUT[patchIndex + 2].y - 0.012;
  return [1, 4, 7, 14, 17, 21].map((port, k) => {
    const x1 = portX(port, 24);
    const x2 = portX(port + (k % 2 ? 1 : 0), 24);
    const out = 0.05 + (k % 3) * 0.015;
    return [
      [x1, yP, FRONT + 0.016],
      [x1, yP, FRONT + out],
      [x2, yS, FRONT + out],
      [x2, yS, FRONT + 0.016],
    ] as V3[];
  });
});
const UPLINKS: V3[][] = [-0.25, -0.1, 0.05].map((x) => [
  [x, TOP - 0.02, 0.1],
  [x, 1.0, 0.1],
  [x, 2.6, 0.1],
]);

function Rack({ exploded, onHover, still }: { exploded: boolean; onHover: (i: number | null) => void; still: boolean }) {
  const rig = useRef<RigState>({ t: 0, explode: 0, hovered: null });
  const time = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const cordReveal = useRef(still ? 1 : 0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    rig.current.t += dt;
    if (!still) time.value += dt;
    const target = exploded ? 0 : THREE.MathUtils.clamp((rig.current.t - 1.2) / 0.8, 0, 1);
    cordReveal.current = still ? (exploded ? 0 : 1) : THREE.MathUtils.damp(cordReveal.current, target, exploded ? 14 : 4, dt);
  });

  const post = (x: number, z: number) => (
    <mesh key={`${x}${z}`} geometry={BOX} position={[x, 0, z]} scale={[0.05, 1.9, 0.05]}>
      <meshStandardMaterial color="#1a2b25" roughness={0.6} metalness={0.4} />
    </mesh>
  );

  return (
    <group position={[0, -0.05, 0]}>
      <pointLight position={[1.2, 1.4, 1.6]} intensity={2.2} distance={6} color="#cfe9ff" />
      {post(-0.44, 0.44)}
      {post(0.44, 0.44)}
      {post(-0.44, -0.44)}
      {post(0.44, -0.44)}
      <mesh geometry={BOX} position={[0, 0.97, 0]} scale={[0.95, 0.05, 0.95]}>
        <meshStandardMaterial color="#1a2b25" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh geometry={BOX} position={[0, -0.97, 0]} scale={[0.95, 0.06, 0.95]}>
        <meshStandardMaterial color="#14231e" roughness={0.7} />
      </mesh>
      <mesh geometry={BOX} position={[0, 0, -0.46]} scale={[0.9, 1.88, 0.02]}>
        <meshStandardMaterial color="#0f1d18" roughness={0.9} />
      </mesh>
      {LAYOUT.map((_, i) => (
        <RackUnit key={i} index={i} rig={rig} exploded={exploded} onHover={onHover} still={still} />
      ))}
      {CORDS.map((pts, i) => (
        <FlowTube key={i} points={pts} color={BLUE} time={time} getReveal={() => cordReveal.current} radius={0.0065} corner={0.025} />
      ))}
      {UPLINKS.map((pts, i) => (
        <FlowTube key={i} points={pts} color={BLUE} time={time} getReveal={() => THREE.MathUtils.clamp((rig.current.t - 0.2) / 1.2, 0, 1)} radius={0.018} corner={0.05} />
      ))}
    </group>
  );
}

export default function RackScene(props: StageProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [exploded, setExploded] = useState(false);
  const caption = hovered !== null ? LAYOUT[hovered].name : null;

  return (
    <>
      <ObjectCanvas {...props} position={[2.1, 0.6, 3.9]} target={[0, -0.05, 0]} fov={34}>
        <DragRotate still={props.still} initial={-0.45}>
          <Rack exploded={exploded} onHover={setHovered} still={props.still} />
        </DragRotate>
      </ObjectCanvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4">
        <p aria-live="polite" className={`max-w-[22rem] rounded-md bg-night/85 px-3 py-2 text-sm text-white ${caption ? "" : "invisible"}`}>
          {caption ?? ""}
        </p>
        <button
          type="button"
          aria-pressed={exploded}
          onClick={() => setExploded((v) => !v)}
          className="pointer-events-auto rounded-md bg-night/85 px-3 py-2 text-sm font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-night"
        >
          {exploded ? "Remettre en place" : "Vue éclatée"}
        </button>
      </div>
    </>
  );
}
