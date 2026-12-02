import Link from "next/link";
import { LogoPart } from "@/components/brand/LogoPart";
import { ProjectCard } from "@/components/realisations/ProjectCard";
import { RailColumn, SectionHead } from "@/components/ui/Section";
import { TradeCard } from "@/components/ui/TradeCard";
import { engagements, methode, metiers, projects } from "@/content/site";

export function EngagementsSection({ node = false }: { node?: boolean }) {
  return (
    <section aria-labelledby="engagements-titre" className="bg-sheet">
      <div className="container-site py-24 md:py-32">
        <RailColumn rail={node}>
          <SectionHead
            id="engagements-titre"
            node={node}
            title="L'ingénierie, le métier et le service."
            intro="Le cerveau, l'ampoule et les mains de notre logo résument notre façon de travailler : un seul interlocuteur, de l'étude jusqu'après le chantier."
          />
          <ul className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
            {engagements.map((e) => (
              <li key={e.key}>
                <div className="flex h-20 items-end text-forest">
                  <LogoPart part={e.key} className="h-full w-auto" />
                </div>
                <h3 className="text-heading mt-6">{e.title}</h3>
                <p className="mt-3 max-w-sm text-moss">{e.text}</p>
              </li>
            ))}
          </ul>
        </RailColumn>
      </div>
    </section>
  );
}

export function MetiersSection({ node = false }: { node?: boolean }) {
  return (
    <section id="metiers" aria-labelledby="metiers-titre" className="scroll-mt-18 bg-sheet-2">
      <div className="container-site py-24 md:py-32">
        <RailColumn rail={node}>
          <SectionHead
            id="metiers-titre"
            node={node}
            title="Quatre métiers, une seule installation."
            intro="Un même interlocuteur pour l'électricité, les réseaux, l'audiovisuel et l'énergie solaire : les études se coordonnent, les chantiers aussi."
          />
          <ul className="mt-14 grid gap-6 sm:grid-cols-2">
            {metiers.map((m) => (
              <li key={m.slug}>
                <TradeCard metier={m} />
              </li>
            ))}
          </ul>
        </RailColumn>
      </div>
    </section>
  );
}

export function MethodeSection({ node = false }: { node?: boolean }) {
  return (
    <section aria-labelledby="methode-titre" className="on-dark bg-forest text-cloud">
      <div className="container-site py-24 md:py-32">
        <RailColumn rail={node}>
          <SectionHead
            id="methode-titre"
            node={node}
            dark
            title="De la visite à la mise en service."
            intro="Une méthode en cinq étapes, la même pour une villa ou un plateau de bureaux."
          />
          <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {methode.map((step, i) => (
              <li key={step.title} className="relative border-t-2 border-white/15 pt-6">
                <span className="absolute -top-[7px] left-0 size-3 rounded-full bg-lime" aria-hidden="true" />
                <span className="font-semibold tabular-nums text-lime">Étape {i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-mist">{step.text}</p>
              </li>
            ))}
          </ol>
        </RailColumn>
      </div>
    </section>
  );
}

export function ProjectsTeaser({ node = false }: { node?: boolean }) {
  return (
    <section aria-labelledby="realisations-titre" className="bg-sheet">
      <div className="container-site py-24 md:py-32">
        <RailColumn rail={node}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead
              id="realisations-titre"
              node={node}
              title="Réalisations"
              intro="Quelques chantiers récents, en villa comme en bureaux."
            />
            <Link href="/realisations" className="link-line font-medium">
              Voir toutes les réalisations
            </Link>
          </div>
          <ul className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {projects.slice(0, 3).map((p) => (
              <li key={p.slug}>
                <ProjectCard project={p} />
              </li>
            ))}
          </ul>
        </RailColumn>
      </div>
    </section>
  );
}
