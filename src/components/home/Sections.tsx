import Link from "next/link";
import type { CSSProperties } from "react";
import { ProjectCard } from "@/components/realisations/ProjectCard";
import { SectionHead } from "@/components/ui/Section";
import { TradeCard } from "@/components/ui/TradeCard";
import { guidePages } from "@/content/pages";
import { engagements, methode, metiers, projects, type MetierSlug } from "@/content/site";

/*
 * Chaque bloc laisse voir la scène 3D : `data-stage` dit de quel côté l'ampoule se place,
 * et le contenu occupe l'autre moitié. Les éléments `.lit` s'éclairent en entrant dans l'écran.
 */

/** Engagements : plaques éclairées par l'ampoule, à droite */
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
            title={exclude ? "Les autres métiers de Lyrtech" : "Cinq métiers, une seule installation."}
            intro={
              exclude
                ? undefined
                : "Courant fort, courant faible, audiovisuel, solaire et domotique partagent les mêmes gaines, les mêmes tableaux et les mêmes locaux techniques. Confiés à une seule équipe, ils sont coordonnés dès l'étude et vous n'avez qu'un interlocuteur."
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
            intro="Les mêmes interlocuteurs du relevé à la réception, des essais consignés et un dossier complet à la livraison."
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

/** Les deux publics de Lyrtech : chacun trouve d'emblée les métiers qui le concernent */
export function PublicsSection() {
  const groups = [
    {
      title: "Maîtres d'ouvrage, bureaux d'études et entreprises",
      text: "Lots électricité et courant faible de bâtiments tertiaires, industriels et résidentiels collectifs : exécution sur plans, coordination avec les autres corps d'état, essais et dossier des ouvrages exécutés.",
      links: [
        { href: "/metiers/courant-fort", label: "Courant fort : TGBT, distribution, électricité industrielle" },
        { href: "/metiers/courant-faible", label: "Courant faible : câblage, vidéosurveillance, contrôle d'accès" },
        { href: "/domotique/gtb-batiments-tertiaires", label: "GTB des bâtiments tertiaires" },
      ],
    },
    {
      title: "Particuliers et propriétaires de villas",
      text: "Construction ou rénovation : caméras et visiophone, Wi-Fi de toute la maison, panneaux solaires et batterie, domotique, home cinéma et musique dans chaque pièce.",
      links: [
        { href: "/metiers/solaire", label: "Panneaux solaires et batteries" },
        { href: "/metiers/domotique", label: "Domotique de villa" },
        { href: "/courant-faible/installation-camera-surveillance", label: "Caméras de surveillance" },
        { href: "/audiovisuel/home-cinema", label: "Home cinéma et multiroom" },
      ],
    },
  ];
  return (
    <section aria-labelledby="publics-titre" data-stage="right" className="stage-block">
      <div className="container-site">
        <div className="lg:max-w-[54%]">
          <SectionHead
            className="deck-head"
            id="publics-titre"
            title="Pour les professionnels comme pour les particuliers."
          />
          <div className="mt-12">
            {groups.map((g) => (
              <article key={g.title} className="lit border-t border-encre/20 py-8">
                <h3 className="text-heading">{g.title}</h3>
                <p className="mt-3 max-w-xl text-encre-2">{g.text}</p>
                <ul className="mt-5 grid gap-2">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-line font-medium">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Guides de prix et guides techniques mis en avant sur l'accueil */
export function GuidesTeaser() {
  return (
    <section aria-labelledby="guides-titre" data-stage="off" className="border-t border-beton-3 bg-beton">
      <div className="container-site py-24 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionHead
            id="guides-titre"
            title="Guides et budgets"
            intro="Ce qui fait varier le prix d'une installation, et les notions techniques utiles avant de lancer un projet."
          />
          <Link href="/guides" className="link-line font-medium">
            Tous les guides
          </Link>
        </div>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...guidePages].sort((a, b) => Number(a.kind !== "guide-prix") - Number(b.kind !== "guide-prix")).slice(0, 6).map((g) => (
            <li key={g.path}>
              <Link href={g.path} className="plate flex h-full flex-col p-6">
                <span className="text-sm text-encre-2">{metiers.find((m) => m.slug === g.cocon)?.name}</span>
                <span className="text-heading mt-2">{g.name}</span>
                <span className="mt-2 text-encre-2">{g.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
