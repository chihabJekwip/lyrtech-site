import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCta } from "@/components/home/ContactCta";
import { MethodeSection, MetiersSection } from "@/components/home/Sections";
import { MetierVisual } from "@/components/metier/MetierVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumb } from "@/components/ui/PageHero";
import { SectionHead } from "@/components/ui/Section";
import { company, getMetier, metiers } from "@/content/site";

export function generateStaticParams() {
  return metiers.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/metiers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const metier = getMetier(slug);
  if (!metier) return {};
  return {
    title: metier.seo.title,
    description: metier.seo.description,
    alternates: { canonical: `/metiers/${metier.slug}` },
    openGraph: { title: `${metier.seo.title} | Lyrtech`, description: metier.seo.description, url: `/metiers/${metier.slug}` },
  };
}

export default async function MetierPage({ params }: PageProps<"/metiers/[slug]">) {
  const { slug } = await params;
  const metier = getMetier(slug);
  if (!metier) notFound();
  const quoteHref = `/contact?metier=${metier.slug}`;
  const domains = [
    { key: "villa", title: "Villas et résidences", text: metier.domains.villa, alt: `Rendu 3D d'une villa, réseau ${metier.name.toLowerCase()} en surbrillance` },
    { key: "pro", title: "Bureaux et commerces", text: metier.domains.pro, alt: `Rendu 3D d'un immeuble de bureaux, réseau ${metier.name.toLowerCase()} en surbrillance` },
  ] as const;

  return (
    <>
      <section className="border-b border-beton-3 bg-beton pb-20 pt-32 md:pb-28 md:pt-36">
        <div className="container-site grid items-center gap-x-14 gap-y-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Breadcrumb items={[{ label: "Métiers", href: "/#metiers" }, { label: metier.name }]} />
            <p className="mt-10 flex items-center gap-3 font-medium">
              <span className="h-[2px] w-7" style={{ backgroundColor: metier.color }} aria-hidden="true" />
              {metier.name}
            </p>
            <h1 className="text-title mt-5">{metier.title}</h1>
            <p className="text-lead mt-7 text-encre-2">{metier.intro}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink href={quoteHref}>Demander un devis</ButtonLink>
              <ButtonLink href={company.phoneHref} variant="outline">
                Appeler le {company.phoneDisplay}
              </ButtonLink>
            </div>
          </div>
          <div className="lg:col-span-6">
            <MetierVisual slug={metier.slug} />
          </div>
        </div>
      </section>

      <section aria-labelledby="prestations-titre" className="bg-beton">
        <div className="container-site py-28 md:py-36">
          <SectionHead id="prestations-titre" title="Ce que nous installons" />
          <ul className="mt-16 grid gap-x-16 md:grid-cols-2">
            {metier.prestations.map((p) => (
              <li key={p.title} className="border-t border-beton-3 py-8">
                <h3 className="text-heading">{p.title}</h3>
                <p className="mt-3 max-w-md text-encre-2">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="domaines-titre" className="bg-beton-2">
        <div className="container-site py-28 md:py-36">
          <SectionHead id="domaines-titre" title="En villa comme en bureaux" />
          <div className="mt-16 grid gap-x-10 gap-y-16 md:grid-cols-2">
            {domains.map((d) => (
              <article key={d.key}>
                <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] bg-beton-3">
                  <Image
                    src={`/renders/domaine-${metier.slug}-${d.key}.webp`}
                    alt={d.alt}
                    fill
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <h3 className="text-heading mt-6">{d.title}</h3>
                <p className="mt-2 max-w-lg text-encre-2">{d.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <MethodeSection />
      <MetiersSection exclude={metier.slug} />
      <ContactCta quoteHref={quoteHref} />
    </>
  );
}
