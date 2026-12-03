import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/*
 * Géométries de la maquette. Les UV suivent les dimensions réelles (en mètres, avec la position
 * dans le monde) : une même texture garde la même échelle sur tous les murs, sans raccord visible.
 */

export interface Box {
  /** Centre */
  c: [number, number, number];
  /** Dimensions */
  s: [number, number, number];
}

/** Boîte aux UV « monde » : une répétition de texture tous les `tile` mètres */
export function worldBox({ c, s }: Box, tile = 1) {
  const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + c[0];
    const y = pos.getY(i) + c[1];
    const z = pos.getZ(i) + c[2];
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    let u: number;
    let v: number;
    if (nx > 0.5) {
      u = z;
      v = y;
    } else if (ny > 0.5) {
      u = x;
      v = z;
    } else {
      u = x;
      v = y;
    }
    uv.setXY(i, u / tile, v / tile);
  }
  g.translate(c[0], c[1], c[2]);
  return g;
}

/** Fusionne plusieurs boîtes en une seule géométrie (un seul appel de rendu) */
export function mergedBoxes(boxes: Box[], tile = 1) {
  const parts = boxes.filter((b) => b.s[0] > 1e-3 && b.s[1] > 1e-3 && b.s[2] > 1e-3).map((b) => worldBox(b, tile));
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}

export interface Opening {
  /** Bornes le long du mur */
  a0: number;
  a1: number;
  /** Bornes en hauteur */
  y0: number;
  y1: number;
}

/**
 * Découpe un mur plein autour de ses ouvertures.
 * axis "x" : mur parallèle à l'axe X, centré en profondeur sur `at` (z) ; "z" : parallèle à Z, centré sur `at` (x).
 */
export function wallBoxes(axis: "x" | "z", at: number, a0: number, a1: number, y0: number, y1: number, thickness: number, openings: Opening[] = []): Box[] {
  const rects: { a0: number; a1: number; y0: number; y1: number }[] = [];
  const sorted = [...openings].sort((p, q) => p.a0 - q.a0);
  let cursor = a0;
  for (const o of sorted) {
    if (o.a0 > cursor) rects.push({ a0: cursor, a1: o.a0, y0, y1 });
    if (o.y0 > y0) rects.push({ a0: o.a0, a1: o.a1, y0, y1: o.y0 });
    if (o.y1 < y1) rects.push({ a0: o.a0, a1: o.a1, y0: o.y1, y1 });
    cursor = Math.max(cursor, o.a1);
  }
  if (cursor < a1) rects.push({ a0: cursor, a1, y0, y1 });
  return rects.map((r) => {
    const ca = (r.a0 + r.a1) / 2;
    const cy = (r.y0 + r.y1) / 2;
    const la = r.a1 - r.a0;
    const ly = r.y1 - r.y0;
    return axis === "x" ? { c: [ca, cy, at], s: [la, ly, thickness] } : { c: [at, cy, ca], s: [thickness, ly, la] };
  });
}

/** Dormant d'une baie : quatre profilés autour de l'ouverture, plus des meneaux verticaux */
export function frameBoxes(axis: "x" | "z", at: number, o: Opening, mullions = 0, profile = 0.06, depth = 0.08): Box[] {
  const boxes: Box[] = [];
  const la = o.a1 - o.a0;
  const ly = o.y1 - o.y0;
  const ca = (o.a0 + o.a1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  const put = (a: number, y: number, sa: number, sy: number) =>
    boxes.push(axis === "x" ? { c: [a, y, at], s: [sa, sy, depth] } : { c: [at, y, a], s: [depth, sy, sa] });
  put(ca, o.y1 - profile / 2, la, profile);
  put(ca, o.y0 + profile / 2, la, profile);
  put(o.a0 + profile / 2, cy, profile, ly);
  put(o.a1 - profile / 2, cy, profile, ly);
  for (let i = 1; i <= mullions; i++) put(o.a0 + (la * i) / (mullions + 1), cy, profile * 0.8, ly);
  return boxes;
}

/** Vitrage d'une baie (plan mince, au nu intérieur du dormant) */
export function glassBox(axis: "x" | "z", at: number, o: Opening): Box {
  const ca = (o.a0 + o.a1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  return axis === "x" ? { c: [ca, cy, at], s: [o.a1 - o.a0, o.y1 - o.y0, 0.02] } : { c: [at, cy, ca], s: [0.02, o.y1 - o.y0, o.a1 - o.a0] };
}

/** Plan horizontal aux UV « monde » */
export function groundPlane(x0: number, z0: number, x1: number, z1: number, tile: number) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tile, -pos.getZ(i) / tile);
  return g;
}

/** Arêtes d'un volume, pour la vue « rayons X » */
export function outline(boxes: Box[]) {
  const parts = boxes.map(({ c, s }) => {
    const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(s[0], s[1], s[2]));
    e.translate(c[0], c[1], c[2]);
    return e;
  });
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}
