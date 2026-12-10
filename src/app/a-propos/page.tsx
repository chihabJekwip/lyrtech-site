import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { MethodeSection, MetiersSection } from "@/components/home/Sections";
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
  { label: "Zone d'intervention", value: company.serviceArea },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumb="À propos"
        title="Un seul interlocuteur pour tous les réseaux du bâtiment."
        intro="Lyrtech SARL réunit le courant fort, le courant faible, l'audiovisuel, le solaire et la domotique. La même équipe suit votre projet, de la première visite à la mise en service."
      />

      <section aria-labelledby="bref-titre" data-stage="right" className="stage-block">
        <div className="container-site grid gap-y-12 lg:max-w-none">
          <div className="lg:max-w-[56%]">
            <SectionHead
              id="bref-titre"
              title="Lyrtech en bref"
              intro="Une société installée à Dar Bouazza, qui intervient sur les chantiers de villas, de bureaux et de commerces."
            />
          </div>
          <dl className="border-t border-beton-3 lg:max-w-[56%]">
            {facts.map((f) => (
              <div key={f.label} className="grid gap-1 border-b border-beton-3 py-5 sm:grid-cols-[12rem_1fr] sm:gap-8">
                <dt className="text-encre-2">{f.label}</dt>
                <dd className="font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <MethodeSection />
      <MetiersSection />
      <ContactCta />
    </>
  );
}
