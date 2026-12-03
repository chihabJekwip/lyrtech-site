import type { Metadata } from "next";
import { CableRail } from "@/components/cable/CableRail";
import { ContactCta } from "@/components/home/ContactCta";
import { HeroSequence } from "@/components/home/HeroSequence";
import { MethodeSection, MetiersSection, ProjectsTeaser } from "@/components/home/Sections";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <HeroSequence />
      <CableRail>
        <MetiersSection cable />
        <MethodeSection cable />
        <ProjectsTeaser cable />
        <ContactCta cable />
      </CableRail>
    </>
  );
}
