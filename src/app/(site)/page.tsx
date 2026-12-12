import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { HeroSequence } from "@/components/home/HeroSequence";
import { MethodeSection, MetiersSection, ProjectsTeaser, EngagementsSection } from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <HeroSequence />
      <EngagementsSection />
      <MetiersSection />
      <MethodeSection />
      <ProjectsTeaser />
      <ContactCta />
    </>
  );
}
