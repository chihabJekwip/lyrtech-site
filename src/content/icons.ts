import type { MetierSlug } from "./site";

/** Pictogrammes des métiers, tracés au trait dans un carré de 48 : utilisés dans la page et sur les plaques de la scène 3D */
export const metierIcons: Record<MetierSlug, string[]> = {
  // Éclair
  "courant-fort": ["M27 5 L11 27 H23 L20 43 L37 20 H25 Z"],
  // Réseau : un nœud relié à trois autres
  "courant-faible": ["M24 6 V17", "M24 17 H10 V30", "M24 17 H38 V30", "M24 17 V30", "M6 30 H14 V40 H6 Z", "M20 30 H28 V40 H20 Z", "M34 30 H42 V40 H34 Z", "M20 6 H28"],
  // Écran et ondes sonores
  audiovisuel: ["M5 9 H33 V29 H5 Z", "M13 37 H25", "M19 29 V37", "M38 13 C41 17 41 22 38 26", "M42 9 C47 15 47 24 42 30"],
  // Soleil au-dessus d'un panneau
  solaire: ["M24 4 V8", "M11 9 L14 12", "M37 9 L34 12", "M17 17 A7 7 0 0 1 31 17", "M9 24 H39 L44 42 H4 Z", "M24 24 V42", "M7 33 H41"],
  // Maison et ondes : le bâtiment piloté
  domotique: ["M5 23 L24 7 L43 23", "M10 19 V42 H38 V19", "M18 31 A8.5 8.5 0 0 1 30 31", "M14 27 A14 14 0 0 1 34 27", "M24 35.5 V36"],
};
