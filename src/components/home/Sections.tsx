import Link from "next/link";
import { ProjectCard } from "@/components/realisations/ProjectCard";
import { SectionHead } from "@/components/ui/Section";
import { TradeCard } from "@/components/ui/TradeCard";
import { engagements, methode, metiers, projects, proofs, type MetierSlug } from "@/content/site";

/** Bande de preuves sous le hero : ce qui se vérifie, puis ce à quoi Lyrtech s'engage */
export function ProofSection() {
  return (
    <section aria-labelledby="preuves-titre" className="border-y border-beton-3 bg-beton-2">
      <div className="container-site py-20 md:py-24">
        <h2 id="preuves-titre" className="sr-only">
          Garanties et engagements
        </h2>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {proofs.map((p) => (
            <div key={p.label} className="border-t-2 border-profond pt-5">
              <dt className="font-medium">{p.label}</dt>
              <dd className={`mt-2 ${p.value ? "text-heading" : "text-encre-2"}`}>{p.value || "À fournir"}</dd>
              {p.note ? <dd className="mt-1 text-sm text-encre-2">{p.note}</dd> : null}
            </div>
          ))}
        </dl>
        <ul className="mt-16 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {engagements.map((e) => (
            <li key={e.title}>
              <h3 className="text-heading">{e.title}</h3>
              <p className="mt-2 text-encre-2">{e.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function MetiersSection({ exclude }: { exclude?: MetierSlug }) {
  const list = exclude ? metiers.filter((m) => m.slug !== exclude) : metiers;
  return (
    <section id="metiers" aria-labelledby="metiers-titre" className="scroll-mt-18 bg-beton">
      <div className="container-site py-28 md:py-36">
        <div>
          <SectionHead
            id="metiers-titre"
            title={exclude ? "Les autres métiers de Lyrtech" : "Quatre métiers, une seule installation."}
            intro={
              exclude
                ? undefined
                : "Une seule équipe pour l'énergie, les réseaux, le son et l'image, le solaire et la domotique. Les corps d'état se parlent dès la conception, et vous n'avez qu'un interlocuteur."
            }
          />
          <ul className={`mt-16 grid gap-x-10 gap-y-16 sm:grid-cols-2 ${list.length === 3 ? "lg:grid-cols-3" : ""}`}>
            {list.map((m) => (
              <li key={m.slug}>
                <TradeCard metier={m} sizes={list.length === 3 ? "(min-width: 1024px) 28vw, (min-width: 640px) 50vw, 100vw" : undefined} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function MethodeSection() {
  return (
    <section aria-labelledby="methode-titre" className="bg-profond text-white">
      <div className="container-site py-28 md:py-36">
        <div>
          <SectionHead
            id="methode-titre"
            dark
            title="De la visite à la mise en service."
            intro="Une méthode claire, les mêmes interlocuteurs du début à la fin, et un dossier complet à la livraison."
          />
          <ol className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-5">
            {methode.map((s, i) => (
              <li key={s.title} className="border-t border-white/20 pt-6">
                <span className="text-[0.95rem] tabular-nums text-brume">{i + 1}</span>
                <h3 className="text-heading mt-6 text-white">{s.title}</h3>
                <p className="mt-3 text-brume">{s.text}</p>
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
    <section aria-labelledby="realisations-titre" className="bg-beton">
      <div className="container-site py-28 md:py-36">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <SectionHead
              id="realisations-titre"
              title="Réalisations"
              intro="Villas, bureaux, commerces : un aperçu des installations livrées par nos équipes à Casablanca et dans sa région."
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
      </div>
    </section>
  );
}
