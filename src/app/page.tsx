import type { Metadata } from "next";
import { CableRail } from "@/components/home/CableRail";
import { ContactCta } from "@/components/home/ContactCta";
import { HeroSequence } from "@/components/home/HeroSequence";
import { EngagementsSection, MethodeSection, MetiersSection, ProjectsTeaser } from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <HeroSequence />
      <CableRail>
        <EngagementsSection node />
        <MetiersSection node />
        <MethodeSection node />
        <ProjectsTeaser node />
        <ContactCta controlled />
      </CableRail>
    </>
  );
}
