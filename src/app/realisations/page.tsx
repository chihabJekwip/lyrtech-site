import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { ProjectsGrid } from "@/components/realisations/ProjectsGrid";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { projects } from "@/content/site";

export const metadata: Metadata = {
  title: "Réalisations",
  description: "Villas, bureaux et commerces : une sélection de chantiers d'électricité, de réseaux, d'audiovisuel et de solaire réalisés par Lyrtech.",
  alternates: { canonical: "/realisations" },
  robots: projects.length > 0 ? undefined : { index: false, follow: true },
};

export default function RealisationsPage() {
  return (
    <>
      <PageHero
        crumb="Réalisations"
        title="Réalisations"
        intro="Villas, bureaux et commerces : une sélection de chantiers menés par Lyrtech à Casablanca et dans sa région."
      />
      <section aria-label="Liste des chantiers" data-stage="off" className="bg-beton">
        <div className="container-site py-20 md:py-28">
          {projects.length > 0 ? (
            <ProjectsGrid projects={projects} />
          ) : (
            <div className="max-w-2xl border-t border-ambre/70 pt-8">
              <h2 className="text-heading">Fiches de chantier en cours de publication</h2>
              <p className="mt-4 text-encre-2">
                Chaque fiche précisera le type de bâtiment, le périmètre confié à Lyrtech, le lieu, l&apos;année et les
                contraintes du chantier. En attendant, nous vous communiquons nos références sur demande.
              </p>
              <p className="mt-8">
                <ButtonLink href="/contact">Demander nos références</ButtonLink>
              </p>
            </div>
          )}
        </div>
      </section>
      <ContactCta />
    </>
  );
}
