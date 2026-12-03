"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BOX, Halo, SPHERE, type V3 } from "../kit";
import { DragRotate, ObjectCanvas, type StageProps } from "./common";

const VIOLET = "#A98BFF";
const LIME = "#B5D334";

type Mode = "presentation" | "visio" | "projection";

const MODES: { id: Mode; label: string; text: string }[] = [
  { id: "presentation", label: "Présentation", text: "Partage d'écran sans fil et son diffusé dans toute la salle." },
  { id: "visio", label: "Visio", text: "Caméra, micros de plafond et écran réunis pour la visioconférence." },
  { id: "projection", label: "Projection", text: "Lumière tamisée, image plein écran et son enveloppant." },
];

/* ---------------------------- Images de l'écran ---------------------------- */

function canvas2d(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 288;
  const g = c.getContext("2d")!;
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeScreens(): Record<Mode, THREE.Texture> {
  const presentation = canvas2d((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#241a52");
    grad.addColorStop(1, "#4a3699");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.fillRect(40, 44, 250, 22);
    g.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 4; i++) g.fillRect(40, 100 + i * 32, 200 - i * 26, 12);
    [70, 110, 52, 140, 96].forEach((v, i) => {
      g.fillStyle = i === 3 ? LIME : "rgba(169,139,255,0.95)";
      g.fillRect(310 + i * 34, 240 - v, 22, v);
    });
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.fillRect(300, 241, 176, 2);
  });
  const visio = canvas2d((g, w, h) => {
    g.fillStyle = "#0c1714";
    g.fillRect(0, 0, w, h);
    const tiles = [
      ["#1f5a48", "#2f7a61"],
      ["#3a2f73", "#5a49a8"],
      ["#5a3b1c", "#8a5c2a"],
      ["#1c4660", "#2c6a8e"],
    ];
    tiles.forEach(([a, b], i) => {
      const x = 8 + (i % 2) * 252;
      const y = 8 + Math.floor(i / 2) * 140;
      const grad = g.createLinearGradient(x, y, x, y + 132);
      grad.addColorStop(0, b);
      grad.addColorStop(1, a);
      g.fillStyle = grad;
      g.fillRect(x, y, 244, 132);
      g.fillStyle = "rgba(232,240,235,0.85)";
      g.beginPath();
      g.arc(x + 122, y + 56, 24, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x + 122, y + 128, 52, 38, 0, Math.PI, 0);
      g.fill();
      if (i === 1) {
        g.strokeStyle = LIME;
        g.lineWidth = 5;
        g.strokeRect(x + 2.5, y + 2.5, 239, 127);
      }
    });
  });
  const projection = canvas2d((g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1b1442");
    sky.addColorStop(0.55, "#6b4aa8");
    sky.addColorStop(1, "#f5b83d");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,224,150,0.95)";
    g.beginPath();
    g.arc(330, 190, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#16122e";
    g.beginPath();
    g.moveTo(0, 240);
    g.lineTo(120, 170);
    g.lineTo(210, 220);
    g.lineTo(300, 160);
    g.lineTo(420, 230);
    g.lineTo(512, 190);
    g.lineTo(512, 288);
    g.lineTo(0, 288);
    g.fill();
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, 30);
    g.fillRect(0, h - 30, w, 30);
  });
  return { presentation, visio, projection };
}

/* ---------------------------------- Salle ---------------------------------- */

const SCREEN_POS: V3 = [0, 1.45, -1.94];
const CHAIRS: { p: V3; r: number }[] = [-0.65, 0.2, 1.05].flatMap((x) => [
  { p: [x, 0, 0.62] as V3, r: Math.PI },
  { p: [x, 0, -0.98] as V3, r: 0 },
]);

function Chair({ p, r }: { p: V3; r: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh geometry={BOX} position={[0, 0.46, 0]} scale={[0.42, 0.06, 0.42]}>
        <meshStandardMaterial color="#45494a" roughness={0.9} />
      </mesh>
      <mesh geometry={BOX} position={[0, 0.72, -0.19]} scale={[0.42, 0.46, 0.05]}>
        <meshStandardMaterial color="#45494a" roughness={0.9} />
      </mesh>
      <mesh geometry={BOX} position={[0, 0.22, 0]} scale={[0.05, 0.44, 0.05]}>
        <meshStandardMaterial color="#2b2e2d" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

interface RoomState {
  t: number;
  shown: Mode;
  bright: number;
  room: number;
}

function Room({ mode, still }: { mode: Mode; still: boolean }) {
  const screens = useMemo(() => makeScreens(), []);
  useEffect(
    () => () => {
      Object.values(screens).forEach((t) => t.dispose());
    },
    [screens],
  );
  const st = useRef<RoomState>({ t: 0, shown: mode, bright: still ? 1 : 0, room: 1 });
  const screenMat = useRef<THREE.MeshBasicMaterial>(null);
  const ceiling = useRef<THREE.MeshBasicMaterial>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const spk = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const micLeds = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const camLed = useRef<THREE.MeshBasicMaterial>(null);
  const screenGlow = useRef(0);

  const OFF = useMemo(() => new THREE.Color("#3a403e"), []);
  const LIME_C = useMemo(() => new THREE.Color(LIME), []);
  const RED_C = useMemo(() => new THREE.Color("#ff5a4f"), []);

  useFrame((_, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    s.t += dt;
    const booted = still || s.t > 0.5;
    // Changement de source : l'image passe au noir puis revient
    if (still) {
      s.shown = mode;
      s.bright = 1;
    } else if (s.shown !== mode) {
      s.bright = THREE.MathUtils.damp(s.bright, 0, 14, dt);
      if (s.bright < 0.04) s.shown = mode;
    } else {
      s.bright = THREE.MathUtils.damp(s.bright, booted ? 1 : 0, 5, dt);
    }
    const roomTarget = mode === "projection" ? 0.22 : 1;
    s.room = still ? roomTarget : THREE.MathUtils.damp(s.room, roomTarget, 3, dt);
    screenGlow.current = s.bright;

    if (screenMat.current) {
      if (screenMat.current.map !== screens[s.shown]) {
        screenMat.current.map = screens[s.shown];
        screenMat.current.needsUpdate = true;
      }
      screenMat.current.color.setScalar(0.004 + s.bright * 0.996);
    }
    if (ceiling.current) ceiling.current.color.setScalar(0.15 + 0.85 * s.room);
    if (ambient.current) ambient.current.intensity = 0.25 + 0.65 * s.room;
    if (key.current) key.current.intensity = 0.3 + 1.2 * s.room;

    const audio = mode === "visio" ? 0.35 : 1;
    spk.current.forEach((m, i) => {
      if (m) m.emissiveIntensity = s.bright * audio * (0.35 + 0.65 * Math.abs(Math.sin(s.t * (7 + i) + i)));
    });
    micLeds.current.forEach((m) => {
      if (m) m.color.copy(OFF).lerp(LIME_C, mode === "visio" ? s.bright : 0);
    });
    if (camLed.current) camLed.current.color.copy(OFF).lerp(RED_C, mode === "visio" ? s.bright : 0);
  });

  const wall = "#e7e5e0";
  return (
    <group>
      <ambientLight ref={ambient} intensity={0.9} color="#ffffff" />
      <directionalLight ref={key} position={[3, 5, 4]} intensity={1.5} />
      <pointLight position={[0, 1.4, -1.2]} color={VIOLET} intensity={1.2} distance={4} decay={1.5} />

      {/* Sol et murs (salle en coupe) */}
      <mesh geometry={BOX} position={[0, -0.04, 0]} scale={[5, 0.08, 4]}>
        <meshStandardMaterial color="#a9a8a2" roughness={0.95} />
      </mesh>
      <mesh geometry={BOX} position={[0, 1.3, -2.04]} scale={[5, 2.68, 0.08]}>
        <meshStandardMaterial color={wall} roughness={0.85} />
      </mesh>
      <mesh geometry={BOX} position={[-2.54, 1.3, 0]} scale={[0.08, 2.68, 4]}>
        <meshStandardMaterial color="#dedbd5" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.2, 2.62, -0.2]}>
        <planeGeometry args={[2.2, 1.0]} />
        <meshBasicMaterial ref={ceiling} color="#fff6e8" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Écran, caméra, enceintes */}
      <mesh geometry={BOX} position={[SCREEN_POS[0], SCREEN_POS[1], SCREEN_POS[2] - 0.03]} scale={[2.7, 1.56, 0.05]}>
        <meshStandardMaterial color="#111313" roughness={0.35} />
      </mesh>
      <mesh position={SCREEN_POS}>
        <planeGeometry args={[2.6, 1.46]} />
        <meshBasicMaterial ref={screenMat} map={screens.presentation} toneMapped={false} />
      </mesh>
      <Halo position={[0, 1.45, -1.85]} color={VIOLET} scale={4.2} getOpacity={() => screenGlow.current * 0.28} />
      <mesh geometry={BOX} position={[0, 0.6, -1.9]} scale={[0.62, 0.07, 0.08]}>
        <meshStandardMaterial color="#2a2d2c" />
      </mesh>
      <mesh geometry={SPHERE} position={[0.24, 0.6, -1.855]} scale={0.012}>
        <meshBasicMaterial ref={camLed} color="#3a403e" toneMapped={false} />
      </mesh>
      {[-1.75, 1.75].map((x, i) => (
        <group key={x} position={[x, 1.05, -1.85]}>
          <mesh geometry={BOX} scale={[0.24, 0.92, 0.2]}>
            <meshStandardMaterial color="#232626" roughness={0.55} />
          </mesh>
          {[0.22, -0.12].map((y) => (
            <mesh key={y} position={[0, y, 0.102]}>
              <circleGeometry args={[0.07, 24]} />
              <meshStandardMaterial
                ref={(m) => {
                  if (y > 0) spk.current[i] = m;
                }}
                color="#3a3e3d"
                emissive={VIOLET}
                emissiveIntensity={0}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Table, chaises, micros suspendus */}
      <mesh geometry={BOX} position={[0.2, 0.75, -0.18]} scale={[2.6, 0.06, 1.1]}>
        <meshStandardMaterial color="#c3a585" roughness={0.45} />
      </mesh>
      <mesh geometry={BOX} position={[0.2, 0.37, -0.18]} scale={[0.6, 0.72, 0.4]}>
        <meshStandardMaterial color="#2f3231" roughness={0.6} metalness={0.3} />
      </mesh>
      {CHAIRS.map((c, i) => (
        <Chair key={i} p={c.p} r={c.r} />
      ))}
      {[-0.35, 0.75].map((x, i) => (
        <group key={x} position={[x, 2.15, -0.18]}>
          <mesh geometry={BOX} position={[0, 0.24, 0]} scale={[0.008, 0.48, 0.008]}>
            <meshStandardMaterial color="#6b706e" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.04, 28]} />
            <meshStandardMaterial color="#efeee9" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.12, 0.15, 28]} />
            <meshBasicMaterial
              ref={(m) => {
                micLeds.current[i] = m;
              }}
              color="#3a403e"
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function MeetingScene(props: StageProps) {
  const [mode, setMode] = useState<Mode>("presentation");
  const current = MODES.find((m) => m.id === mode)!;
  return (
    <>
      <ObjectCanvas {...props} lights={false} position={[3.7, 2.55, 4.4]} target={[0.1, 1.0, -0.5]} fov={38} floorY={0}>
        <DragRotate still={props.still} limit={0.55} sway={0.12}>
          <Room mode={mode} still={props.still} />
        </DragRotate>
      </ObjectCanvas>
      <div data-scene-ui="" className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-3 p-4">
        <fieldset className="pointer-events-auto flex w-fit flex-wrap gap-1 rounded-[2px] bg-white/95 p-1 ring-1 ring-beton-3">
          <legend className="sr-only">Mode de la salle</legend>
          {MODES.map((m) => (
            <label
              key={m.id}
              className={`cursor-pointer rounded-md px-3 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime ${
                mode === m.id ? "bg-vert text-white" : "text-encre hover:bg-beton"
              }`}
            >
              <input type="radio" name="mode-salle" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
              {m.label}
            </label>
          ))}
        </fieldset>
        <p aria-live="polite" className="max-w-[24rem] rounded-[2px] bg-white/95 px-3 py-2 text-sm text-encre ring-1 ring-beton-3">
          {current.text}
        </p>
      </div>
    </>
  );
}
