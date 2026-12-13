/**
 * Types du contenu éditorial.
 *
 * Texte enrichi : dans toutes les chaînes de contenu, `[ancre](/chemin)` devient un lien interne.
 * Les liens sont vérifiés à la compilation des pages (voir src/content/links.ts) : un lien vers une page absente fait échouer le build.
 */

export type MetierSlug = "courant-fort" | "courant-faible" | "audiovisuel" | "solaire" | "domotique";

export interface Faq {
  q: string;
  a: string;
}

export interface Table {
  caption: string;
  head: string[];
  rows: string[][];
}

/** Bloc de contenu : un paragraphe (chaîne), une liste, une liste numérotée, un tableau, un encadré ou un intertitre */
export type Block =
  | string
  | { list: string[] }
  | { ol: string[] }
  | { table: Table }
  | { note: string }
  | { h3: string }
  | { defs: { term: string; text: string }[] };

export interface Section {
  /** Ancre de la section (sommaire) */
  id: string;
  title: string;
  blocks: Block[];
}

export type PageKind = "prestation" | "guide-prix" | "guide";

/** Page fille d'un cocon (prestation), guide de prix ou guide technique */
export interface ContentPage {
  path: string;
  cocon: MetierSlug;
  kind: PageKind;
  /** Libellé court : fil d'Ariane, cartes de maillage */
  name: string;
  /** Une phrase pour les cartes de maillage */
  summary: string;
  /** Mot-clé principal visé (non affiché) */
  keyword: string;
  /** Public visé, affiché sous le titre */
  audience: string;
  seo: { title: string; description: string };
  h1: string;
  /** Réponse directe en tête de page */
  lead: string;
  /** Points clés, affichés en encadré au début de l'article */
  essentials?: string[];
  sections: Section[];
  faq: Faq[];
  /** Pages sœurs mises en avant en fin de page (le pilier est toujours ajouté) */
  related: string[];
  /** Type de service (données structurées Service), pour les prestations */
  serviceType?: string;
  published: string;
  updated: string;
}
