import Link from "next/link";
import type { CSSProperties } from "react";
import { ProjectCard } from "@/components/realisations/ProjectCard";
import { SectionHead } from "@/components/ui/Section";
import { TradeCard } from "@/components/ui/TradeCard";
import { engagements, methode, metiers, projects, type MetierSlug } from "@/content/site";

/*
 * Chaque bloc laisse voir la scène 3D : `data-stage` dit de quel côté l'ampoule se place,
 * et le contenu occupe l'autre moitié. Les éléments `.lit` s'éclairent en entrant dans l'écran.
 */

/** Engagements : quatre plaques éclairées par l'ampoule, à droite */
export function EngagementsSection() {
  return (
    <section aria-labelledby="engagements-titre" data-stage="right" className="stage-block">
      <div className="container-site">
        <div className="lg:max-w-[56%]">
          <SectionHead id="engagements-titre" title="Ce à quoi nous nous engageons." className="deck-head" />
          <ul className="deck mt-14 grid gap-4 sm:grid-cols-2">
            {engagements.map((e) => (
              <li key={e.title} className="plate lit p-7">
                <span className="block h-px w-10 bg-ambre" aria-hidden="true" />
                <h3 className="text-heading mt-6">{e.title}</h3>
                <p className="mt-2 text-encre-2">{e.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Métiers : l'ampoule passe à gauche avec ses plaques, les cartes sont à droite et lui répondent au survol */
export function MetiersSection({ exclude }: { exclude?: MetierSlug }) {
  const list = exclude ? metiers.filter((m) => m.slug !== exclude) : metiers;
  return (
    <section id="metiers" aria-labelledby="metiers-titre" data-stage="left" data-tiles="1" className="stage-block scroll-mt-18">
      <div className="container-site">
        <div className="lg:ml-auto lg:max-w-[56%]">
          <SectionHead
            className="deck-head"
            id="metiers-titre"
            title={exclude ? "Les autres métiers de Lyrtech" : "Quatre métiers, une seule installation."}
            intro={
              exclude
                ? undefined
                : "Une seule équipe pour l'énergie, les réseaux, le son et l'image, le solaire et la domotique. Les corps d'état se parlent dès la conception, et vous n'avez qu'un interlocuteur."
            }
          />
          <ul className="deck mt-14 grid gap-4 sm:grid-cols-2">
            {list.map((m) => (
              <li key={m.slug} className="lit">
                <TradeCard metier={m} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Méthode : les étapes se suivent le long d'un câble qui se met sous tension au défilement */
export function MethodeSection() {
  return (
    <section aria-labelledby="methode-titre" data-stage="right" className="stage-block">
      <div className="container-site">
        <div className="lg:max-w-[52%]">
          <SectionHead
            className="deck-head"
            id="methode-titre"
            title="De la visite à la mise en service."
            intro="Une méthode claire, les mêmes interlocuteurs du début à la fin, et un dossier complet à la livraison."
          />
          <ol className="wire deck mt-14">
            {methode.map((s, i) => (
              <li key={s.title} className="wire-step lit" style={{ "--i": i } as CSSProperties}>
                <span className="wire-node" aria-hidden="true" />
                <span className="text-[0.9rem] tabular-nums text-ambre">Étape {i + 1}</span>
                <h3 className="text-heading mt-1.5">{s.title}</h3>
                <p className="mt-2 max-w-md text-encre-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function ProjectsTeaser() {
  if (projects.length === 0) return null;
  return (
    <section aria-labelledby="realisations-titre" data-stage="off" className="bg-beton">
      <div className="container-site py-28 md:py-36">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionHead
            id="realisations-titre"
            title="Réalisations"
            intro="Villas, bureaux, commerces : un aperçu des installations livrées par nos équipes."
          />
          <Link href="/realisations" className="link-line font-medium">
            Voir toutes les réalisations
          </Link>
        </div>
        <ul className="mt-16 grid gap-x-10 gap-y-16 md:grid-cols-3">
          {projects.slice(0, 3).map((p) => (
            <li key={p.slug}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
