import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ContactCta } from "@/components/home/ContactCta";
import { MethodeSection } from "@/components/home/Sections";
import { MetierVisual } from "@/components/metier/MetierVisual";
import { ProjectArt } from "@/components/realisations/ProjectArt";
import { BreakerLink } from "@/components/ui/Breaker";
import { Equalizer } from "@/components/ui/Equalizer";
import { Icon } from "@/components/ui/Icon";
import { SectionHead } from "@/components/ui/Section";
import { TradeCard } from "@/components/ui/TradeCard";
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
  const others = metiers.filter((m) => m.slug !== metier.slug);
  const quoteHref = `/contact?metier=${metier.slug}`;

  return (
    <>
      <section className="bg-night pb-20 pt-28 text-cloud md:pb-28 md:pt-32" style={{ "--trade": metier.color } as CSSProperties}>
        <div className="container-site grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <nav aria-label="Fil d'Ariane" className="text-sm text-mist">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-white">
                    Accueil
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/#metiers" className="hover:text-white">
                    Métiers
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-white">
                  {metier.name}
                </li>
              </ol>
            </nav>
            <p className="mt-10 flex items-center gap-3 font-medium text-white">
              <span className="h-[3px] w-9 rounded-full bg-[var(--trade)]" aria-hidden="true" />
              {metier.name}
              {metier.slug === "audiovisuel" ? <Equalizer className="ml-2" /> : null}
            </p>
            <h1 className="text-display mt-5 text-white">{metier.title}</h1>
            <p className="text-lead mt-6 text-mist">{metier.intro}</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <BreakerLink href={quoteHref}>Demander un devis</BreakerLink>
              <a href={company.phoneHref} className="inline-flex items-center gap-2 font-medium text-white hover:text-lime">
                <Icon name="call" className="size-5" />
                {company.phoneDisplay}
              </a>
            </div>
          </div>
          <div className="lg:col-span-7">
            <MetierVisual slug={metier.slug} />
          </div>
        </div>
      </section>

      <section aria-labelledby="prestations-titre" className="bg-sheet">
        <div className="container-site py-24 md:py-32">
          <SectionHead id="prestations-titre" title="Ce que nous installons" />
          <ul className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-2">
            {metier.prestations.map((p) => (
              <li key={p.title} className="flex gap-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-forest text-lime" aria-hidden="true">
                  <Icon name={p.icon} className="size-6" />
                </span>
                <div>
                  <h3 className="text-heading">{p.title}</h3>
                  <p className="mt-2 max-w-md text-moss">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="domaines-titre" className="bg-sheet-2">
        <div className="container-site py-24 md:py-32">
          <SectionHead id="domaines-titre" title="En villa comme en bureaux" />
          <div className="mt-14 grid gap-10 md:grid-cols-2">
            <article>
              <ProjectArt building="villa" metiers={[metier.slug]} className="aspect-[16/9] w-full rounded-lg" />
              <h3 className="text-heading mt-6">Villas et résidences</h3>
              <p className="mt-2 max-w-lg text-moss">{metier.domains.villa}</p>
            </article>
            <article>
              <ProjectArt building="pro" metiers={[metier.slug]} className="aspect-[16/9] w-full rounded-lg" />
              <h3 className="text-heading mt-6">Bureaux et commerces</h3>
              <p className="mt-2 max-w-lg text-moss">{metier.domains.pro}</p>
            </article>
          </div>
        </div>
      </section>

      <MethodeSection />

      <section aria-labelledby="autres-titre" className="bg-sheet">
        <div className="container-site py-24 md:py-32">
          <SectionHead
            id="autres-titre"
            title="Les autres métiers de Lyrtech"
            intro="Un même interlocuteur coordonne toutes les installations de votre bâtiment."
          />
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {others.map((m) => (
              <li key={m.slug}>
                <TradeCard metier={m} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactCta quoteHref={quoteHref} />
    </>
  );
}
