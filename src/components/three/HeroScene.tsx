"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, type ReactElement, type RefObject } from "react";
import * as THREE from "three";
import { arrivalOf, SceneContext, useScene as useContextState, xrayOf, type HeroState, type SceneState } from "./hero/context";
import { MaterialsProvider, useMats } from "./hero/materials";
import { Networks } from "./hero/Networks";
import { Site } from "./hero/Site";
import { clamp01, smooth, type TimeUniform, type V3 } from "./kit";

/** Valeurs écrites par la page (défilement, souris) et lues à chaque image */
export interface HeroSignals {
  /** Progression visée, de 0 (hero) à 5 (tout est sous tension) */
  target: number;
  px: number;
  py: number;
}

export type HeroQuality = "high" | "low";

/** Prise de vue fixe (rendus d'illustration) */
export interface HeroShot {
  position: V3;
  target: V3;
  fov?: number;
  p: number;
  layers?: number[];
  xray?: number;
}

const ALL_LAYERS = [1, 2, 3, 4] as const;
const HORIZON = "#e3e6e2";

/* ------------------------------------------------------------------ */
/* Ciel, soleil, environnement                                         */
/* ------------------------------------------------------------------ */

function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color("#8fb0c6") },
          uHorizon: { value: new THREE.Color(HORIZON) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            gl_FragColor = vec4(mix(uHorizon, uTop, pow(h, 0.62)), 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh scale={420} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 16]} />
    </mesh>
  );
}

function Sun({ quality }: { quality: HeroQuality }) {
  const light = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    const cam = l.shadow.camera;
    cam.left = -24;
    cam.right = 24;
    cam.top = 22;
    cam.bottom = -22;
    cam.near = 4;
    cam.far = 90;
    cam.updateProjectionMatrix();
  }, []);
  const size = quality === "high" ? 4096 : 2048;
  return (
    <directionalLight
      ref={light}
      position={[-22, 34, 26]}
      intensity={3.1}
      color="#fff2df"
      castShadow
      shadow-mapSize={[size, size]}
      shadow-bias={-0.00025}
      shadow-normalBias={0.03}
      shadow-radius={3}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Vue rayons X : opacité des enveloppes                               */
/* ------------------------------------------------------------------ */

function Ghosts() {
  const { ghosts } = useMats();
  const { st, xray } = useContextState();
  const scene = useThree((s) => s.scene);
  const shells = useRef<THREE.Mesh[]>([]);
  const last = useRef(-1);

  useEffect(() => {
    const list: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.userData.shell) list.push(o as THREE.Mesh);
    });
    shells.current = list;
    last.current = -1;
  }, [scene]);

  useFrame(() => {
    const x = xray ?? xrayOf(st.p);
    if (Math.abs(x - last.current) < 1e-4) return;
    last.current = x;
    for (const g of ghosts) {
      const o = g.solid + (g.ghost - g.solid) * x;
      g.mat.opacity = o;
      g.mat.depthWrite = g.solid > 0.95 && x < 0.02;
    }
    for (const mesh of shells.current) mesh.castShadow = Boolean(mesh.userData.cast) && x < 0.5;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Caméra                                                              */
/* ------------------------------------------------------------------ */

const KEYFRAMES: { pos: V3; look: V3 }[] = [
  { pos: [15, 21, 48], look: [1.6, 3.4, 0] }, // hero : les deux bâtiments
  { pos: [24, 12, 24], look: [3.5, 4.6, -1] }, // courant fort : tableau, colonne montante
  { pos: [-6, 24, 34], look: [1.5, 4.4, -0.5] }, // courant faible : vue haute, caméras
  { pos: [13, 8.4, 11.5], look: [7, 7.4, -2.6] }, // audiovisuel : salle de réunion
  { pos: [-22, 14.5, 15], look: [-7.4, 4.2, 0] }, // solaire : toiture de la villa
  { pos: [15.5, 21.5, 49.5], look: [1.6, 3.4, 0] }, // arrivée : tout est sous tension
];

function Rig({ signals, still }: { signals: RefObject<HeroSignals>; still: boolean }) {
  const { st } = useContextState();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const portrait = width / height < 1;
  const frames = useMemo(() => KEYFRAMES.map((k) => ({ pos: new THREE.Vector3(...k.pos), look: new THREE.Vector3(...k.look) })), []);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), px: 0, py: 0 }), []);

  useEffect(() => {
    camera.fov = portrait ? 44 : 34;
    if (width >= 1024) camera.setViewOffset(width, height, -width * 0.24, 0, width, height);
    else camera.setViewOffset(width, height, 0, height * (portrait ? 0.17 : 0.05), width, height);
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

function ShotCamera({ shot }: { shot: HeroShot }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { st } = useContextState();
  useEffect(() => {
    camera.fov = shot.fov ?? 34;
    camera.clearViewOffset();
    camera.position.set(...shot.position);
    camera.lookAt(...shot.target);
    camera.updateProjectionMatrix();
    st.p = shot.p;
  }, [camera, shot, st]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Assemblage                                                          */
/* ------------------------------------------------------------------ */

function Effects({ quality }: { quality: HeroQuality }) {
  const effects: ReactElement[] = [];
  if (quality === "high") effects.push(<N8AO key="ao" aoRadius={1.6} distanceFalloff={0.9} intensity={2.2} quality="medium" />);
  effects.push(<Bloom key="bloom" mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.25} intensity={0.75} radius={0.7} />);
  effects.push(<ToneMapping key="tm" mode={ToneMappingMode.AGX} />);
  effects.push(<BrightnessContrast key="bc" brightness={0.02} contrast={0.1} />);
  effects.push(<HueSaturation key="hs" saturation={0.12} />);
  effects.push(<SMAA key="aa" />);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}

function SceneRoot({
  signals,
  still,
  quality,
  shot,
  onReady,
}: {
  signals?: RefObject<HeroSignals>;
  still: boolean;
  quality: HeroQuality;
  shot?: HeroShot;
  onReady?: () => void;
}) {
  const st = useMemo<HeroState>(() => ({ p: shot ? shot.p : still ? (signals?.current.target ?? 0) : 0, t: 0 }), [shot, still, signals]);
  const time = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const ctx = useMemo<SceneState>(
    () => ({ st, time, layers: shot?.layers ?? ALL_LAYERS, xray: shot?.xray }),
    [st, time, shot],
  );
  useFrame((_, delta) => {
    if (still || shot) return;
    const dt = Math.min(delta, 0.1);
    time.value += dt;
    st.t += dt;
  });
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return (
    <SceneContext.Provider value={ctx}>
      <fog attach="fog" args={[HORIZON, 48, 150]} />
      <Sky />
      <hemisphereLight args={["#dfe9f0", "#b8ad97", 0.35]} />
      <Sun quality={quality} />
      {shot ? <ShotCamera shot={shot} /> : signals ? <Rig signals={signals} still={still} /> : null}
      <MaterialsProvider anisotropy={quality === "high" ? 8 : 4}>
        <Site />
        <Networks />
        <Ghosts />
        <Arrival />
      </MaterialsProvider>
    </SceneContext.Provider>
  );
}

/** À l'arrivée, l'éclairage public et intérieur renforce légèrement la scène */
function Arrival() {
  const { st, xray } = useContextState();
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    const a = xray !== undefined ? 0 : arrivalOf(st.p);
    scene.environmentIntensity = 0.85 - a * 0.08;
  });
  return null;
}

export default function HeroScene({
  signals,
  active,
  still,
  quality = "high",
  shot,
  onReady,
  capture = false,
}: {
  signals?: RefObject<HeroSignals>;
  active: boolean;
  still: boolean;
  quality?: HeroQuality;
  shot?: HeroShot;
  onReady?: () => void;
  /** Studio : rendu continu et tampon conservé pour la capture */
  capture?: boolean;
}) {
  return (
    <Canvas
      dpr={capture ? 1 : [1, quality === "high" ? 1.5 : 1.25]}
      flat
      shadows="percentage"
      frameloop={capture ? "always" : still ? "demand" : active ? "always" : "never"}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: capture }}
      camera={{ fov: 34, near: 0.5, far: 900, position: [6, 17, 41] }}
      style={{ pointerEvents: "none" }}
    >
      <Suspense fallback={null}>
        <Environment files="/3d/hdri/jour.hdr" environmentIntensity={0.85} />
        <SceneRoot signals={signals} still={still} quality={quality} shot={shot} onReady={onReady} />
        <Effects quality={quality} />
      </Suspense>
    </Canvas>
  );
}
