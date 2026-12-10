import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCta } from "@/components/home/ContactCta";
import { MethodeSection, MetiersSection } from "@/components/home/Sections";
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
    { key: "villa", title: "Villas et résidences", text: metier.domains.villa },
    { key: "pro", title: "Bureaux et commerces", text: metier.domains.pro },
  ] as const;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: metier.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: metier.seo.title,
    description: metier.seo.description,
    serviceType: metier.name,
    provider: { "@type": "Electrician", name: company.name, telephone: company.phoneE164 },
    areaServed: { "@type": "City", name: "Casablanca" },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: metier.name,
      itemListElement: metier.prestations.map((p) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: p.title, description: p.text } })),
    },
  };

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
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beton-2">
                <Image
                  src={metier.photo.src}
                  alt={metier.photo.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 46vw, 100vw"
                  style={{ objectPosition: metier.photo.position }}
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3 text-sm text-encre-2">Photo d&apos;illustration</figcaption>
            </figure>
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
          <div className="mt-16 grid gap-x-16 md:grid-cols-2">
            {domains.map((d) => (
              <article key={d.key} className="border-t border-encre/20 py-8">
                <h3 className="text-heading">{d.title}</h3>
                <p className="mt-3 max-w-lg text-encre-2">{d.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-titre" className="bg-beton">
        <div className="container-site grid gap-x-16 gap-y-12 py-28 md:py-36 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHead id="faq-titre" title="Questions fréquentes" />
          </div>
          <dl className="border-t border-beton-3 lg:col-span-8">
            {metier.faq.map((f) => (
              <div key={f.q} className="border-b border-beton-3 py-7">
                <dt className="text-heading">{f.q}</dt>
                <dd className="mt-3 max-w-2xl text-encre-2">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <MethodeSection />
      <MetiersSection exclude={metier.slug} />
      <ContactCta quoteHref={quoteHref} />
      {[faqLd, serviceLd].map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      ))}
    </>
  );
}
