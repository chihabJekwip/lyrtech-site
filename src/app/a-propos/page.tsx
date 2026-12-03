import type { Metadata } from "next";
import Image from "next/image";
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
        aside={
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beton-2">
            <Image
              src="/renders/maquette.webp"
              alt="Rendu 3D d'une villa et d'un immeuble de bureaux, avec leurs réseaux électriques, informatiques, audiovisuels et solaires"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        }
      />

      <section aria-labelledby="bref-titre" className="bg-beton">
        <div className="container-site grid gap-x-16 gap-y-12 py-28 md:py-36 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHead
              id="bref-titre"
              title="Lyrtech en bref"
              intro="Une société installée à Dar Bouazza, qui intervient sur les chantiers de villas, de bureaux et de commerces."
            />
          </div>
          <dl className="border-t border-beton-3 lg:col-span-7">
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
