import type { Metadata } from "next";
import { ContactCta } from "@/components/home/ContactCta";
import { HeroSequence } from "@/components/home/HeroSequence";
import { MethodeSection, MetiersSection, ProjectsTeaser, ProofSection } from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <HeroSequence />
      <ProofSection />
      <MetiersSection />
      <MethodeSection />
      <ProjectsTeaser />
      <ContactCta />
    </>
  );
}
