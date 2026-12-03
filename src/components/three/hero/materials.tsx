"use client";

import { useTexture } from "@react-three/drei";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { barkTexture, floorTexture, frondTexture, grilleTexture, pvTexture } from "./textures";

const SOURCES = {
  enduit: "/3d/tex/enduit.jpg",
  enduitN: "/3d/tex/enduit_n.jpg",
  beton: "/3d/tex/beton.jpg",
  betonN: "/3d/tex/beton_n.jpg",
  dallage: "/3d/tex/dallage.jpg",
  dallageN: "/3d/tex/dallage_n.jpg",
  asphalte: "/3d/tex/asphalte.jpg",
  asphalteN: "/3d/tex/asphalte_n.jpg",
  mosaique: "/3d/tex/mosaique.jpg",
  gazon: "/3d/tex/gazon.jpg",
  terre: "/3d/tex/terre.jpg",
  haie: "/3d/tex/haie.jpg",
  haieN: "/3d/tex/haie_n.jpg",
  bois: "/3d/tex/bois.jpg",
  boisR: "/3d/tex/bois_r.jpg",
  eauN: "/3d/tex/eau_n.jpg",
} as const;

type Key = keyof typeof SOURCES;

/** Matériau d'enveloppe : son opacité passe de « plein » à « fantôme » en vue rayons X */
export interface Ghost {
  mat: THREE.Material;
  solid: number;
  ghost: number;
}

function build(t: Record<Key, THREE.Texture>, anisotropy: number) {
  const owned: THREE.Texture[] = [];
  /** Copie de texture répétée tous les `meters` mètres (les géométries ont des UV en mètres) */
  const tile = (key: Key, meters: number, color = true) => {
    const tex = t[key].clone();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1 / meters, 1 / meters);
    tex.anisotropy = anisotropy;
    tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    owned.push(tex);
    return tex;
  };
  const ghosts: Ghost[] = [];
  const shell = (p: THREE.MeshStandardMaterialParameters, solid = 1, ghost = 0.16) => {
    const mat = new THREE.MeshStandardMaterial({ ...p, transparent: true, opacity: solid });
    ghosts.push({ mat, solid, ghost });
    return mat;
  };
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const n = (v: number) => new THREE.Vector2(v, v);

  const frond = frondTexture();
  const bark = barkTexture();
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;
  const floor = floorTexture();
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set(1 / 2.4, 1 / 2.4);

  const m = {
    /* Enveloppe (fantôme en vue rayons X) */
    enduit: shell({ color: "#f5f2ec", map: tile("enduit", 3), normalMap: tile("enduitN", 3, false), normalScale: n(0.45), roughness: 0.9 }),
    enduitSable: shell({ color: "#ece1cf", map: tile("enduit", 3), normalMap: tile("enduitN", 3, false), normalScale: n(0.45), roughness: 0.92 }),
    beton: shell({ color: "#f2f1ec", map: tile("beton", 2.5), normalMap: tile("betonN", 2.5, false), normalScale: n(0.5), roughness: 0.86 }),
    verre: shell({ color: "#3c4f5a", roughness: 0.05, metalness: 0.75, envMapIntensity: 1.5 }, 0.93, 0.05),
    allege: shell({ color: "#34444c", roughness: 0.14, metalness: 0.65, envMapIntensity: 1.2 }, 1, 0.08),
    alu: shell({ color: "#363b3a", roughness: 0.36, metalness: 0.72 }, 1, 0.12),
    aluClair: shell({ color: "#c8cdce", roughness: 0.3, metalness: 0.82 }, 1, 0.12),
    bois: shell({ color: "#e3c39c", map: tile("bois", 1.6), roughnessMap: tile("boisR", 1.6, false), roughness: 0.85 }, 1, 0.12),
    margelle: shell({ color: "#ffffff", map: tile("dallage", 4), roughness: 0.8 }, 1, 0.12),

    /* Voisinage (reste opaque en vue rayons X) */
    contexte: std({ color: "#f1eee8", map: tile("enduit", 3), roughness: 0.92 }),
    contexteSable: std({ color: "#e6dccb", map: tile("enduit", 3), roughness: 0.92 }),
    verreContexte: std({ color: "#55666c", roughness: 0.12, metalness: 0.7, envMapIntensity: 1.1 }),

    /* Structure et sols (toujours opaques) */
    dalle: std({ color: "#ebe8e2", map: tile("beton", 3), normalMap: tile("betonN", 3, false), normalScale: n(0.3), roughness: 0.9 }),
    solInterieur: std({ map: floor, roughness: 0.55 }),
    dallage: std({ map: tile("dallage", 4), normalMap: tile("dallageN", 4, false), roughness: 0.82 }),
    gazon: std({ map: tile("gazon", 4.5), roughness: 1 }),
    terre: std({ map: tile("terre", 7), roughness: 1 }),
    asphalte: std({ map: tile("asphalte", 6), normalMap: tile("asphalteN", 6, false), normalScale: n(0.6), roughness: 0.94 }),
    trottoir: std({ color: "#ffffff", map: tile("beton", 2), roughness: 0.92 }),
    marquage: std({ color: "#ecebe6", roughness: 0.75 }),
    mosaique: std({ map: tile("mosaique", 1.5), roughness: 0.3 }),
    eau: std({
      color: "#6fc6d2",
      roughness: 0.02,
      metalness: 0.05,
      normalMap: tile("eauN", 3.5, false),
      normalScale: n(0.22),
      transparent: true,
      opacity: 0.8,
      envMapIntensity: 1.7,
    }),
    haie: std({ map: tile("haie", 1.2), normalMap: tile("haieN", 1.2, false), normalScale: n(0.9), roughness: 1 }),
    palme: std({ map: frond, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }),
    tronc: std({ map: bark, roughness: 0.95 }),

    /* Équipements */
    pv: std({ map: pvTexture(), roughness: 0.16, metalness: 0.35, envMapIntensity: 1.6 }),
    grille: std({ map: grilleTexture(), roughness: 0.55, metalness: 0.45 }),
    tole: std({ color: "#d4d7d3", roughness: 0.48, metalness: 0.35 }),
    noir: std({ color: "#1d2020", roughness: 0.42, metalness: 0.25 }),
    plastique: std({ color: "#efeeea", roughness: 0.42 }),
    mobilier: std({ color: "#f1efea", roughness: 0.6 }),
    tissu: std({ color: "#8d918b", roughness: 0.95 }),
    boisMobilier: std({ color: "#ffffff", map: tile("bois", 1.2), roughness: 0.6 }),
  };

  /* Arêtes de la vue rayons X : invisibles au repos */
  const arete = new THREE.LineBasicMaterial({ color: "#0e2a22", transparent: true, opacity: 0, depthWrite: false });
  ghosts.push({ mat: arete, solid: 0, ghost: 0.42 });

  const dispose = () => {
    Object.values(m).forEach((mat) => mat.dispose());
    arete.dispose();
    owned.forEach((tex) => tex.dispose());
  };
  return { m: { ...m, arete }, ghosts, dispose };
}

export type Mats = ReturnType<typeof build>["m"];
interface MaterialSet {
  m: Mats;
  ghosts: Ghost[];
}

const MaterialsContext = createContext<MaterialSet | null>(null);

export function useMats() {
  const ctx = useContext(MaterialsContext);
  if (!ctx) throw new Error("useMats hors de MaterialsProvider");
  return ctx;
}

export function MaterialsProvider({ children, anisotropy = 8 }: { children: ReactNode; anisotropy?: number }) {
  const textures = useTexture(SOURCES as unknown as Record<Key, string>) as unknown as Record<Key, THREE.Texture>;
  const set = useMemo(() => build(textures, anisotropy), [textures, anisotropy]);
  useEffect(() => () => set.dispose(), [set]);
  const value = useMemo(() => ({ m: set.m, ghosts: set.ghosts }), [set]);
  return <MaterialsContext.Provider value={value}>{children}</MaterialsContext.Provider>;
}

/** Précharge les textures dès l'import du module (avant le montage de la scène) */
export function preloadMaterials() {
  useTexture.preload(Object.values(SOURCES));
}
