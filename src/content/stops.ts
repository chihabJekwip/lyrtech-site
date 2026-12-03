/**
 * Calques des appareils posés sur le câble (rendus 3D dans /public/renders/stops).
 * Tailles et points d'ancrage relevés par le studio de rendu (scripts/render_studio.py, mode « device »).
 */

export type CableDir = "down" | "up" | "left" | "right";
export type StopKind = "connecteur" | "disjoncteur" | "prolongateur" | "prise";
export type LayerRole = "base" | "off" | "on" | "slide";

export interface StopSprite {
  width: number;
  height: number;
  layers: { src: string; role: LayerRole }[];
  /** Entrée du câble (en px dans le calque) et sens de parcours en entrant */
  in: { x: number; y: number; dir: CableDir };
  /** Sortie du câble vers la suite du parcours */
  out?: { x: number; y: number; dir: CableDir };
  /** Position du calque mobile hors tension, par rapport à sa place sous tension */
  slide?: { x: number; y: number };
}

export const stopSprites: Record<StopKind, StopSprite> = {
  connecteur: {
    width: 96,
    height: 196,
    layers: [
      { src: "/renders/stops/connecteur-off.webp", role: "off" },
      { src: "/renders/stops/connecteur-on.webp", role: "on" },
    ],
    in: { x: 48, y: 18.1, dir: "down" },
    out: { x: 48, y: 177.9, dir: "down" },
  },
  disjoncteur: {
    width: 150,
    height: 200,
    layers: [
      { src: "/renders/stops/disjoncteur-off.webp", role: "off" },
      { src: "/renders/stops/disjoncteur-on.webp", role: "on" },
    ],
    in: { x: 62.2, y: 22.8, dir: "down" },
    out: { x: 62.2, y: 176.7, dir: "down" },
  },
  prolongateur: {
    width: 96,
    height: 230,
    layers: [
      { src: "/renders/stops/prolongateur-fiche.webp", role: "base" },
      { src: "/renders/stops/prolongateur-socle.webp", role: "slide" },
    ],
    in: { x: 48, y: 20.8, dir: "down" },
    out: { x: 48, y: 209.2, dir: "down" },
    slide: { x: 0, y: 46 },
  },
  prise: {
    width: 330,
    height: 250,
    layers: [
      { src: "/renders/stops/prise-off.webp", role: "off" },
      { src: "/renders/stops/prise-on.webp", role: "on" },
      { src: "/renders/stops/prise-fiche.webp", role: "slide" },
    ],
    in: { x: 43.5, y: 132.8, dir: "right" },
    slide: { x: -76, y: 0 },
  },
};
