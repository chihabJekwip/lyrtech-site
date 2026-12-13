import { RichText } from "@/components/content/RichText";
import { ContactCta } from "@/components/home/ContactCta";
import { EngagementsSection, MethodeSection, MetiersSection } from "@/components/home/Sections";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHead } from "@/components/ui/Section";
import { company } from "@/content/site";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "À propos de Lyrtech",
  description:
    "Lyrtech SARL, créée en 2021 : une entreprise de travaux qui réunit courant fort, courant faible, audiovisuel, solaire et domotique, partout au Maroc.",
  path: "/a-propos",
});

const facts = [
  { label: "Raison sociale", value: company.legalName },
  { label: "Création", value: company.foundingYear },
  { label: "Métiers", value: "Courant fort, courant faible, audiovisuel, solaire photovoltaïque, domotique et GTB" },
  {
    label: "Clients",
    value: "Promoteurs et maîtres d'ouvrage, industriels, entreprises, bureaux d'études, entreprises générales et particuliers",
  },
  { label: "Zone d'intervention", value: "Partout au Maroc" },
];

const interfaces = [
  {
    title: "L'électricité alimente tout le reste",
    text: "Le [TGBT et la distribution](/courant-fort/tgbt-distribution) fournissent les départs de la baie informatique, des caméras, de la climatisation et des onduleurs. Mal anticipés, ces départs se découvrent au dernier moment.",
  },
  {
    title: "Les réseaux partagent les mêmes chemins",
    text: "Câblage informatique, vidéosurveillance, contrôle d'accès et interphonie passent dans les mêmes gaines que l'énergie, à bonne distance. Notre [guide CFO/CFA](/guides/cfo-cfa) détaille ce partage.",
  },
  {
    title: "Le solaire se raccorde au tableau",
    text: "Une centrale photovoltaïque s'intègre au tableau existant, avec ses protections et parfois un tableau secouru : c'est un travail d'électricien autant que de solaire.",
  },
  {
    title: "La domotique pilote les circuits",
    text: "Éclairage, volets et climatisation pilotés supposent un tableau et un câblage pensés pour la domotique dès le départ.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumb="À propos"
        title="Une entreprise de travaux pour toute la technique du bâtiment."
        intro={`${company.legalName}, créée en ${company.foundingYear}, réalise le courant fort, le courant faible, l'audiovisuel, le solaire photovoltaïque et la domotique des bâtiments professionnels et des villas. Une même équipe étudie, installe et met en service ces cinq métiers, partout au Maroc.`}
      />

      <section aria-labelledby="bref-titre" data-stage="right" className="stage-block stage-plain">
        <div className="container-site grid gap-y-12 lg:max-w-none">
          <div className="lg:max-w-[56%]">
            <SectionHead
              id="bref-titre"
              title="Lyrtech en bref"
              intro="Une société marocaine de travaux techniques, qui intervient sur les chantiers de bâtiments tertiaires, industriels et résidentiels."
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

      <section aria-labelledby="pourquoi-titre" data-stage="off" className="border-t border-beton-3 bg-beton">
        <div className="container-site py-20 md:py-28">
          <SectionHead
            id="pourquoi-titre"
            title="Pourquoi réunir cinq métiers dans une seule entreprise"
            intro="Sur un chantier, l'électricité, les réseaux, l'audiovisuel, le solaire et la domotique partagent les mêmes tableaux, les mêmes gaines et les mêmes locaux techniques. Confiés à des entreprises différentes, chacune de ces frontières devient une question à arbitrer. Confiés à une seule équipe, ils sont coordonnés dès l'étude."
          />
          <ul className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-2">
            {interfaces.map((i) => (
              <li key={i.title} className="border-t border-beton-3 pt-6">
                <h3 className="text-heading">{i.title}</h3>
                <p className="mt-3 max-w-xl text-encre-2">
                  <RichText text={i.text} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <EngagementsSection />
      <MethodeSection />
      <MetiersSection />
      <ContactCta />
      <JsonLd data={breadcrumbLd([{ label: "À propos" }], "/a-propos")} />
    </>
  );
}
