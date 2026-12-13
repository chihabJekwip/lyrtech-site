import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactCta } from "@/components/home/ContactCta";
import { ProjectsGrid } from "@/components/realisations/ProjectsGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";
import { projects } from "@/content/site";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

/*
 * Page Réalisations : gabarit prêt, publié seulement quand `projects` (src/content/site.ts) contient de vrais chantiers
 * fournis par Lyrtech avec l'accord des clients. Tant que la liste est vide : 404, hors menu, hors sitemap, non indexée.
 */

export const metadata: Metadata =
  projects.length > 0
    ? pageMetadata({
        title: "Réalisations",
        description:
          "Chantiers d'électricité, de courant faible, d'audiovisuel, de solaire et de domotique réalisés par Lyrtech : type de bâtiment, périmètre, chiffres clés.",
        path: "/realisations",
      })
    : { title: "Réalisations", robots: { index: false, follow: false } };

export default function RealisationsPage() {
  if (projects.length === 0) notFound();
  return (
    <>
      <PageHero
        crumb="Réalisations"
        title="Réalisations"
        intro="Une sélection de chantiers menés par Lyrtech : type de bâtiment, périmètre confié, chiffres clés et métiers mobilisés."
      />
      <section aria-label="Liste des chantiers" data-stage="off" className="bg-beton">
        <div className="container-site py-20 md:py-28">
          <ProjectsGrid projects={projects} />
        </div>
      </section>
      <ContactCta />
      <JsonLd data={breadcrumbLd([{ label: "Réalisations" }], "/realisations")} />
    </>
  );
}
