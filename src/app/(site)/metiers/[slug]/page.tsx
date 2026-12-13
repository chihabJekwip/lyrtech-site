import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/content/RichText";
import { ContactCta } from "@/components/home/ContactCta";
import { MethodeSection, MetiersSection } from "@/components/home/Sections";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumb } from "@/components/ui/PageHero";
import { SectionHead } from "@/components/ui/Section";
import { kindLabel, pagesOfCocon, pillarPath } from "@/content/pages";
import { company, getMetier, metiers } from "@/content/site";
import { breadcrumbLd, faqLd, pageMetadata, serviceLd } from "@/lib/seo";

/** Rendu entièrement statique : une adresse inconnue reçoit un vrai 404 au lieu d'une page vide en 200 */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return metiers.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/metiers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const metier = getMetier(slug);
  if (!metier) return {};
  return pageMetadata({ title: metier.seo.title, description: metier.seo.description, path: pillarPath(metier.slug) });
}

/** Page pilier d'un métier : présente le métier aux deux publics et distribue les liens vers toutes ses pages filles */
export default async function MetierPage({ params }: PageProps<"/metiers/[slug]">) {
  const { slug } = await params;
  const metier = getMetier(slug);
  if (!metier) notFound();
  const path = pillarPath(metier.slug);
  const quoteHref = `/contact?metier=${metier.slug}`;
  const children = pagesOfCocon(metier.slug);
  const crumbs = [{ label: metier.name }];

  return (
    <>
      <section data-stage={`metier:${metier.slug}`} className="stage-hero border-b border-beton-3 lg:flex lg:min-h-svh lg:flex-col lg:justify-center lg:pb-28 lg:pt-36">
        <div className="container-site">
          <div className="max-w-2xl lg:max-w-[52%]">
            <Breadcrumb items={crumbs} />
            <p className="mt-10 flex items-center gap-3 font-medium">
              <span className="h-[2px] w-7" style={{ backgroundColor: metier.color }} aria-hidden="true" />
              {metier.name}
            </p>
            <p className="mt-2 text-[0.95rem] text-encre-2">Pour : {metier.audience.charAt(0).toLowerCase() + metier.audience.slice(1)}</p>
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
            <SectionHead id="prestations-titre" title="Ce que nous réalisons" className="deck-head" />
            <ul className="deck mt-14 grid gap-4 sm:grid-cols-2">
              {metier.prestations.map((p) => (
                <li key={p.title} className="lit">
                  {p.href ? (
                    <Link href={p.href} className="plate flex h-full flex-col p-7">
                      <span className="block h-px w-10 bg-ambre" aria-hidden="true" />
                      <h3 className="text-heading mt-6">{p.title}</h3>
                      <p className="mt-2 text-encre-2">{p.text}</p>
                      <span className="link-line mt-6 self-start text-[0.975rem] font-medium">En savoir plus</span>
                    </Link>
                  ) : (
                    <div className="plate h-full p-7">
                      <span className="block h-px w-10 bg-ambre" aria-hidden="true" />
                      <h3 className="text-heading mt-6">{p.title}</h3>
                      <p className="mt-2 text-encre-2">{p.text}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="publics-titre" data-stage="right" className="stage-block">
        <div className="container-site">
          <div className="lg:max-w-[52%]">
            <SectionHead id="publics-titre" title="Pour qui nous travaillons" className="deck-head" />
            <div className="mt-12">
              {metier.publics.map((d) => (
                <article key={d.title} className="lit border-t border-encre/20 py-7">
                  <h3 className="text-heading">{d.title}</h3>
                  <p className="mt-3 max-w-xl text-encre-2">{d.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="approche-titre" data-stage="off" className="border-t border-beton-3 bg-beton">
        <div className="container-site py-20 md:py-28">
          <SectionHead id="approche-titre" title={metier.approach.title} intro={metier.approach.intro} />
          <ul className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {metier.approach.points.map((p) => (
              <li key={p.title} className="border-t border-beton-3 pt-6">
                <h3 className="text-heading">{p.title}</h3>
                <p className="mt-3 text-encre-2">
                  <RichText text={p.text} />
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-16 max-w-3xl border-l-2 border-ambre bg-beton-2 px-6 py-6">
            <h3 className="text-heading">Ce qui vous est remis</h3>
            <ul className="mt-4 grid gap-2 text-encre-2">
              {metier.deliverables.map((d) => (
                <li key={d} className="flex gap-3">
                  <span className="mt-[0.8em] h-[2px] w-3 shrink-0 bg-ambre" aria-hidden="true" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {children.length ? (
        <section aria-labelledby="pages-titre" data-stage="off" className="border-t border-beton-3 bg-beton-2">
          <div className="container-site py-20 md:py-28">
            <SectionHead
              id="pages-titre"
              title={`${metier.name} : nos pages détaillées`}
              intro="Chaque prestation et chaque guide approfondit un sujet : technique, déroulement d'un chantier, budget."
            />
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((c) => (
                <li key={c.path}>
                  <Link href={c.path} className="plate flex h-full flex-col p-6">
                    <span className="text-sm text-encre-2">{kindLabel[c.kind]}</span>
                    <span className="text-heading mt-2">{c.name}</span>
                    <span className="mt-2 text-encre-2">{c.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="faq-titre" data-stage="right" className="stage-block">
        <div className="container-site">
          <div className="lg:max-w-[52%]">
            <SectionHead id="faq-titre" title="Questions fréquentes" className="deck-head" />
            <dl className="mt-10 border-t border-beton-3">
              {metier.faq.map((f) => (
                <div key={f.q} className="lit border-b border-beton-3 py-7">
                  <dt className="text-heading">{f.q}</dt>
                  <dd className="mt-3 max-w-2xl text-encre-2">
                    <RichText text={f.a} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <MethodeSection />
      <MetiersSection exclude={metier.slug} />
      <ContactCta quoteHref={quoteHref} />
      <JsonLd
        data={[
          breadcrumbLd(crumbs, path),
          serviceLd({
            name: metier.name,
            description: metier.seo.description,
            path,
            serviceType: metier.name,
            offers: metier.prestations.map((p) => ({ name: p.title, description: p.text })),
          }),
          faqLd(metier.faq),
        ]}
      />
    </>
  );
}
