import type { HeroShot } from "@/components/three/HeroScene";

/** Prises de vue fixes de la maquette, rendues par le studio dans /public/renders */
export const heroShots: Record<string, HeroShot> = {
  maquette: { position: [11, 14, 33], target: [-0.6, 3.6, -0.5], p: 5, xray: 0 },

  "domaine-courant-fort-villa": { position: [-0.5, 9.5, 16.5], target: [-7, 2.2, 0.4], p: 5, layers: [1], xray: 1 },
  "domaine-courant-fort-pro": { position: [17, 11.5, 15], target: [5.8, 5.6, -1], p: 5, layers: [1], xray: 1 },
  "domaine-courant-faible-villa": { position: [-0.5, 9.5, 16.5], target: [-7, 2.2, 0.4], p: 5, layers: [2], xray: 1 },
  "domaine-courant-faible-pro": { position: [17, 11.5, 15], target: [5.8, 5.6, -1], p: 5, layers: [2], xray: 1 },
  "domaine-audiovisuel-villa": { position: [-5.2, 3.1, 5.6], target: [-7.2, 1.25, -2.6], p: 5, layers: [3], xray: 1, fov: 42 },
  "domaine-audiovisuel-pro": { position: [12.5, 8.6, 11], target: [7, 7.4, -2.6], p: 5, layers: [3], xray: 1 },
  "domaine-solaire-domotique-villa": { position: [-1, 13.5, 13.5], target: [-7.6, 4, 0], p: 5, layers: [4], xray: 1 },
  "domaine-solaire-domotique-pro": { position: [17, 11.5, 15], target: [5.8, 5.6, -1], p: 5, layers: [1, 2], xray: 1 },

  "projet-1": { position: [-21, 8.5, 21], target: [-7, 2.6, 1], p: 5, xray: 0 },
  "projet-2": { position: [21, 5.5, 23], target: [6, 5.2, -1], p: 5, xray: 0 },
  "projet-3": { position: [1.5, 5.5, 17], target: [-6.5, 2, 2], p: 5, xray: 0 },
  "projet-4": { position: [-3, 19, 21], target: [6, 5.5, -1], p: 5, xray: 0 },
  "projet-5": { position: [-25, 15, -6], target: [-7, 3, 0], p: 5, xray: 0 },
  "projet-6": { position: [15, 2.2, 13], target: [6, 6.5, 0], p: 5, xray: 0, fov: 42 },
};
