import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { ProjectsGrid } from "@/components/realisations/ProjectsGrid";
import { PageHero } from "@/components/ui/PageHero";
import { projects } from "@/content/site";

export const metadata: Metadata = {
  title: "Réalisations",
  description: "Villas, bureaux et commerces : une sélection de chantiers d'électricité, de réseaux, d'audiovisuel et de solaire réalisés par Lyrtech.",
  alternates: { canonical: "/realisations" },
};

export default function RealisationsPage() {
  return (
    <>
      <PageHero
        crumb="Réalisations"
        title="Réalisations"
        intro="Villas, bureaux et commerces : une sélection de chantiers menés par Lyrtech à Casablanca et dans sa région."
      />
      <section aria-label="Liste des chantiers" className="bg-sheet">
        <div className="container-site py-20 md:py-24">
          <ProjectsGrid projects={projects} />
        </div>
      </section>
      <ContactCta />
    </>
  );
}
