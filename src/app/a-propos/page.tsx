import type { Metadata } from "next";
import { AnnotatedLogo } from "@/components/brand/AnnotatedLogo";
import { ContactCta } from "@/components/home/ContactCta";
import { EngagementsSection, MethodeSection } from "@/components/home/Sections";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHead } from "@/components/ui/Section";
import { company } from "@/content/site";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "Lyrtech SARL, à Dar Bouazza (Casablanca) : un seul interlocuteur pour le courant fort, le courant faible, l'audiovisuel, le solaire et la domotique.",
  alternates: { canonical: "/a-propos" },
};

const facts = [
  { label: "Raison sociale", value: company.legalName },
  { label: "Siège", value: `${company.address.street}, ${company.address.locality}, ${company.address.city}` },
  { label: "Création", value: "[Année de création]" },
  { label: "Équipe", value: "[Nombre de collaborateurs et métiers représentés]" },
  { label: "Zone d'intervention", value: company.serviceArea },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumb="À propos"
        title="Un seul interlocuteur pour tous les réseaux du bâtiment."
        intro="Lyrtech SARL réunit le courant fort, le courant faible, l'audiovisuel, le solaire et la domotique. La même équipe suit votre projet, de la première visite à la mise en service."
        aside={<AnnotatedLogo className="mx-auto w-full max-w-[34rem]" />}
      />

      <EngagementsSection />

      <section aria-labelledby="bref-titre" className="bg-sheet-2">
        <div className="container-site grid gap-12 py-24 md:py-32 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHead
              id="bref-titre"
              title="Lyrtech en bref"
              intro="Une société installée à Dar Bouazza, qui intervient sur les chantiers de villas, de bureaux et de commerces."
            />
          </div>
          <dl className="grid gap-px overflow-hidden rounded-lg bg-forest/15 lg:col-span-7">
            {facts.map((f) => (
              <div key={f.label} className="grid gap-1 bg-sheet px-6 py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="text-moss">{f.label}</dt>
                <dd className="font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <MethodeSection />

      <ContactCta />
    </>
  );
}
