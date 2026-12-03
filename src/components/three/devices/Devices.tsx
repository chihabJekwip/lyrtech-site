"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

/*
 * Appareils posés sur le câble de la page d'accueil, modélisés en millimètres.
 * Chaque appareil existe en deux états (hors / sous tension) et peut être rendu par calques :
 * « base » (fixe) et « slide » (la pièce qui glisse en place sous tension).
 */

export type DeviceName = "connecteur" | "disjoncteur" | "prolongateur" | "prise" | "debranche";
export type DeviceLayer = "all" | "base" | "slide";

export interface DeviceProps {
  live: boolean;
  layer: DeviceLayer;
}

/** Points d'entrée et de sortie du câble (mm), par appareil */
export const deviceAnchors: Record<DeviceName, { in: [number, number, number]; out?: [number, number, number] }> = {
  connecteur: { in: [0, 33, 0], out: [0, -33, 0] },
  disjoncteur: { in: [-8.9, 60, -14], out: [-8.9, -60, -14] },
  prolongateur: { in: [0, 80, 0], out: [0, -96, 0] },
  prise: { in: [-74, 0, 25.5] },
  debranche: { in: [-74, 0, 25.5] },
};

type DeviceMaterials = ReturnType<typeof createMaterials>;
let shared: DeviceMaterials | null = null;

/** Matériaux partagés par tous les appareils (outil de rendu : créés une fois) */
function useMaterials() {
  if (!shared) shared = createMaterials();
  return shared;
}

function createMaterials() {
  return {
      blanc: new THREE.MeshPhysicalMaterial({ color: "#fbfaf6", roughness: 0.36, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
      blancMat: new THREE.MeshStandardMaterial({ color: "#ebeae4", roughness: 0.55 }),
      gris: new THREE.MeshStandardMaterial({ color: "#5a605d", roughness: 0.5 }),
      sombre: new THREE.MeshPhysicalMaterial({ color: "#2c312f", roughness: 0.55, clearcoat: 0.15 }),
      noir: new THREE.MeshStandardMaterial({ color: "#121514", roughness: 0.7 }),
      noirInterieur: new THREE.MeshStandardMaterial({ color: "#121514", roughness: 0.7, side: THREE.BackSide }),
      blancInterieur: new THREE.MeshStandardMaterial({ color: "#e4e2dc", roughness: 0.6, side: THREE.BackSide }),
      orange: new THREE.MeshPhysicalMaterial({ color: "#ee7a12", roughness: 0.42, clearcoat: 0.3 }),
      clair: new THREE.MeshPhysicalMaterial({
        color: "#eef4f6",
        roughness: 0.06,
        transparent: true,
        opacity: 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.4,
        depthWrite: false,
      }),
      acier: new THREE.MeshStandardMaterial({ color: "#cfd3d4", metalness: 1, roughness: 0.28 }),
      zinc: new THREE.MeshStandardMaterial({ color: "#d6d9d7", metalness: 0.7, roughness: 0.42 }),
      laiton: new THREE.MeshStandardMaterial({ color: "#e0c27a", metalness: 1, roughness: 0.25 }),
      cuivre: new THREE.MeshStandardMaterial({ color: "#d98455", metalness: 1, roughness: 0.3 }),
      gaine: new THREE.MeshPhysicalMaterial({ color: "#4b6559", roughness: 0.42, clearcoat: 0.2 }),
      rouge: new THREE.MeshStandardMaterial({ color: "#d23b2d", roughness: 0.4 }),
      vert: new THREE.MeshStandardMaterial({ color: "#3e9c4c", roughness: 0.4 }),
  };
}

/** Tronçon de câble entre deux points (axe vertical ou horizontal) */
function CableStub({ from, to, radius = 2.3 }: { from: [number, number, number]; to: [number, number, number]; radius?: number }) {
  const m = useMaterials();
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (
    <mesh position={mid} quaternion={q} material={m.gaine} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, len, 28]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Connecteur à levier, en ligne                                       */
/* ------------------------------------------------------------------ */

function Lever({ pivot, dir, open }: { pivot: [number, number, number]; dir: 1 | -1; open: boolean }) {
  const m = useMaterials();
  // Le levier pivote autour de son extrémité côté entrée ; ouvert, il se dresse vers l'avant
  const angle = open ? -dir * 1.62 : 0;
  return (
    <group position={pivot} rotation-x={angle}>
      <RoundedBox args={[10.6, 15.5, 2.6]} radius={1.1} smoothness={4} position={[0, -dir * 7.75, 1.3]} material={m.orange} castShadow receiveShadow />
      <RoundedBox args={[10.6, 2.2, 1.6]} radius={0.6} smoothness={3} position={[0, -dir * 14.2, 3.2]} material={m.orange} castShadow />
      <mesh position={[0, -dir * 1.4, 1.3]} rotation-z={Math.PI / 2} material={m.orange}>
        <cylinderGeometry args={[1.5, 1.5, 10.6, 20]} />
      </mesh>
    </group>
  );
}

export function Connecteur({ live, layer }: DeviceProps) {
  const m = useMaterials();
  if (layer === "slide") return null;
  return (
    <group>
      {/* Corps transparent, cage de serrage, conducteurs */}
      <RoundedBox args={[12, 38, 15]} radius={1.8} smoothness={5} material={m.clair} renderOrder={2} />
      <mesh position={[0, 0, -2]} material={m.acier}>
        <boxGeometry args={[7.5, 24, 5]} />
      </mesh>
      <mesh position={[0, 12.5, -0.5]} material={m.cuivre}>
        <cylinderGeometry args={[1.05, 1.05, 13, 16]} />
      </mesh>
      <mesh position={[0, -12.5, -0.5]} material={m.cuivre}>
        <cylinderGeometry args={[1.05, 1.05, 13, 16]} />
      </mesh>
      <CableStub from={[0, 18.6, -0.5]} to={[0, 33, -0.5]} radius={2.1} />
      <CableStub from={[0, -18.6, -0.5]} to={[0, -33, -0.5]} radius={2.1} />
      {/* Embouts de bornes */}
      <mesh position={[0, 18.8, -0.5]} material={m.gris}>
        <cylinderGeometry args={[2.8, 2.8, 0.8, 24]} />
      </mesh>
      <mesh position={[0, -18.8, -0.5]} material={m.gris}>
        <cylinderGeometry args={[2.8, 2.8, 0.8, 24]} />
      </mesh>
      <Lever pivot={[0, 18.2, 7.5]} dir={1} open={!live} />
      <Lever pivot={[0, -18.2, 7.5]} dir={-1} open={!live} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Disjoncteur modulaire 1P+N sur rail DIN                             */
/* ------------------------------------------------------------------ */

let faceTex: THREE.Texture | null = null;
function breakerFace() {
  if (faceTex) return faceTex;
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = 460;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f2f1ec";
  g.fillRect(0, 0, 360, 460);
  g.fillStyle = "#3a403d";
  g.textAlign = "center";
  g.font = "600 46px Arial, Helvetica, sans-serif";
  g.fillText("C16", 120, 52);
  g.font = "500 22px Arial, Helvetica, sans-serif";
  g.fillText("230/400 V ~", 180, 444);
  g.strokeStyle = "#3a403d";
  g.lineWidth = 2.5;
  g.strokeRect(236, 18, 92, 40);
  g.font = "500 22px Arial, Helvetica, sans-serif";
  g.fillText("6000", 282, 46);
  g.font = "700 28px Arial, Helvetica, sans-serif";
  g.fillText("I", 318, 170);
  g.fillText("O", 318, 312);
  faceTex = new THREE.CanvasTexture(c);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 8;
  return faceTex;
}

let railTex: THREE.Texture | null = null;
function railSlots() {
  if (railTex) return railTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#3d4140";
  for (let x = 12; x < 512; x += 64) {
    g.beginPath();
    g.roundRect(x, 22, 40, 20, 10);
    g.fill();
  }
  railTex = new THREE.CanvasTexture(c);
  railTex.colorSpace = THREE.SRGBColorSpace;
  return railTex;
}

function Screw({ position }: { position: [number, number, number] }) {
  const m = useMaterials();
  return (
    <group position={position}>
      <mesh rotation-x={Math.PI / 2} material={m.noir}>
        <cylinderGeometry args={[3.6, 3.6, 1, 24]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 0, -0.4]} material={m.zinc}>
        <cylinderGeometry args={[2.6, 2.6, 1.2, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.25]} material={m.noir}>
        <boxGeometry args={[4, 0.7, 0.4]} />
      </mesh>
      <mesh position={[0, 0, 0.25]} material={m.noir}>
        <boxGeometry args={[0.7, 4, 0.4]} />
      </mesh>
    </group>
  );
}

export function Disjoncteur({ live, layer }: DeviceProps) {
  const m = useMaterials();
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: breakerFace(), roughness: 0.4 }), []);
  const rail = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dfe2e0", map: railSlots(), metalness: 0.65, roughness: 0.42 }), []);
  useEffect(
    () => () => {
      face.dispose();
      rail.dispose();
    },
    [face, rail],
  );
  if (layer === "slide") return null;
  const leverAngle = live ? 0.42 : Math.PI - 0.42;
  return (
    <group>
      {/* Rail DIN */}
      <mesh position={[0, 0, -47]} material={rail} receiveShadow>
        <boxGeometry args={[92, 35, 1.2]} />
      </mesh>
      <mesh position={[0, 16.9, -44]} material={m.zinc}>
        <boxGeometry args={[92, 1.2, 7]} />
      </mesh>
      <mesh position={[0, -16.9, -44]} material={m.zinc}>
        <boxGeometry args={[92, 1.2, 7]} />
      </mesh>
      {/* Boîtier : socle et nez */}
      <RoundedBox args={[35.4, 84, 40]} radius={2.2} smoothness={4} position={[0, 0, -25]} material={m.blanc} castShadow receiveShadow />
      <RoundedBox args={[35.4, 46, 14]} radius={1.8} smoothness={4} position={[0, 0, 1]} material={m.blanc} castShadow receiveShadow />
      <mesh position={[0, 0, 8.02]} material={face}>
        <planeGeometry args={[33, 42]} />
      </mesh>
      {/* Séparation des deux modules */}
      <mesh position={[0, 0, -4.9]} material={m.blancMat}>
        <boxGeometry args={[0.4, 84, 0.3]} />
      </mesh>
      {/* Bornes à vis */}
      <Screw position={[-8.9, 34, -4.4]} />
      <Screw position={[8.9, 34, -4.4]} />
      <Screw position={[-8.9, -34, -4.4]} />
      <Screw position={[8.9, -34, -4.4]} />
      {/* Entrées des conducteurs */}
      <CableStub from={[-8.9, 41.5, -14]} to={[-8.9, 60, -14]} />
      <CableStub from={[-8.9, -41.5, -14]} to={[-8.9, -60, -14]} />
      {/* Manette */}
      <group position={[0, 0, 8]} rotation-x={leverAngle}>
        <RoundedBox args={[15, 18, 8]} radius={1.6} smoothness={4} position={[0, 9, 2.5]} material={m.sombre} castShadow receiveShadow />
      </group>
      {/* Témoin de position */}
      <mesh position={[-11.8, 15.5, 8.05]} material={live ? m.rouge : m.vert}>
        <planeGeometry args={[6, 4]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Fiche et prolongateur                                               */
/* ------------------------------------------------------------------ */

function lathe(points: [number, number][]) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  );
}

export function Prolongateur({ live, layer }: DeviceProps) {
  const m = useMaterials();
  void live;
  const plug = useMemo(
    () =>
      lathe([
        [0, 0],
        [17.2, 0],
        [18, 1.2],
        [18.4, 10],
        [18.2, 26],
        [16.5, 34],
        [12, 40],
        [7.2, 43],
        [6.6, 56],
        [5.8, 66],
        [0, 66],
      ]),
    [],
  );
  const coupler = useMemo(
    () =>
      lathe([
        [0, -70],
        [6.2, -70],
        [7.4, -58],
        [8.6, -42],
        [16, -38],
        [21.6, -30],
        [22.6, -16],
        [22.4, 14],
        [21.5, 16],
        [17.6, 16],
      ]),
    [],
  );
  const recess = useMemo(() => {
    const g = new THREE.CylinderGeometry(17.6, 17.6, 18, 48, 1, true);
    g.translate(0, 7, 0);
    return g;
  }, []);
  useEffect(
    () => () => {
      plug.dispose();
      coupler.dispose();
      recess.dispose();
    },
    [plug, coupler, recess],
  );
  return (
    <group>
      {layer !== "slide" ? (
        <group>
          <mesh geometry={plug} material={m.sombre} castShadow receiveShadow />
          {[14, 20, 26].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} material={m.sombre}>
              <torusGeometry args={[18.35, 0.55, 8, 48]} />
            </mesh>
          ))}
          <mesh position={[-9.5, -9.5, 0]} material={m.laiton} castShadow>
            <cylinderGeometry args={[2.4, 2.4, 19, 20]} />
          </mesh>
          <mesh position={[9.5, -9.5, 0]} material={m.laiton} castShadow>
            <cylinderGeometry args={[2.4, 2.4, 19, 20]} />
          </mesh>
          <CableStub from={[0, 64, 0]} to={[0, 80, 0]} radius={4.6} />
        </group>
      ) : null}
      {layer !== "base" ? (
        <group>
          <mesh geometry={coupler} material={m.sombre} castShadow receiveShadow />
          <mesh geometry={recess} material={m.noirInterieur} />
          <mesh position={[0, -1.9, 0]} rotation-x={-Math.PI / 2} material={m.noir}>
            <circleGeometry args={[17.6, 48]} />
          </mesh>
          <CableStub from={[0, -68, 0]} to={[0, -96, 0]} radius={4.6} />
        </group>
      ) : null}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Prise murale avec voyant, et fiche coudée                           */
/* ------------------------------------------------------------------ */

/** Fiche coudée : capot rond et sortie de câble latérale */
function PlugBody() {
  const m = useMaterials();
  const cap = useMemo(
    () =>
      lathe([
        [0, 0],
        [19.5, 0],
        [20.6, 1.5],
        [20.6, 17],
        [18.4, 22],
        [12, 25],
        [0, 25.5],
      ]),
    [],
  );
  useEffect(() => () => cap.dispose(), [cap]);
  return (
    <group>
      <mesh geometry={cap} rotation-x={Math.PI / 2} material={m.sombre} castShadow receiveShadow />
      <mesh position={[-21, 0, 13]} rotation-z={Math.PI / 2} material={m.sombre} castShadow>
        <cylinderGeometry args={[7, 8.5, 12, 32]} />
      </mesh>
      <mesh position={[-33, 0, 13]} rotation-z={Math.PI / 2} material={m.sombre} castShadow>
        <cylinderGeometry args={[5.4, 7, 14, 32]} />
      </mesh>
    </group>
  );
}

/** Plaque aux angles arrondis, percée d'une alvéole ronde */
function plateWithHole(w: number, h: number, r: number, hole: number, depth: number, bevel: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const hl = new THREE.Path();
  hl.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(hl);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 48 });
}

export function Prise({ live, layer }: DeviceProps) {
  const m = useMaterials();
  const lens = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: live ? "#d4ec5a" : "#8d9590",
        emissive: live ? "#b5d334" : "#000000",
        emissiveIntensity: live ? 3.2 : 0,
        roughness: 0.25,
      }),
    [live],
  );
  const plates = useMemo(() => [plateWithHole(81, 81, 6, 21, 7, 1.5), plateWithHole(67, 67, 4, 21, 1.6, 0.8)], []);
  useEffect(
    () => () => {
      lens.dispose();
      plates.forEach((g) => g.dispose());
    },
    [lens, plates],
  );
  return (
    <group>
      {layer !== "slide" ? (
        <group>
          <mesh geometry={plates[0]} position={[0, 0, 1.5]} material={m.blanc} castShadow receiveShadow />
          <mesh geometry={plates[1]} position={[0, 0, 10.4]} material={m.blanc} castShadow receiveShadow />
          {/* Alvéole, broche de terre, trous */}
          <mesh position={[0, 0, 3]} rotation-x={Math.PI / 2} material={m.blancInterieur}>
            <cylinderGeometry args={[21, 21, 18, 48, 1, true]} />
          </mesh>
          <mesh position={[0, 0, -6]} material={m.blancMat}>
            <circleGeometry args={[21.2, 48]} />
          </mesh>
          {[-9.5, 9.5].map((x) => (
            <mesh key={x} position={[x, 0, -5.95]} material={m.noir}>
              <circleGeometry args={[2.6, 24]} />
            </mesh>
          ))}
          <mesh position={[0, 9.5, 0]} rotation-x={Math.PI / 2} material={m.acier} castShadow>
            <cylinderGeometry args={[2.2, 2.2, 12, 20]} />
          </mesh>
          {/* Voyant */}
          <mesh position={[0, -27.5, 12.6]} rotation-x={Math.PI / 2} material={lens}>
            <cylinderGeometry args={[3.2, 3.2, 1.4, 28]} />
          </mesh>
        </group>
      ) : null}
      {layer !== "base" ? (
        <group position={[0, 0, 12.5]}>
          <PlugBody />
          <CableStub from={[-39, 0, 13]} to={[-74, 0, 13]} radius={4.6} />
        </group>
      ) : null}
    </group>
  );
}

/** Page 404 : la fiche a été retirée de sa prise, son câble repose plus bas */
export function Debranche() {
  const m = useMaterials();
  const tube = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        [-36, 0, 13],
        [-56, -3, 13],
        [-86, -22, 11],
        [-120, -44, 9],
        [-170, -52, 8],
        [-230, -50, 8],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    return new THREE.TubeGeometry(curve, 120, 4.6, 24, false);
  }, []);
  useEffect(() => () => tube.dispose(), [tube]);
  return (
    <group>
      <Prise live={false} layer="base" />
      <group position={[-58, -52, 4]} rotation-z={0.42}>
        <group position={[0, 0, 12.5]}>
          <PlugBody />
        </group>
        <mesh geometry={tube} position={[0, 0, 12.5]} material={m.gaine} castShadow receiveShadow />
      </group>
    </group>
  );
}

export const devices: Record<DeviceName, (p: DeviceProps) => React.JSX.Element | null> = {
  connecteur: Connecteur,
  disjoncteur: Disjoncteur,
  prolongateur: Prolongateur,
  prise: Prise,
  debranche: Debranche,
};
