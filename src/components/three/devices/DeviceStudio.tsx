"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import * as THREE from "three";
import { deviceAnchors, devices, type DeviceLayer, type DeviceName } from "./Devices";

/** Cadrage de chaque appareil : taille du calque (px CSS), échelle (px par mm), angle de vue */
export const devicePresets: Record<DeviceName, { size: [number, number]; scale: number; yaw: number; pitch: number; center: [number, number, number] }> = {
  connecteur: { size: [96, 196], scale: 2.55, yaw: 0.62, pitch: 0.32, center: [0, 0, 0] },
  disjoncteur: { size: [150, 200], scale: 1.32, yaw: 0.5, pitch: 0.24, center: [0, 0, -18] },
  prolongateur: { size: [96, 230], scale: 1.12, yaw: 0.45, pitch: 0.3, center: [0, -8, 0] },
  prise: { size: [330, 250], scale: 2.25, yaw: 0, pitch: 0.2, center: [-20, 0, 8] },
  debranche: { size: [300, 220], scale: 1.25, yaw: 0.18, pitch: 0.22, center: [-60, -14, 8] },
};

declare global {
  interface Window {
    __studioData?: unknown;
  }
}

function Rig({ name, onReady }: { name: DeviceName; onReady: () => void }) {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const p = devicePresets[name];
    const [cx, cy, cz] = p.center;
    const dist = 600;
    camera.position.set(cx + Math.sin(p.yaw) * Math.cos(p.pitch) * dist, cy + Math.sin(p.pitch) * dist, cz + Math.cos(p.yaw) * Math.cos(p.pitch) * dist);
    camera.lookAt(cx, cy, cz);
    camera.zoom = p.scale * (size.width / p.size[0]);
    camera.near = 1;
    camera.far = 2000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Points d'entrée et de sortie du câble, en px CSS dans le calque
    const toCss = (v: [number, number, number]) => {
      const n = new THREE.Vector3(...v).project(camera);
      return [Math.round(((n.x + 1) / 2) * p.size[0] * 10) / 10, Math.round(((1 - n.y) / 2) * p.size[1] * 10) / 10];
    };
    const a = deviceAnchors[name];
    window.__studioData = { size: p.size, in: toCss(a.in), out: a.out ? toCss(a.out) : null };
    invalidate();
    onReady();
  }, [camera, size, name, invalidate, onReady]);
  return null;
}

export default function DeviceStudio({ name, live, layer, onReady }: { name: DeviceName; live: boolean; layer: DeviceLayer; onReady: () => void }) {
  const Device = devices[name];
  return (
    <Canvas
      orthographic
      shadows="percentage"
      dpr={1}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.3 }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Suspense fallback={null}>
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3.2} position={[0, 6, 6]} scale={[12, 6, 1]} />
          <Lightformer form="rect" intensity={1.1} position={[-7, 1, 2]} rotation-y={Math.PI / 2.4} scale={[10, 3, 1]} />
          <Lightformer form="rect" intensity={0.8} position={[7, 2, -2]} rotation-y={-Math.PI / 2.2} scale={[10, 3, 1]} />
          <Lightformer form="rect" intensity={0.6} color="#e6e1d6" position={[0, -6, 2]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        </Environment>
        <directionalLight
          position={[-180, 320, 420]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-150}
          shadow-camera-right={150}
          shadow-camera-top={150}
          shadow-camera-bottom={-150}
          shadow-camera-near={10}
          shadow-camera-far={1500}
          shadow-radius={4}
        />
        <Device live={live} layer={layer} />
        <Rig name={name} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
