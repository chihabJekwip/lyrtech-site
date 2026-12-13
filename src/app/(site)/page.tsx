import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { HeroSequence } from "@/components/home/HeroSequence";
import { EngagementsSection, GuidesTeaser, MethodeSection, MetiersSection, ProjectsTeaser, PublicsSection } from "@/components/home/Sections";
import { company } from "@/content/site";
import { ogImage } from "@/lib/seo";

export const metadata: Metadata = {
  description:
    "Courant fort, courant faible, audiovisuel, solaire et domotique : Lyrtech réalise les installations techniques des bâtiments professionnels et des villas, partout au Maroc.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: company.name,
    title: "Lyrtech : électricité, courant faible, audiovisuel, solaire et domotique",
    description: company.description,
    url: "/",
    images: [ogImage],
  },
  twitter: { card: "summary_large_image", images: [ogImage.url] },
};

export default function HomePage() {
  return (
    <>
      <HeroSequence />
      <MetiersSection />
      <PublicsSection />
      <EngagementsSection />
      <MethodeSection />
      <ProjectsTeaser />
      <GuidesTeaser />
      <ContactCta />
    </>
  );
}
