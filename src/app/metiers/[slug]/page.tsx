import type { Metadata } from "next";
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
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: metier.name,
      itemListElement: metier.prestations.map((p) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: p.title, description: p.text } })),
    },
  };

  return (
    <>
      <section data-stage={`metier:${metier.slug}`} className="stage-hero border-b border-beton-3 lg:pb-28 lg:pt-36 lg:flex lg:min-h-svh lg:flex-col lg:justify-center">
        <div className="container-site" data-fade>
          <div className="max-w-2xl lg:max-w-[50%]">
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
        </div>
      </section>

      <section aria-labelledby="prestations-titre" data-stage="left" data-tiles="1" data-focus={metier.slug} className="stage-block">
        <div className="container-site">
          <div className="lg:ml-auto lg:max-w-[56%]">
            <SectionHead id="prestations-titre" title="Ce que nous installons" className="deck-head" />
            <ul className="deck mt-14 grid gap-4 sm:grid-cols-2">
              {metier.prestations.map((p) => (
                <li key={p.title} className="plate lit deck-card p-7">
                  <span className="block h-px w-10 bg-ambre" aria-hidden="true" />
                  <h3 className="text-heading mt-6">{p.title}</h3>
                  <p className="mt-2 text-encre-2">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="domaines-titre" data-stage="right" className="stage-block">
        <div className="container-site">
          <div className="lg:max-w-[52%]">
            <SectionHead id="domaines-titre" title="En villa comme en bureaux" className="deck-head" />
            <div className="deck mt-12">
              {domains.map((d) => (
                <article key={d.key} className="lit deck-card border-t border-encre/20 py-8">
                  <h3 className="text-heading">{d.title}</h3>
                  <p className="mt-3 max-w-lg text-encre-2">{d.text}</p>
                </article>
              ))}
            </div>
            <h2 id="faq-titre" className="deck-head text-heading mt-16 text-ambre">
              Questions fréquentes
            </h2>
            <dl className="deck mt-6 border-t border-beton-3">
              {metier.faq.map((f) => (
                <div key={f.q} className="lit deck-card border-b border-beton-3 py-7">
                  <dt className="text-heading">{f.q}</dt>
                  <dd className="mt-3 max-w-2xl text-encre-2">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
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
