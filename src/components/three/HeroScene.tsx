"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from "react";
import * as THREE from "three";
import { arrivalOf, SceneContext, useScene as useContextState, xrayOf, type HeroState, type SceneState } from "./hero/context";
import { MaterialsProvider, useMats } from "./hero/materials";
import { Networks } from "./hero/Networks";
import { Site } from "./hero/Site";
import { smooth, type TimeUniform, type V3 } from "./kit";

/** Valeurs écrites par la page (défilement, souris) et lues à chaque image */
export interface HeroSignals {
  /** Progression visée, de 0 (hero) à 5 (tout est sous tension) */
  target: number;
  px: number;
  py: number;
  /** Demande une nouvelle image (rendu à la demande), fournie par la scène */
  wake?: () => void;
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
  const size = quality === "high" ? 2048 : 1024;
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

/**
 * Ombres figées : le soleil et les bâtiments ne bougent pas, la carte d'ombres n'est donc
 * calculée qu'au chargement, puis quand l'enveloppe cesse (ou recommence) de porter ombre.
 */
function StaticShadows() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, invalidate]);
  useFrame(() => {
    // Les premières images compilent les matériaux : on y recalcule l'ombre
    if (frames.current < 4) {
      frames.current++;
      gl.shadowMap.needsUpdate = true;
      invalidate();
    }
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Vue rayons X : opacité des enveloppes                               */
/* ------------------------------------------------------------------ */

function Ghosts() {
  const { ghosts } = useMats();
  const { st, xray } = useContextState();
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const shells = useRef<THREE.Mesh[]>([]);
  const last = useRef(-1);
  const casting = useRef<boolean | null>(null);

  useEffect(() => {
    const list: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o.userData.shell) list.push(o as THREE.Mesh);
    });
    shells.current = list;
    last.current = -1;
    casting.current = null;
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
    const cast = x < 0.5;
    if (cast !== casting.current) {
      casting.current = cast;
      for (const mesh of shells.current) mesh.castShadow = Boolean(mesh.userData.cast) && cast;
      gl.shadowMap.needsUpdate = true;
    }
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Caméra                                                              */
/* ------------------------------------------------------------------ */

const KEYFRAMES: { pos: V3; look: V3 }[] = [
  { pos: [15, 15, 34], look: [-0.5, 3.6, 0] }, // hero : les deux bâtiments
  { pos: [20, 13.5, 19], look: [3.5, 5.4, -1] }, // courant fort : tableau, colonne montante
  { pos: [-4, 22, 28], look: [1, 4.2, -0.5] }, // courant faible : vue haute, caméras
  { pos: [12, 8.6, 10.5], look: [7, 7.4, -2.6] }, // audiovisuel : salle de réunion
  { pos: [-19, 14, 13], look: [-7.4, 4.4, 0] }, // solaire : toiture de la villa
  { pos: [15.5, 15.5, 35], look: [-0.5, 3.6, 0] }, // arrivée : tout est sous tension
];

/** Recul de la caméra selon le format du cadre (les vues sont réglées pour un cadre presque carré) */
const frameDistance = (aspect: number) => THREE.MathUtils.clamp(0.95 / aspect, 0.8, 1.5);

function Rig({ signals, still }: { signals: RefObject<HeroSignals>; still: boolean }) {
  const { st } = useContextState();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useMemo(() => KEYFRAMES.map((k) => ({ pos: new THREE.Vector3(...k.pos), look: new THREE.Vector3(...k.look) })), []);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), []);

  useEffect(() => {
    camera.fov = 38;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, width, height, invalidate]);

  // La page réveille le rendu quand on défile
  useEffect(() => {
    const s = signals.current;
    s.wake = invalidate;
    return () => {
      if (s.wake === invalidate) s.wake = undefined;
    };
  }, [signals, invalidate]);

  useFrame((_, delta) => {
    const s = signals.current;
    const dt = Math.min(delta, 0.1);
    st.p = still ? s.target : THREE.MathUtils.damp(st.p, s.target, 3.6, dt);
    if (Math.abs(st.p - s.target) < 0.0005) st.p = s.target;
    const p = Math.min(5, Math.max(0, st.p));
    const i = Math.min(4, Math.floor(p));
    const t = smooth(p - i);
    tmp.pos.lerpVectors(frames[i].pos, frames[i + 1].pos, t);
    tmp.look.lerpVectors(frames[i].look, frames[i + 1].look, t);
    tmp.pos.sub(tmp.look).multiplyScalar(frameDistance(width / height)).add(tmp.look);
    camera.position.copy(tmp.pos);
    camera.lookAt(tmp.look);
    // Tant que la caméra n'est pas arrivée, on demande l'image suivante
    if (st.p !== s.target) invalidate();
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

function Effects({ ao }: { ao: boolean }) {
  const effects: ReactElement[] = [];
  if (ao) effects.push(<N8AO key="ao" halfRes aoRadius={1.6} distanceFalloff={0.9} intensity={2.4} quality="low" />);
  effects.push(<Bloom key="bloom" mipmapBlur levels={5} luminanceThreshold={1.1} luminanceSmoothing={0.25} intensity={0.75} radius={0.7} />);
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

/**
 * Surveille la cadence pendant les mouvements (défilement) : si la machine peine,
 * on baisse d'un cran (résolution, puis occlusion, puis résolution encore).
 */
function AdaptiveQuality({ onDegrade }: { onDegrade: () => void }) {
  const samples = useRef<number[]>([]);
  const cooldown = useRef(0);
  const last = useRef(0);
  useFrame(() => {
    const now = performance.now();
    const gap = now - last.current;
    last.current = now;
    if (gap > 250) return; // première image d'une rafale : pas une mesure
    if (cooldown.current > 0) {
      cooldown.current--;
      return;
    }
    samples.current.push(gap);
    if (samples.current.length < 40) return;
    const avg = samples.current.reduce((a, b) => a + b, 0) / samples.current.length;
    samples.current = [];
    if (avg > 30) {
      onDegrade();
      cooldown.current = 60;
    }
  });
  return null;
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
  const invalidate = useThree((s) => s.invalidate);
  const rendered = useRef(0);
  useFrame((_, delta) => {
    if (rendered.current < 3) {
      rendered.current++;
      if (rendered.current === 3) onReady?.();
      else invalidate();
    }
    if (still || shot) return;
    const dt = Math.min(delta, 0.1);
    time.value += dt;
    st.t += dt;
  });
  return (
    <SceneContext.Provider value={ctx}>
      <fog attach="fog" args={[HORIZON, 48, 150]} />
      <Sky />
      <hemisphereLight args={["#dfe9f0", "#b8ad97", 0.35]} />
      <Sun quality={quality} />
      {shot ? <ShotCamera shot={shot} /> : signals ? <Rig signals={signals} still={still} /> : null}
      <StaticShadows />
      <MaterialsProvider anisotropy={quality === "high" ? 8 : 4}>
        <Site />
        <Networks />
        <Ghosts />
        <Arrival />
        {process.env.NODE_ENV !== "production" ? <DebugInfo /> : null}
      </MaterialsProvider>
    </SceneContext.Provider>
  );
}

/** Diagnostic (développement) : compteurs de rendu exposés sur window.__heroInfo */
function DebugInfo() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const frames = useRef(0);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") gl.info.autoReset = false;
  }, [gl]);
  useFrame(() => {
    if (process.env.NODE_ENV === "production") return;
    const frame = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
    gl.info.reset();
    let meshes = 0;
    let shadowCasters = 0;
    let transparent = 0;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Sprite).isSprite || (o as THREE.LineSegments).isLineSegments) {
        if (!o.visible) return;
        meshes++;
        if (m.castShadow) shadowCasters++;
        const mat = m.material as THREE.Material;
        if (mat && mat.transparent) transparent++;
      }
    });
    frames.current++;
    (window as unknown as { __heroInfo: unknown }).__heroInfo = {
      frames: frames.current,
      calls: frame.calls,
      triangles: frame.triangles,
      programs: gl.info.programs?.length,
      textures: gl.info.memory.textures,
      geometries: gl.info.memory.geometries,
      meshes,
      shadowCasters,
      transparent,
      size: [gl.domElement.width, gl.domElement.height],
      shadowMap: gl.shadowMap.enabled,
    };
  });
  return null;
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
  // 0 : réglage d'origine ; chaque cran allège le rendu si la machine peine
  const [level, setLevel] = useState(0);
  const baseDpr = quality === "high" ? 1.25 : 1;
  const dpr = capture ? 1 : level >= 3 ? 0.75 : level >= 1 ? 1 : baseDpr;
  const ao = capture ? quality === "high" : quality === "high" && level < 2;
  return (
    <Canvas
      dpr={dpr}
      flat
      shadows="percentage"
      frameloop={capture ? "always" : active ? "demand" : "never"}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: capture }}
      camera={{ fov: 38, near: 0.5, far: 900, position: [15, 15, 34] }}
      style={{ pointerEvents: "none" }}
    >
      <Suspense fallback={null}>
        <Environment files="/3d/hdri/jour.hdr" environmentIntensity={0.85} />
        <SceneRoot signals={signals} still={still} quality={quality} shot={shot} onReady={onReady} />
        <Effects ao={ao} />
      </Suspense>
      {capture ? null : <AdaptiveQuality onDegrade={() => setLevel((l) => Math.min(3, l + 1))} />}
    </Canvas>
  );
}
