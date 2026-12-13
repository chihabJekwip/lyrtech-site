import Link from "next/link";
import { ContactCta } from "@/components/home/ContactCta";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";
import { guidePages, kindLabel, pillarPath } from "@/content/pages";
import { metiers } from "@/content/site";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Guides techniques et guides de prix",
  description:
    "Guides Lyrtech : prix d'une installation solaire, de la vidéosurveillance et de la domotique, CFO/CFA, TGBT, règles CNDP de la vidéosurveillance.",
  path: "/guides",
});

/** Sommaire des guides, classés par métier : chaque guide reste rattaché au cocon de son métier */
export default function GuidesPage() {
  const groups = metiers.map((m) => ({ metier: m, guides: guidePages.filter((g) => g.cocon === m.slug) })).filter((g) => g.guides.length);
  return (
    <>
      <PageHero
        crumb="Guides"
        title="Guides techniques et guides de prix"
        intro="Avant de lancer un projet : ce qui fait varier un budget, les notions techniques à connaître et les règles à respecter, métier par métier."
      />
      <section aria-label="Liste des guides" data-stage="off" className="bg-beton">
        <div className="container-site grid gap-16 py-20 md:py-28">
          {groups.map(({ metier, guides }) => (
            <section key={metier.slug} aria-labelledby={`guides-${metier.slug}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-beton-3 pb-4">
                <h2 id={`guides-${metier.slug}`} className="text-heading">
                  {metier.name}
                </h2>
                <Link href={pillarPath(metier.slug)} className="link-line text-[0.95rem]">
                  Le métier {metier.name.toLowerCase()}
                </Link>
              </div>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {guides.map((g) => (
                  <li key={g.path}>
                    <Link href={g.path} className="plate flex h-full flex-col p-6">
                      <span className="text-sm text-encre-2">{kindLabel[g.kind]}</span>
                      <span className="text-heading mt-2">{g.name}</span>
                      <span className="mt-2 text-encre-2">{g.summary}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
      <ContactCta />
      <JsonLd data={breadcrumbLd([{ label: "Guides" }], "/guides")} />
    </>
  );
}
