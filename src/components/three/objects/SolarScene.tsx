"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { pvTexture } from "../hero/textures";
import { BOX, FlowTube, Halo, Lamp, SPHERE, type TimeUniform, type V3 } from "../kit";
import { DragRotate, ObjectCanvas, type StageProps } from "./common";

const LIME = "#B5D334";
const WARM = "#F5B83D";

const SUNRISE = 6.5;
const SUNSET = 19.5;
const START = 8;
const END = 21;

/** Hauteur du soleil, de 0 (horizon) à 1 (midi) */
const sunHeight = (h: number) => Math.max(0, Math.sin((Math.PI * (h - SUNRISE)) / (SUNSET - SUNRISE)));
const lightsOn = (h: number) => (h >= 19 || h < 6.75 ? 1 : 0);
const shutterClosed = (h: number) => (h >= 20 || h < 6.5 ? 1 : 0);
const charge = (h: number) => (h < START ? 0.35 : h <= 15 ? 0.35 + (0.65 * (h - START)) / 7 : h <= 19 ? 1 : Math.max(0.4, 1 - (h - 19) * 0.12));

function statusText(h: number) {
  if (h < 7) return "Avant le lever du soleil, la batterie alimente la maison.";
  if (h < 11) return "Le soleil se lève : les panneaux produisent et la batterie se recharge.";
  if (h < 16) return "Plein soleil : le toit alimente la maison et charge la batterie.";
  if (h < 19) return "Fin de journée : la production baisse, la batterie est pleine.";
  if (h < 20) return "Le soir tombe : l'éclairage s'allume automatiquement.";
  return "La nuit, les volets se ferment et la batterie prend le relais.";
}

function formatHour(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60 / 15) * 15;
  return mm === 60 ? `${hh + 1} h 00` : `${hh} h ${String(mm).padStart(2, "0")}`;
}

// Tracés
const PV: V3[] = [
  [-1.05, 0.2, -1.1],
  [-1.05, 0.2, -1.45],
  [-1.4, 0.2, -1.45],
  [-1.4, -0.62, -1.45],
];
const TO_BATTERY: V3[] = [
  [-1.4, -1.18, -1.45],
  [-1.4, -1.65, -1.45],
  [-0.55, -1.65, -1.45],
  [-0.55, -1.53, -1.45],
];
const TO_HOUSE: V3[] = [
  [-1.19, -0.9, -1.45],
  [-0.4, -0.9, -1.45],
  [-0.4, -0.22, -1.45],
  [-0.4, -0.22, -0.4],
  [1.2, -0.22, -0.4],
  [1.2, -0.22, 0.6],
];
const DOMO: V3[] = [
  [-2.1, -1.2, 0.2],
  [-2.1, -0.45, 0.2],
  [-2.1, -0.45, -1.45],
  [0.9, -0.45, -1.45],
  [0.9, -0.6, -1.45],
];
const PANELS: V3[] = [-1.55, -0.52, 0.52, 1.55].flatMap((x) => [-0.75, 0.7].map((z) => [x, 0.36, z] as V3));
const LAMPS: V3[] = [
  [0.2, -0.3, -0.4],
  [1.2, -0.3, -0.4],
  [1.2, -0.3, 0.6],
];

interface Live {
  prod: number;
  lights: number;
  shutter: number;
  charge: number;
  battery: number;
}

function House({ hour, still, value }: { hour: RefObject<number>; still: boolean; value: number }) {
  const time = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const invalidate = useThree((s) => s.invalidate);
  // En rendu à la demande, chaque changement d'heure redessine la scène
  useEffect(() => {
    invalidate();
  }, [value, invalidate]);
  const live = useRef<Live>({ prod: 0, lights: 0, shutter: 0, charge: 0.35, battery: 0 });
  const sun = useRef<THREE.Group>(null);
  const sunLight = useRef<THREE.DirectionalLight>(null);
  const shutter = useRef<THREE.Mesh>(null);
  const bars = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const panelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: pvTexture(),
        emissive: new THREE.Color("#9fb8d6"),
        emissiveIntensity: 0,
        roughness: 0.16,
        metalness: 0.4,
      }),
    [],
  );
  useEffect(() => () => panelMat.dispose(), [panelMat]);
  const OFF = useMemo(() => new THREE.Color("#3a403e"), []);
  const ON = useMemo(() => new THREE.Color(LIME), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (!still) time.value += dt;
    const h = hour.current;
    const l = live.current;
    const k = (v: number, target: number, speed = 4) => (still ? target : THREE.MathUtils.damp(v, target, speed, dt));
    l.prod = k(l.prod, sunHeight(h), 6);
    l.lights = k(l.lights, lightsOn(h), 5);
    l.shutter = k(l.shutter, shutterClosed(h), 2.5);
    l.charge = k(l.charge, charge(h), 4);
    // Batterie : +1 en charge, -1 quand elle alimente la maison
    const flow = sunHeight(h) > 0.3 && charge(h) < 0.999 ? 1 : sunHeight(h) < 0.12 ? -1 : 0;
    l.battery = k(l.battery, flow, 5);

    const angle = (Math.PI * (h - SUNRISE)) / (SUNSET - SUNRISE);
    if (sun.current) {
      sun.current.position.set(-Math.cos(angle) * 4.2, 0.3 + Math.sin(angle) * 2.3, -3.4);
      sun.current.visible = angle > -0.15 && angle < Math.PI + 0.15;
    }
    panelMat.emissiveIntensity = l.prod * 0.08;
    if (sunLight.current) {
      sunLight.current.intensity = 0.25 + sunHeight(h) * 1.6;
      sunLight.current.position.set(-Math.cos(angle) * 6, 1 + Math.sin(angle) * 6, 3);
    }
    if (shutter.current) {
      shutter.current.scale.y = Math.max(0.02, l.shutter) * 0.9;
      shutter.current.position.y = -0.75 - (Math.max(0.02, l.shutter) * 0.9) / 2;
    }
    const level = Math.round(l.charge * 5);
    bars.current.forEach((m, i) => {
      if (m) m.color.copy(OFF).lerp(ON, i < level ? 1 : 0);
    });
  });

  const wall = "#ebe7df";
  return (
    <group position={[0, 0.55, 0]}>
      {/* Soleil : sa course règle la lumière et les ombres */}
      <directionalLight ref={sunLight} color="#fff1dc" intensity={1} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={4} shadow-bias={-0.0005} />
      <group ref={sun}>
        <mesh geometry={SPHERE} scale={0.16}>
          <meshBasicMaterial color="#ffe2a8" toneMapped={false} />
        </mesh>
        <Halo color="#ffe2a8" scale={1.6} getOpacity={() => 0.4} />
      </group>

      {/* Toiture et panneaux */}
      <mesh geometry={BOX} position={[0, 0, 0]} scale={[4.6, 0.16, 3.4]}>
        <meshStandardMaterial color="#cfc9bb" roughness={0.9} />
      </mesh>
      {PANELS.map((p) => (
        <group key={`${p[0]}:${p[2]}`} position={p}>
          <mesh geometry={BOX} rotation={[0.4, 0, 0]} scale={[0.95, 0.04, 0.66]} material={panelMat} />
          <mesh geometry={BOX} position={[0, -0.16, -0.18]} scale={[0.04, 0.28, 0.04]}>
            <meshStandardMaterial color="#a3a8a5" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Maison en coupe */}
      <mesh geometry={BOX} position={[0, -2.45, 0]} scale={[4.6, 0.1, 3.4]}>
        <meshStandardMaterial color="#efece6" roughness={0.9} />
      </mesh>
      <mesh geometry={BOX} position={[0, -1.22, -1.66]} scale={[4.4, 2.36, 0.08]}>
        <meshStandardMaterial color={wall} roughness={0.85} />
      </mesh>
      <mesh geometry={BOX} position={[-2.26, -1.22, 0]} scale={[0.08, 2.36, 3.3]}>
        <meshStandardMaterial color="#e6e1d7" roughness={0.9} />
      </mesh>
      {/* Fenêtre et volet roulant */}
      <mesh position={[0.9, -1.2, -1.615]}>
        <planeGeometry args={[1.0, 0.9]} />
        <meshStandardMaterial color="#3f5560" roughness={0.06} metalness={0.7} />
      </mesh>
      <mesh ref={shutter} geometry={BOX} position={[0.9, -0.76, -1.59]} scale={[1.04, 0.02, 0.03]}>
        <meshStandardMaterial color="#f1efea" roughness={0.6} />
      </mesh>
      <mesh geometry={BOX} position={[0.9, -0.7, -1.58]} scale={[1.1, 0.1, 0.08]}>
        <meshStandardMaterial color="#dad6cd" roughness={0.6} />
      </mesh>

      {/* Onduleur, batterie, box domotique */}
      <mesh geometry={BOX} position={[-1.4, -0.9, -1.55]} scale={[0.42, 0.55, 0.14]}>
        <meshPhysicalMaterial color="#f2f1ec" roughness={0.4} clearcoat={0.2} />
      </mesh>
      <mesh geometry={BOX} position={[-0.55, -1.96, -1.43]} scale={[0.6, 0.86, 0.32]}>
        <meshPhysicalMaterial color="#f2f1ec" roughness={0.4} clearcoat={0.2} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={BOX} position={[-0.55, -2.25 + i * 0.12, -1.265]} scale={[0.32, 0.07, 0.01]}>
          <meshBasicMaterial
            ref={(m) => {
              bars.current[i] = m;
            }}
            color="#3a403e"
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh geometry={BOX} position={[-2.19, -1.2, 0.2]} scale={[0.05, 0.22, 0.16]}>
        <meshPhysicalMaterial color="#f2f1ec" roughness={0.4} clearcoat={0.2} />
      </mesh>

      {/* Flux */}
      <FlowTube
        points={PV}
        color={LIME}
        time={time}
        radius={0.03}
        corner={0.08}
        getReveal={() => (live.current.prod > 0.02 ? 1 : 0)}
        getIntensity={() => live.current.prod}
        getSpeed={() => 2 + 5 * live.current.prod}
      />
      <FlowTube
        points={TO_BATTERY}
        color={LIME}
        time={time}
        radius={0.028}
        corner={0.08}
        getReveal={() => (Math.abs(live.current.battery) > 0.15 ? 1 : 0)}
        getIntensity={() => Math.abs(live.current.battery)}
        getSpeed={() => 5 * live.current.battery}
      />
      <FlowTube
        points={TO_HOUSE}
        color={WARM}
        time={time}
        radius={0.026}
        corner={0.08}
        getReveal={() => 1}
        getIntensity={() => 0.35 + 0.65 * live.current.lights}
        getSpeed={() => 3 + 2 * live.current.lights}
      />
      <FlowTube
        points={DOMO}
        color={LIME}
        time={time}
        radius={0.014}
        corner={0.06}
        getReveal={() => Math.max(live.current.lights, live.current.shutter)}
      />
      {LAMPS.map((p) => (
        <Lamp key={p.join()} position={p} color={WARM} getOn={() => live.current.lights} size={0.06} halo={1.1} />
      ))}
    </group>
  );
}

export default function SolarScene(props: StageProps) {
  const { active, still } = props;
  const [hour, setHour] = useState(still ? 13 : START);
  const hourRef = useRef(hour);
  const touched = useRef(false);
  const finished = useRef(false);
  const id = useId();

  // Une seule démonstration de la journée, de 8 h à 21 h, à la première apparition
  useEffect(() => {
    if (!active || still || touched.current || finished.current) return;
    let raf = 0;
    let last = performance.now();
    let lastUi = 0;
    const tick = (now: number) => {
      if (touched.current) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      hourRef.current = Math.min(END, hourRef.current + dt * 1.15);
      if (now - lastUi > 90 || hourRef.current >= END) {
        lastUi = now;
        setHour(hourRef.current);
      }
      if (hourRef.current < END) raf = requestAnimationFrame(tick);
      else finished.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, still]);

  const day = sunHeight(hour);
  const bg = `color-mix(in oklab, #dfe6e9 ${Math.round(day * 100)}%, #1f2a33)`;

  return (
    <>
      <div className="absolute inset-0 rounded-[inherit] transition-colors duration-500" style={{ backgroundColor: bg }} aria-hidden="true" />
      <div className="absolute inset-0">
        <ObjectCanvas {...props} position={[5.6, 1.5, 7.4]} target={[0, -0.75, -0.4]} fov={40} floorY={-1.95}>
          <DragRotate still={still} limit={0.7} sway={0.1} initial={-0.2}>
            <House hour={hourRef} still={still} value={hour} />
          </DragRotate>
        </ObjectCanvas>
      </div>
      <div data-scene-ui="" className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-2 p-4">
        <div className="pointer-events-auto rounded-[2px] bg-white/95 px-4 py-3 ring-1 ring-beton-3">
          <div className="flex items-center justify-between gap-4 text-sm">
            <label htmlFor={id} className="font-medium text-encre">
              Heure de la journée
            </label>
            <output htmlFor={id} aria-live="off" className="tabular-nums text-encre">
              {formatHour(hour)}
            </output>
          </div>
          <input
            id={id}
            type="range"
            min={6}
            max={22}
            step={0.25}
            value={hour}
            onChange={(e) => {
              touched.current = true;
              const v = Number(e.target.value);
              hourRef.current = v;
              setHour(v);
            }}
            className="mt-2 w-full accent-vert"
          />
          <p aria-live="polite" className="mt-1 text-sm text-encre-2">
            {statusText(hour)}
          </p>
        </div>
      </div>
    </>
  );
}
