"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { frameBoxes, glassBox, groundPlane, mergedBoxes, outline, wallBoxes, type Box, type Opening } from "./geometry";
import { useMats } from "./materials";

/*
 * Plan masse (mètres)
 *   Villa   : x ∈ [-11, -3], z ∈ [-3, 3] ; RDC de 0 à 3 m, étage x ∈ [-11, -5.5] de 3,25 à 6 m
 *   Bureaux : x ∈ [2.5, 9.5], z ∈ [-4, 2] ; quatre niveaux de 3 m, toiture à 12 m
 *   Rue au sud (z > 10), passage technique entre les deux parcelles (x ≈ 0)
 */

const T = 0.25;

/* ------------------------------------------------------------------ */
/* Villa                                                               */
/* ------------------------------------------------------------------ */

const V_GF_FRONT: Opening[] = [
  { a0: -10.5, a1: -7.3, y0: 0.12, y1: 2.75 },
  { a0: -6.9, a1: -4.9, y0: 0.12, y1: 2.75 },
];
const V_DOOR: Opening = { a0: -4.45, a1: -3.45, y0: 0.12, y1: 2.45 };
const V_GF_BACK: Opening[] = [
  { a0: -9.9, a1: -8.5, y0: 1.35, y1: 2.45 },
  { a0: -6.3, a1: -4.9, y0: 1.35, y1: 2.45 },
];
const V_GF_EAST: Opening[] = [{ a0: -1.9, a1: -0.1, y0: 0.9, y1: 2.45 }];
const V_GF_WEST: Opening[] = [{ a0: -1.1, a1: 1.1, y0: 0.9, y1: 2.45 }];
const V_UP_FRONT: Opening[] = [{ a0: -10.5, a1: -6.0, y0: 3.85, y1: 5.65 }];
const V_UP_BACK: Opening[] = [{ a0: -9.6, a1: -7.4, y0: 4.25, y1: 5.45 }];
const V_UP_EAST: Opening[] = [{ a0: -1.7, a1: 0.5, y0: 3.25, y1: 5.65 }];
const V_UP_WEST: Opening[] = [{ a0: -0.6, a1: 0.6, y0: 4.25, y1: 5.45 }];

const VILLA_WALLS: Box[] = [
  ...wallBoxes("x", 3 - T / 2, -11, -3, 0.12, 3, T, [...V_GF_FRONT, V_DOOR]),
  ...wallBoxes("x", -3 + T / 2, -11, -3, 0.12, 3, T, V_GF_BACK),
  ...wallBoxes("z", -3 - T / 2, -3 + T, 3 - T, 0.12, 3, T, V_GF_EAST),
  ...wallBoxes("z", -11 + T / 2, -3 + T, 3 - T, 0.12, 3, T, V_GF_WEST),
  // Toiture du RDC (terrasse) et acrotère de la terrasse côté jardin
  { c: [-7, 3.125, 0], s: [8.2, 0.25, 6.2] },
];
const VILLA_UPPER: Box[] = [
  ...wallBoxes("x", 3 - T / 2, -11, -5.5, 3.25, 6, T, V_UP_FRONT),
  ...wallBoxes("x", -3 + T / 2, -11, -5.5, 3.25, 6, T, V_UP_BACK),
  ...wallBoxes("z", -5.5 - T / 2, -3 + T, 3 - T, 3.25, 6, T, V_UP_EAST),
  ...wallBoxes("z", -11 + T / 2, -3 + T, 3 - T, 3.25, 6, T, V_UP_WEST),
  // Toiture de l'étage et son acrotère
  { c: [-8.25, 6.125, 0], s: [5.7, 0.25, 6.2] },
  { c: [-8.25, 6.42, 3.0], s: [5.7, 0.34, 0.2] },
  { c: [-8.25, 6.42, -3.0], s: [5.7, 0.34, 0.2] },
  { c: [-11.0, 6.42, 0], s: [0.2, 0.34, 6.2] },
  { c: [-5.5, 6.42, 0], s: [0.2, 0.34, 6.2] },
];
const VILLA_FRAMES: Box[] = [
  ...V_GF_FRONT.flatMap((o, i) => frameBoxes("x", 3 - 0.16, o, i === 0 ? 2 : 1)),
  ...frameBoxes("x", 3 - 0.16, V_DOOR, 0),
  ...V_GF_BACK.flatMap((o) => frameBoxes("x", -3 + 0.16, o, 1)),
  ...V_GF_EAST.flatMap((o) => frameBoxes("z", -3 - 0.16, o, 1)),
  ...V_GF_WEST.flatMap((o) => frameBoxes("z", -11 + 0.16, o, 1)),
  ...V_UP_FRONT.flatMap((o) => frameBoxes("x", 3 - 0.16, o, 3)),
  ...V_UP_BACK.flatMap((o) => frameBoxes("x", -3 + 0.16, o, 1)),
  ...V_UP_EAST.flatMap((o) => frameBoxes("z", -5.5 - 0.16, o, 1)),
  ...V_UP_WEST.flatMap((o) => frameBoxes("z", -11 + 0.16, o, 0)),
];
const VILLA_GLASS: Box[] = [
  ...V_GF_FRONT.map((o) => glassBox("x", 3 - 0.16, o)),
  ...V_GF_BACK.map((o) => glassBox("x", -3 + 0.16, o)),
  ...V_GF_EAST.map((o) => glassBox("z", -3 - 0.16, o)),
  ...V_GF_WEST.map((o) => glassBox("z", -11 + 0.16, o)),
  ...V_UP_FRONT.map((o) => glassBox("x", 3 - 0.16, o)),
  ...V_UP_BACK.map((o) => glassBox("x", -3 + 0.16, o)),
  ...V_UP_EAST.map((o) => glassBox("z", -5.5 - 0.16, o)),
  ...V_UP_WEST.map((o) => glassBox("z", -11 + 0.16, o)),
  // Garde-corps vitré de la terrasse
  { c: [-4.25, 3.8, 3.02], s: [2.5, 1.0, 0.02] },
  { c: [-3.02, 3.8, 0], s: [0.02, 1.0, 6.0] },
];
// Brise-soleil en lames de bois devant la baie de l'étage, porte d'entrée, pergola de la terrasse
const VILLA_WOOD: Box[] = [
  ...Array.from({ length: 19 }, (_, i): Box => ({ c: [-10.45 + i * 0.25, 4.75, 3.2], s: [0.06, 2.1, 0.12] })),
  { c: [-10.45 + 2.25, 5.85, 3.2], s: [4.7, 0.08, 0.16] },
  { c: [-3.95, 1.285, 2.9], s: [0.98, 2.33, 0.06] },
  ...Array.from({ length: 11 }, (_, i): Box => ({ c: [-5.4 + i * 0.235, 5.9, 0], s: [0.07, 0.16, 6.2] })),
  { c: [-4.25, 5.75, 2.95], s: [2.6, 0.14, 0.14] },
  { c: [-4.25, 5.75, -2.95], s: [2.6, 0.14, 0.14] },
];
const VILLA_POSTS: Box[] = [
  { c: [-3.1, 4.5, 2.95], s: [0.12, 2.5, 0.12] },
  { c: [-3.1, 4.5, -2.95], s: [0.12, 2.5, 0.12] },
];
const VILLA_SLABS: Box[] = [{ c: [-7, 0.06, 0], s: [8, 0.12, 6] }];
const VILLA_OUTLINE: Box[] = [
  { c: [-7, 1.56, 0], s: [8, 2.88, 6] },
  { c: [-8.25, 4.62, 0], s: [5.5, 2.75, 6] },
];

/* ------------------------------------------------------------------ */
/* Bureaux                                                             */
/* ------------------------------------------------------------------ */

const LEVELS = [0, 3, 6, 9];
const OFFICE_SLABS: Box[] = [
  { c: [6, 0.09, -1], s: [7.2, 0.18, 6.2] },
  ...[3, 6, 9].map((l): Box => ({ c: [6, l + 0.04, -1], s: [7.0, 0.28, 6.0] })),
];
const OFFICE_CORE: Box[] = [
  // Mur arrière en béton, avec des fenêtres verticales
  ...wallBoxes(
    "x",
    -4 + 0.15,
    2.5,
    9.5,
    0.18,
    11.85,
    0.3,
    LEVELS.flatMap((l) => [
      { a0: 6.0, a1: 6.45, y0: l + 0.9, y1: l + 2.55 },
      { a0: 8.2, a1: 8.65, y0: l + 0.9, y1: l + 2.55 },
    ]),
  ),
  // Noyau (escalier, ascenseur, gaines techniques) côté ouest
  { c: [2.65, 6, -3.2], s: [0.3, 11.7, 1.6] },
  { c: [3.45, 6, -2.4], s: [1.9, 11.7, 0.25] },
  // Toiture, acrotère, édicule
  { c: [6, 12.0, -1], s: [7.2, 0.3, 6.2] },
  { c: [6, 12.55, 2.0], s: [7.2, 0.8, 0.2] },
  { c: [6, 12.55, -4.0], s: [7.2, 0.8, 0.2] },
  { c: [2.5, 12.55, -1], s: [0.2, 0.8, 6.2] },
  { c: [9.5, 12.55, -1], s: [0.2, 0.8, 6.2] },
  { c: [3.65, 13.15, -3.1], s: [1.9, 2.0, 1.5] },
  // Auvent d'entrée
  { c: [6.1, 3.1, 2.85], s: [3.6, 0.2, 1.7] },
];
const OFFICE_GLASS: Box[] = [
  { c: [6, 1.54, 1.9], s: [7.0, 2.72, 0.02] },
  ...LEVELS.slice(1).map((l): Box => ({ c: [6, l + 1.93, 1.9], s: [7.0, 1.94, 0.02] })),
  { c: [9.4, 1.54, -1], s: [0.02, 2.72, 6.0] },
  ...LEVELS.slice(1).map((l): Box => ({ c: [9.4, l + 1.93, -1], s: [0.02, 1.94, 6.0] })),
  { c: [2.6, 1.54, -0.2], s: [0.02, 2.72, 4.4] },
  ...LEVELS.slice(1).map((l): Box => ({ c: [2.6, l + 1.93, -0.2], s: [0.02, 1.94, 4.4] })),
];
/* Allèges : panneaux opaques entre le nez de dalle et l'appui des vitrages */
const OFFICE_SPANDRELS: Box[] = [
  ...LEVELS.slice(1).map((l): Box => ({ c: [6, l + 0.55, 1.92], s: [7.0, 0.74, 0.06] })),
  ...LEVELS.slice(1).map((l): Box => ({ c: [9.42, l + 0.55, -1], s: [0.06, 0.74, 6.0] })),
  ...LEVELS.slice(1).map((l): Box => ({ c: [2.58, l + 0.55, -0.2], s: [0.06, 0.74, 4.4] })),
  { c: [6, 11.5, 1.92], s: [7.0, 0.7, 0.06] },
  { c: [9.42, 11.5, -1], s: [0.06, 0.7, 6.0] },
  { c: [2.58, 11.5, -0.2], s: [0.06, 0.7, 4.4] },
];
const OFFICE_FINS: Box[] = [
  ...Array.from({ length: 8 }, (_, i): Box => ({ c: [2.5 + i, 6, 2.1], s: [0.06, 11.7, 0.36] })),
  ...Array.from({ length: 6 }, (_, i): Box => ({ c: [9.6, 6, 1.0 - i], s: [0.36, 11.7, 0.06] })),
  ...Array.from({ length: 4 }, (_, i): Box => ({ c: [2.4, 6, 1.0 - i * 1.1], s: [0.36, 11.7, 0.06] })),
];
const OFFICE_DOOR: Box[] = frameBoxes("x", 1.93, { a0: 5.4, a1: 6.8, y0: 0.18, y1: 2.6 }, 1, 0.08, 0.1);
const OFFICE_OUTLINE: Box[] = [{ c: [6, 6.08, -1], s: [7, 11.84, 6] }];

/* Mobilier, pour lire les étages en vue rayons X */
const FURNITURE_WHITE: Box[] = [
  ...[0, 3, 9].flatMap((l) =>
    [5.0, 6.8, 8.5].flatMap((x): Box[] => [
      { c: [x, l + 0.92, -1.3], s: [1.5, 0.05, 0.8] },
      { c: [x, l + 0.92, 0.3], s: [1.5, 0.05, 0.8] },
    ]),
  ),
  { c: [7.2, 6.92, -1.6], s: [2.8, 0.06, 1.2] },
  { c: [-5.6, 0.58, -0.9], s: [1.8, 0.92, 0.75] },
  { c: [-8.6, 3.5, -0.6], s: [1.8, 0.45, 2.1] },
];
const FURNITURE_DARK: Box[] = [
  ...[0, 3, 9].flatMap((l) => [5.0, 6.8, 8.5].map((x): Box => ({ c: [x, l + 0.55, -0.5], s: [0.06, 0.7, 2.2] }))),
  { c: [7.2, 6.55, -1.6], s: [0.5, 0.7, 0.45] },
];
const FURNITURE_FABRIC: Box[] = [
  { c: [-8.8, 0.45, 0.9], s: [2.6, 0.62, 0.95] },
  { c: [-8.8, 0.75, 1.32], s: [2.6, 0.5, 0.18] },
  { c: [-10.2, 0.45, 0.2], s: [0.95, 0.62, 1.6] },
];

/* ------------------------------------------------------------------ */
/* Abords                                                              */
/* ------------------------------------------------------------------ */

const POOL = { x0: -10.5, x1: -4.5, z0: 4.3, z1: 6.9, depth: 1.3, water: -0.14 };
const PLOT_WALLS: Box[] = [
  { c: [-7.2, 0.9, -5.6], s: [12.2, 1.8, 0.2] },
  { c: [-13.2, 0.9, 2.1], s: [0.2, 1.8, 15.6] },
  // Murets bas côté rue et côté passage, surmontés d'une grille
  { c: [-8.5, 0.25, 9.8], s: [9.4, 0.5, 0.22] },
  { c: [-1.2, 0.25, 6.6], s: [0.22, 0.5, 6.6] },
  { c: [-1.2, 0.9, -1.0], s: [0.2, 1.8, 9.2] },
];
const RAILINGS: Box[] = [
  ...Array.from({ length: 62 }, (_, i): Box => ({ c: [-13.1 + i * 0.15, 1.05, 9.8], s: [0.03, 1.1, 0.03] })),
  { c: [-8.5, 1.6, 9.8], s: [9.4, 0.05, 0.05] },
  ...Array.from({ length: 44 }, (_, i): Box => ({ c: [-1.2, 1.05, 3.4 + i * 0.15], s: [0.03, 1.1, 0.03] })),
  { c: [-1.2, 1.6, 6.6], s: [0.05, 0.05, 6.6] },
  // Portail coulissant
  ...Array.from({ length: 14 }, (_, i): Box => ({ c: [-3.55 + i * 0.15, 0.9, 9.8], s: [0.04, 1.6, 0.04] })),
  { c: [-2.6, 1.7, 9.8], s: [2.1, 0.08, 0.06] },
  { c: [-2.6, 0.12, 9.8], s: [2.1, 0.08, 0.06] },
];
const HEDGES: Box[] = [
  { c: [-12.7, 0.55, 1.4], s: [0.7, 1.1, 13.6] },
  { c: [-7.6, 0.55, -5.15], s: [10.4, 1.1, 0.7] },
];
/* Promenade piétonne devant les parcelles, rue à l'arrière */
const CURB: Box[] = [
  { c: [0, 0.07, 10.05], s: [140, 0.14, 0.16] },
  { c: [0, 0.07, -12.05], s: [140, 0.14, 0.16] },
];
const PROMENADE = { x0: -70, x1: 70, z0: 10, z1: 13.4 };
const VERGE = { x0: -70, x1: 70, z0: 13.4, z1: 17 };
const ROAD = { x0: -70, x1: 70, z0: -19, z1: -12 };
const PARKING_LINES: Box[] = [
  ...Array.from({ length: 7 }, (_, i): Box => ({ c: [2.6 + i * 1.5, 0.026, 7.6], s: [0.08, 0.01, 4.2] })),
  ...Array.from({ length: 24 }, (_, i): Box => ({ c: [-60 + i * 5.2, 0.006, -15.5], s: [2.4, 0.01, 0.12] })),
];

function Merged({
  boxes,
  material,
  tile = 1,
  cast = true,
  receive = true,
  shell = false,
}: {
  boxes: Box[];
  material: THREE.Material;
  tile?: number;
  cast?: boolean;
  receive?: boolean;
  shell?: boolean;
}) {
  const geo = useMemo(() => mergedBoxes(boxes, tile), [boxes, tile]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={material} castShadow={cast} receiveShadow={receive} userData={{ shell, cast }} />;
}

function Outline({ boxes }: { boxes: Box[] }) {
  const { m } = useMats();
  const geo = useMemo(() => outline(boxes), [boxes]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <lineSegments geometry={geo} material={m.arete} renderOrder={3} />;
}

/** Sol avec réservations (bassin), en UV « monde » */
function Plane({
  x0,
  z0,
  x1,
  z1,
  y,
  material,
  hole,
}: {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  material: THREE.Material;
  hole?: { x0: number; z0: number; x1: number; z1: number };
}) {
  const geo = useMemo(() => {
    if (!hole) {
      const g = groundPlane(x0, z0, x1, z1, 1);
      g.translate(0, y, 0);
      return g;
    }
    const shape = new THREE.Shape();
    shape.moveTo(x0, -z0);
    shape.lineTo(x1, -z0);
    shape.lineTo(x1, -z1);
    shape.lineTo(x0, -z1);
    shape.closePath();
    const h = new THREE.Path();
    h.moveTo(hole.x0, -hole.z0);
    h.lineTo(hole.x0, -hole.z1);
    h.lineTo(hole.x1, -hole.z1);
    h.lineTo(hole.x1, -hole.z0);
    h.closePath();
    shape.holes.push(h);
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  }, [x0, z0, x1, z1, y, hole]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={material} receiveShadow />;
}

const POOL_HOLE = { x0: POOL.x0, z0: POOL.z0, x1: POOL.x1, z1: POOL.z1 };
const DECK = { x0: -11.4, z0: 3.0, x1: -3.6, z1: 7.7 };

function Ground() {
  const { m } = useMats();
  return (
    <group>
      <Plane x0={-90} z0={-70} x1={90} z1={10} y={-0.02} material={m.terre} hole={POOL_HOLE} />
      <Plane x0={ROAD.x0} z0={ROAD.z0} x1={ROAD.x1} z1={ROAD.z1} y={-0.005} material={m.asphalte} />
      <Plane x0={-13.2} z0={-5.6} x1={-1.2} z1={9.8} y={0} material={m.gazon} hole={POOL_HOLE} />
      <Plane x0={DECK.x0} z0={DECK.z0} x1={DECK.x1} z1={DECK.z1} y={0.01} material={m.dallage} hole={POOL_HOLE} />
      {/* Allée de la villa, passage technique, parvis et parking des bureaux */}
      <Plane x0={-3.6} z0={3} x1={-1.6} z1={9.8} y={0.012} material={m.dallage} />
      <Plane x0={-1.0} z0={-6} x1={1.6} z1={10} y={0.012} material={m.dallage} />
      <Plane x0={1.6} z0={-6} x1={12.4} z1={3.4} y={0.012} material={m.dallage} />
      <Plane x0={1.6} z0={3.4} x1={12.4} z1={10} y={0.014} material={m.asphalte} />
      <Plane x0={PROMENADE.x0} z0={PROMENADE.z0} x1={PROMENADE.x1} z1={PROMENADE.z1} y={0.03} material={m.dallage} />
      <Plane x0={VERGE.x0} z0={VERGE.z0} x1={VERGE.x1} z1={VERGE.z1} y={0.02} material={m.gazon} />
      <Plane x0={-90} z0={VERGE.z1} x1={90} z1={70} y={-0.02} material={m.terre} />
      <Merged boxes={CURB} material={m.dalle} cast={false} />
      <Merged boxes={PARKING_LINES} material={m.marquage} cast={false} />
    </group>
  );
}

function Pool() {
  const { m } = useMats();
  const { x0, x1, z0, z1, depth, water } = POOL;
  const basin = useMemo<Box[]>(
    () => [
      { c: [(x0 + x1) / 2, -depth, (z0 + z1) / 2], s: [x1 - x0, 0.1, z1 - z0] },
      { c: [x0 - 0.05, -depth / 2, (z0 + z1) / 2], s: [0.1, depth, z1 - z0] },
      { c: [x1 + 0.05, -depth / 2, (z0 + z1) / 2], s: [0.1, depth, z1 - z0] },
      { c: [(x0 + x1) / 2, -depth / 2, z0 - 0.05], s: [x1 - x0 + 0.2, depth, 0.1] },
      { c: [(x0 + x1) / 2, -depth / 2, z1 + 0.05], s: [x1 - x0 + 0.2, depth, 0.1] },
    ],
    [x0, x1, z0, z1, depth],
  );
  const coping = useMemo<Box[]>(
    () => [
      { c: [(x0 + x1) / 2, 0.035, z0 - 0.15], s: [x1 - x0 + 0.6, 0.05, 0.3] },
      { c: [(x0 + x1) / 2, 0.035, z1 + 0.15], s: [x1 - x0 + 0.6, 0.05, 0.3] },
      { c: [x0 - 0.15, 0.035, (z0 + z1) / 2], s: [0.3, 0.05, z1 - z0] },
      { c: [x1 + 0.15, 0.035, (z0 + z1) / 2], s: [0.3, 0.05, z1 - z0] },
    ],
    [x0, x1, z0, z1],
  );
  useFrame((_, dt) => {
    const nm = (m.eau as THREE.MeshStandardMaterial).normalMap;
    if (nm) {
      nm.offset.x += dt * 0.012;
      nm.offset.y += dt * 0.007;
    }
  });
  return (
    <group>
      <Merged boxes={basin} material={m.mosaique} cast={false} />
      <Merged boxes={coping} material={m.dallage} cast={false} />
      <mesh rotation-x={-Math.PI / 2} position={[(x0 + x1) / 2, water, (z0 + z1) / 2]} material={m.eau} receiveShadow>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Palmiers                                                            */
/* ------------------------------------------------------------------ */

function palmGeometries(height: number, seed: number) {
  let s = seed;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const lean = (r() - 0.5) * 0.5;
  const trunk = new THREE.CylinderGeometry(0.17, 0.27, height, 12, 8, true);
  trunk.translate(0, height / 2, 0);
  const tp = trunk.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tp.count; i++) {
    const k = tp.getY(i) / height;
    tp.setX(i, tp.getX(i) + lean * k * k);
  }
  trunk.computeVertexNormals();
  const uv = trunk.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * height * 0.6);

  const fronds: THREE.BufferGeometry[] = [];
  const count = 24;
  for (let k = 0; k < count; k++) {
    const len = 2.5 + r() * 0.9;
    const g = new THREE.PlaneGeometry(len, 1.35, 10, 2);
    g.translate(len / 2, 0, 0);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const age = k / count;
    const droop = 0.5 + age * 1.5;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / len;
      const across = Math.abs(p.getZ(i));
      p.setY(i, p.getY(i) - droop * u * u + across * 0.35);
    }
    g.computeVertexNormals();
    const pitch = 0.85 - age * 1.15;
    g.rotateZ(pitch);
    g.rotateY(k * 2.39996 + r() * 0.3);
    g.translate(lean, height - 0.05, 0);
    fronds.push(g);
  }
  const crown = mergeGeometries(fronds, false);
  fronds.forEach((f) => f.dispose());
  return { trunk, crown: crown ?? new THREE.BufferGeometry() };
}

function Palm({ position, height, seed }: { position: [number, number, number]; height: number; seed: number }) {
  const { m } = useMats();
  const { trunk, crown } = useMemo(() => palmGeometries(height, seed), [height, seed]);
  useEffect(
    () => () => {
      trunk.dispose();
      crown.dispose();
    },
    [trunk, crown],
  );
  return (
    <group position={position}>
      <mesh geometry={trunk} material={m.tronc} castShadow receiveShadow />
      <mesh geometry={crown} material={m.palme} castShadow receiveShadow />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Voisinage : volumes simples, pour situer la maquette dans un quartier */
/* ------------------------------------------------------------------ */

interface Neighbour {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** Volume d'étage en retrait */
  up?: [number, number, number];
  sand?: boolean;
}

const NEIGHBOURS: Neighbour[] = [
  { x: -30, z: -26, w: 10, d: 8, h: 3.2, up: [6, 5, 3], sand: true },
  { x: -10, z: -30, w: 11, d: 8, h: 3.4, up: [6, 6, 3] },
  { x: 12, z: -31, w: 13, d: 9, h: 6.2, up: [7, 6, 3] },
  { x: 33, z: -26, w: 10, d: 8, h: 3.2, up: [5, 6, 3], sand: true },
  { x: -50, z: -20, w: 9, d: 7, h: 3.2, up: [5, 5, 3] },
  { x: 54, z: -18, w: 11, d: 8, h: 6.4 },
  { x: -40, z: 0, w: 8, d: 9, h: 3.2, up: [5, 6, 3], sand: true },
  { x: 38, z: -4, w: 9, d: 10, h: 3.3, up: [6, 6, 3] },
  { x: -24, z: -50, w: 12, d: 9, h: 6.3 },
  { x: 6, z: -54, w: 14, d: 10, h: 9.4 },
  { x: 34, z: -48, w: 10, d: 9, h: 3.2, up: [6, 5, 3] },
  { x: -60, z: 4, w: 9, d: 8, h: 3.2, sand: true },
];

function Neighbourhood() {
  const { m } = useMats();
  const { white, sand, glass, walls } = useMemo(() => {
    const white: Box[] = [];
    const sand: Box[] = [];
    const glass: Box[] = [];
    const walls: Box[] = [];
    for (const n of NEIGHBOURS) {
      const list = n.sand ? sand : white;
      list.push({ c: [n.x, n.h / 2, n.z], s: [n.w, n.h, n.d] });
      // Bandeaux vitrés sur la façade sud
      for (let y = 0.9; y < n.h - 0.8; y += 3.1) glass.push({ c: [n.x - n.w * 0.12, y + 0.7, n.z + n.d / 2 + 0.02], s: [n.w * 0.55, 1.3, 0.06] });
      if (n.up) {
        const [w, d, h] = n.up;
        list.push({ c: [n.x - (n.w - w) / 2 + 0.3, n.h + h / 2, n.z - (n.d - d) / 2 + 0.2], s: [w, h, d] });
        glass.push({ c: [n.x - (n.w - w) / 2 + 0.3, n.h + 1.6, n.z - (n.d - d) / 2 + 0.2 + d / 2 + 0.02], s: [w * 0.6, 1.2, 0.06] });
      }
      // Clôture de la parcelle
      walls.push({ c: [n.x, 0.8, n.z + n.d / 2 + 3.2], s: [n.w + 4, 1.6, 0.2] });
    }
    return { white, sand, glass, walls };
  }, []);
  return (
    <group>
      <Merged boxes={white} material={m.contexte} />
      <Merged boxes={sand} material={m.contexteSable} />
      <Merged boxes={glass} material={m.verreContexte} cast={false} />
      <Merged boxes={walls} material={m.contexteSable} />
      <Palm position={[-22, 0, -18]} height={8} seed={71} />
      <Palm position={[22, 0, -20]} height={9} seed={83} />
      <Palm position={[-33, 0, -9]} height={7.5} seed={97} />
      <Palm position={[30, 0, 6]} height={8.5} seed={101} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Assemblage                                                          */
/* ------------------------------------------------------------------ */

function Villa() {
  const { m } = useMats();
  return (
    <group>
      <Merged boxes={VILLA_SLABS} material={m.dalle} />
      <Merged boxes={VILLA_WALLS} material={m.enduit} shell tile={1} />
      <Merged boxes={VILLA_UPPER} material={m.enduitSable} shell />
      <Merged boxes={VILLA_FRAMES} material={m.alu} shell />
      <Merged boxes={VILLA_GLASS} material={m.verre} shell cast={false} />
      <Merged boxes={VILLA_WOOD} material={m.bois} shell />
      <Merged boxes={VILLA_POSTS} material={m.alu} shell />
      <Outline boxes={VILLA_OUTLINE} />
    </group>
  );
}

function Office() {
  const { m } = useMats();
  return (
    <group>
      <Merged boxes={OFFICE_SLABS} material={m.dalle} />
      <Merged boxes={OFFICE_CORE} material={m.beton} shell />
      <Merged boxes={OFFICE_GLASS} material={m.verre} shell cast={false} />
      <Merged boxes={OFFICE_SPANDRELS} material={m.allege} shell />
      <Merged boxes={OFFICE_FINS} material={m.aluClair} shell />
      <Merged boxes={OFFICE_DOOR} material={m.alu} shell />
      <Outline boxes={OFFICE_OUTLINE} />
      {/* Groupes de climatisation en toiture */}
      <Merged boxes={[{ c: [7.4, 12.75, -2.4], s: [1.7, 1.2, 1.1] }, { c: [7.4, 12.75, -0.6], s: [1.7, 1.2, 1.1] }]} material={m.grille} />
    </group>
  );
}

function Interiors() {
  const { m } = useMats();
  return (
    <group>
      <Merged boxes={FURNITURE_WHITE} material={m.mobilier} />
      <Merged boxes={FURNITURE_DARK} material={m.noir} />
      <Merged boxes={FURNITURE_FABRIC} material={m.tissu} />
    </group>
  );
}

function Landscape() {
  const { m } = useMats();
  return (
    <group>
      <Merged boxes={PLOT_WALLS} material={m.enduitSable} />
      <Merged boxes={RAILINGS} material={m.alu} cast={false} />
      <Merged boxes={HEDGES} material={m.haie} tile={1} />
      <Palm position={[-12.4, 0, -4.4]} height={8.4} seed={11} />
      <Palm position={[-2.3, 0, -4.6]} height={6.8} seed={23} />
      <Palm position={[11.6, 0, -5.4]} height={8.2} seed={41} />
      <Palm position={[-26, 0, 15.2]} height={7} seed={131} />
      <Palm position={[26, 0, 15.2]} height={7.4} seed={137} />
      <Palm position={[1.9, 0, -5.6]} height={7.2} seed={57} />
    </group>
  );
}

export function Site() {
  return (
    <group>
      <Ground />
      <Pool />
      <Villa />
      <Office />
      <Interiors />
      <Landscape />
      <Neighbourhood />
    </group>
  );
}
