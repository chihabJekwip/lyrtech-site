"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BOX, FlowTube, type TimeUniform, type V3 } from "../kit";
import { DragRotate, ObjectCanvas, setPointer, type StageProps } from "./common";

const AMBER = "#F5B83D";
const W = 1.6;
const H = 2.3;
const D = 0.55;
const T = 0.04;
const ROWS = [0.66, 0.22, -0.22, -0.66];
const COUNTS = [11, 11, 9, 7];
const MOD = 0.105;
const BZ = -D / 2 + 0.16; // centre des disjoncteurs en profondeur
const FRONT = BZ + 0.08;

const OFF = new THREE.Color("#3a403e");
const ON = new THREE.Color("#b5d334");

interface Breaker {
  x: number;
  y: number;
  row: number;
}

const BREAKERS: Breaker[] = ROWS.flatMap((y, row) =>
  Array.from({ length: COUNTS[row] }, (_, k) => ({ x: (k - (COUNTS[row] - 1) / 2) * MOD, y, row })),
);

/** Câbles de départ : du bout de chaque rangée, par la goulotte de droite, vers le haut */
const ROW_CABLES: V3[][] = ROWS.map((y, row) => {
  const xEnd = ((COUNTS[row] - 1) / 2) * MOD + 0.07;
  const x = 0.6 + row * 0.04;
  return [
    [xEnd, y + 0.08, BZ],
    [x, y + 0.08, BZ],
    [x, 1.1, BZ],
    [x, 1.32, BZ],
  ];
});
const FEED: V3[] = [
  [-0.66, -1.3, BZ],
  [-0.66, ROWS[0] - 0.08, BZ],
  [-((COUNTS[0] - 1) / 2) * MOD - 0.07, ROWS[0] - 0.08, BZ],
];

function Cabinet({ still, time }: { still: boolean; time: TimeUniform }) {
  const invalidate = useThree((s) => s.invalidate);
  const state = useRef({
    t: 0,
    door: still ? 1 : 0,
    on: BREAKERS.map((): number => (still ? 1 : 0)),
    target: BREAKERS.map((): number => (still ? 1 : 0)),
    manual: BREAKERS.map(() => false),
  });
  const door = useRef<THREE.Group>(null);
  const levers = useRef<(THREE.Mesh | null)[]>([]);
  const leds = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  const rowFraction = useMemo(
    () =>
      ROWS.map((_, row) => () => {
        const s = state.current;
        let sum = 0;
        let n = 0;
        BREAKERS.forEach((b, i) => {
          if (b.row === row) {
            sum += s.on[i];
            n++;
          }
        });
        return sum / n;
      }),
    [],
  );

  useFrame((_, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 0.1);
    s.t += dt;
    s.door = still ? 1 : THREE.MathUtils.damp(s.door, s.t > 0.5 ? 1 : 0, 2.6, dt);
    if (door.current) door.current.rotation.y = -1.95 * s.door;
    BREAKERS.forEach((b, i) => {
      if (!s.manual[i] && !still) s.target[i] = s.t > 1.5 + i * 0.05 ? 1 : 0;
      s.on[i] = still ? s.target[i] : THREE.MathUtils.damp(s.on[i], s.target[i], 16, dt);
      const lever = levers.current[i];
      if (lever) lever.position.y = b.y - 0.04 + 0.08 * s.on[i];
      const led = leds.current[i];
      if (led) led.color.copy(OFF).lerp(ON, s.on[i]);
    });
  });

  const toggle = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    const s = state.current;
    s.manual[i] = true;
    s.target[i] = s.target[i] > 0.5 ? 0 : 1;
    invalidate();
  };

  const metal = "#d6d9d5";
  return (
    <group>
      {/* Caisson ouvert en façade */}
      <mesh geometry={BOX} position={[0, 0, -D / 2 + T / 2]} scale={[W, H, T]}>
        <meshStandardMaterial color={metal} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh geometry={BOX} position={[-W / 2 + T / 2, 0, 0]} scale={[T, H, D]}>
        <meshStandardMaterial color={metal} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh geometry={BOX} position={[W / 2 - T / 2, 0, 0]} scale={[T, H, D]}>
        <meshStandardMaterial color={metal} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh geometry={BOX} position={[0, H / 2 - T / 2, 0]} scale={[W, T, D]}>
        <meshStandardMaterial color={metal} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh geometry={BOX} position={[0, -H / 2 + T / 2, 0]} scale={[W, T, D]}>
        <meshStandardMaterial color={metal} roughness={0.42} metalness={0.3} />
      </mesh>
      {/* Plaque de fond */}
      <mesh geometry={BOX} position={[0, 0, -D / 2 + T + 0.01]} scale={[W - 0.12, H - 0.12, 0.02]}>
        <meshStandardMaterial color="#c4c8c5" roughness={0.5} metalness={0.55} />
      </mesh>
      {/* Rails DIN et goulottes */}
      {ROWS.map((y) => (
        <group key={y}>
          <mesh geometry={BOX} position={[0, y, BZ - 0.08]} scale={[1.3, 0.035, 0.02]}>
            <meshStandardMaterial color="#d7dad8" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh geometry={BOX} position={[0, y + 0.22, BZ - 0.04]} scale={[1.3, 0.06, 0.07]}>
            <meshStandardMaterial color="#9fa4a1" roughness={0.75} />
          </mesh>
        </group>
      ))}
      <mesh geometry={BOX} position={[0.66, 0.1, BZ - 0.04]} scale={[0.12, 1.9, 0.07]}>
        <meshStandardMaterial color="#9fa4a1" roughness={0.75} />
      </mesh>

      {/* Disjoncteurs : cliquables */}
      {BREAKERS.map((b, i) => (
        <group
          key={i}
          onClick={toggle(i)}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointer(true);
          }}
          onPointerOut={() => setPointer(false)}
        >
          <mesh geometry={BOX} position={[b.x, b.y, BZ]} scale={[MOD - 0.008, 0.3, 0.16]}>
            <meshPhysicalMaterial color="#f6f5f1" roughness={0.4} clearcoat={0.25} />
          </mesh>
          <mesh
            ref={(m) => {
              levers.current[i] = m;
            }}
            geometry={BOX}
            position={[b.x, b.y - 0.04, FRONT + 0.015]}
            scale={[0.04, 0.07, 0.04]}
          >
            <meshStandardMaterial color="#2a2d2c" roughness={0.45} />
          </mesh>
          <mesh geometry={BOX} position={[b.x, b.y + 0.105, FRONT + 0.003]} scale={[0.05, 0.022, 0.006]}>
            <meshBasicMaterial
              ref={(m) => {
                leds.current[i] = m;
              }}
              color={OFF}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Câbles */}
      <FlowTube points={FEED} color={AMBER} time={time} getReveal={() => Math.min(1, state.current.door * 1.2)} radius={0.03} corner={0.08} />
      {ROW_CABLES.map((pts, row) => (
        <FlowTube key={row} points={pts} color={AMBER} time={time} getReveal={rowFraction[row]} radius={0.022} corner={0.06} />
      ))}


      {/* Porte, articulée sur le bord gauche */}
      <group ref={door} position={[-W / 2, 0, D / 2]}>
        <mesh geometry={BOX} position={[W / 2, 0, 0.015]} scale={[W, H, 0.03]}>
          <meshStandardMaterial color="#d6d9d5" roughness={0.42} metalness={0.3} />
        </mesh>
        <mesh geometry={BOX} position={[W - 0.12, 0, 0.05]} scale={[0.04, 0.32, 0.05]}>
          <meshStandardMaterial color="#3a3e3d" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh geometry={BOX} position={[W / 2, 0.82, 0.034]} scale={[0.5, 0.16, 0.005]}>
          <meshStandardMaterial color="#f5b83d" roughness={0.6} />
        </mesh>
      </group>

      {/* Socle */}
      <mesh geometry={BOX} position={[0, -H / 2 - 0.06, 0]} scale={[W + 0.04, 0.12, D + 0.04]}>
        <meshStandardMaterial color="#3b3e3d" roughness={0.7} />
      </mesh>
    </group>
  );
}

function Scene({ still }: { still: boolean }) {
  const time = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  useFrame((_, delta) => {
    if (!still) time.value += Math.min(delta, 0.1);
  });
  return (
    <DragRotate still={still} initial={-0.35}>
      <Cabinet still={still} time={time} />
    </DragRotate>
  );
}

export default function ArmoireScene(props: StageProps) {
  return (
    <ObjectCanvas {...props} position={[1.3, 0.55, 5.6]} target={[0, -0.05, 0]} fov={34} floorY={-1.27}>
      <Scene still={props.still} />
    </ObjectCanvas>
  );
}
