/**
 * Registre des pages filles et des guides, et plan du maillage interne.
 *
 * Arborescence :
 * - piliers : /metiers/<métier>
 * - pages filles et guides de prix : /<métier>/<page> (ex. /courant-fort/tgbt-distribution)
 * - guides techniques : /guides/<guide> (rattachés à un cocon par `cocon`)
 * Les dossiers nus (/courant-fort, /solaire…) redirigent vers leur pilier (voir next.config.ts).
 */
import type { ContentPage, MetierSlug } from "../types.ts";
import { audiovisuelPages } from "./audiovisuel.ts";
import { courantFaiblePages } from "./courant-faible.ts";
import { courantFortPages } from "./courant-fort.ts";
import { domotiquePages } from "./domotique.ts";
import { solairePages } from "./solaire.ts";
import { withTypo } from "../typo.ts";

export const contentPages: ContentPage[] = withTypo([...courantFortPages, ...courantFaiblePages, ...audiovisuelPages, ...solairePages, ...domotiquePages]);

export const pillarPath = (slug: MetierSlug) => `/metiers/${slug}`;

export function getPage(path: string) {
  return contentPages.find((p) => p.path === path);
}

/** Pages d'un cocon, dans l'ordre : prestations, guides de prix, guides */
export function pagesOfCocon(slug: MetierSlug) {
  const order = { prestation: 0, "guide-prix": 1, guide: 2 } as const;
  return contentPages.filter((p) => p.cocon === slug).sort((a, b) => order[a.kind] - order[b.kind]);
}

/** Pages servies par un dossier de route (ex. "/courant-fort" ou "/guides") : renvoie les segments finaux */
export function slugsUnder(folder: string) {
  return contentPages.filter((p) => p.path.startsWith(`${folder}/`)).map((p) => p.path.slice(folder.length + 1));
}

/** Les guides (techniques et de prix), pour la page /guides */
export const guidePages = contentPages.filter((p) => p.kind !== "prestation");

export const kindLabel: Record<ContentPage["kind"], string> = {
  prestation: "Prestation",
  "guide-prix": "Guide de prix",
  guide: "Guide",
};
