import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactCta } from "@/components/home/ContactCta";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/Button";
import { MetierIcon } from "@/components/ui/MetierIcon";
import { Breadcrumb } from "@/components/ui/PageHero";
import { getPage, kindLabel, pillarPath, slugsUnder } from "@/content/pages";
import { company, getMetier } from "@/content/site";
import type { ContentPage } from "@/content/types";
import { articleLd, breadcrumbLd, faqLd, pageMetadata, serviceLd } from "@/lib/seo";
import { Blocks } from "./Blocks";
import { RichText } from "./RichText";

/*
 * Gabarit des pages filles (prestations), des guides de prix et des guides techniques.
 * En-tête ouvert sur la scène 3D (la plaque du métier passe devant l'ampoule), puis l'article sur fond plein
 * pour la lecture : sommaire, sections, questions fréquentes, pages du même cocon, appel à l'action.
 */

export function contentParams(folder: string) {
  return slugsUnder(folder).map((slug) => ({ slug }));
}

export function contentMetadata(path: string): Metadata {
  const page = getPage(path);
  if (!page) return {};
  return pageMetadata({
    title: page.seo.title,
    description: page.seo.description,
    path: page.path,
    type: page.kind === "prestation" ? "website" : "article",
  });
}

const dateFormat = new Intl.DateTimeFormat("fr-MA", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function ContentArticle({ path }: { path: string }) {
  const page = getPage(path);
  if (!page) notFound();
  const metier = getMetier(page.cocon);
  if (!metier) notFound();
  const pillar = pillarPath(metier.slug);
  const crumbs = [{ label: metier.name, href: pillar }, { label: page.name }];
  const quoteHref = `/contact?metier=${metier.slug}`;
  const related = page.related.map((p) => getPage(p)).filter((p): p is ContentPage => !!p);
  const toc = [...page.sections.map((s) => ({ id: s.id, title: s.title })), ...(page.faq.length ? [{ id: "faq", title: "Questions fréquentes" }] : [])];

  const ld: object[] = [breadcrumbLd(crumbs, page.path)];
  if (page.kind === "prestation")
    ld.push(serviceLd({ name: page.h1, description: page.seo.description, path: page.path, serviceType: page.serviceType ?? page.name }));
  else ld.push(articleLd({ headline: page.h1, description: page.seo.description, path: page.path, published: page.published, updated: page.updated }));
  if (page.faq.length) ld.push(faqLd(page.faq));

  return (
    <>
      <section data-stage={`metier:${metier.slug}`} className="stage-hero border-b border-beton-3 lg:flex lg:min-h-[86svh] lg:flex-col lg:justify-center lg:pb-24 lg:pt-36">
        <div className="container-site">
          <div className="max-w-2xl lg:max-w-[54%]">
            <Breadcrumb items={crumbs} />
            <p className="mt-10 flex items-center gap-3 font-medium">
              <span className="h-[2px] w-7 bg-ambre" aria-hidden="true" />
              {page.kind === "prestation" ? metier.name : `${kindLabel[page.kind]} · ${metier.name}`}
            </p>
            <p className="mt-2 text-[0.95rem] text-encre-2">Pour : {page.audience.charAt(0).toLowerCase() + page.audience.slice(1)}</p>
            <h1 className="text-title mt-5">{page.h1}</h1>
            <p className="text-lead mt-7 text-encre-2">{page.lead}</p>
            {page.kind !== "prestation" ? (
              <p className="mt-5 text-sm text-encre-2">
                Mis à jour le <time dateTime={page.updated}>{dateFormat.format(new Date(page.updated))}</time>
              </p>
            ) : null}
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink href={quoteHref}>{page.kind === "guide" ? "Parler de votre projet" : "Demander un devis"}</ButtonLink>
              <ButtonLink href={company.phoneHref} variant="outline">
                Appeler le {company.phoneDisplay}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section data-stage="off" aria-label="Contenu de la page" className="bg-beton">
        <div className="container-site grid gap-x-12 gap-y-10 py-16 md:py-24 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              <details className="toc border-y border-beton-3 py-4 lg:hidden">
                <summary className="cursor-pointer font-medium">Sur cette page</summary>
                <TocList toc={toc} />
              </details>
              <nav aria-label="Sur cette page" className="hidden lg:block">
                <p className="text-label text-encre-2">Sur cette page</p>
                <TocList toc={toc} />
              </nav>
              <Link href={pillar} className="plate group mt-10 hidden p-5 lg:block">
                <MetierIcon slug={metier.slug} className="size-8 text-ambre" />
                <span className="mt-4 block text-sm text-encre-2">Le métier</span>
                <span className="block font-medium">{metier.name}</span>
                <span className="link-line mt-3 inline-block text-sm">Toutes les prestations</span>
              </Link>
            </div>
          </aside>

          <article className="prose-site min-w-0 lg:col-span-8 lg:col-start-5">
            {page.essentials?.length ? (
              <div className="prose-essentials">
                <p className="text-label text-ambre">L&apos;essentiel</p>
                <ul>
                  {page.essentials.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {page.sections.map((s) => (
              <section key={s.id} aria-labelledby={s.id}>
                <h2 id={s.id}>{s.title}</h2>
                <Blocks blocks={s.blocks} />
              </section>
            ))}
            {page.faq.length ? (
              <section aria-labelledby="faq">
                <h2 id="faq">Questions fréquentes</h2>
                <dl className="prose-faq">
                  {page.faq.map((f) => (
                    <div key={f.q}>
                      <dt>{f.q}</dt>
                      <dd>
                        <RichText text={f.a} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </article>
        </div>
      </section>

      <section data-stage="off" aria-labelledby="cocon-titre" className="border-t border-beton-3 bg-beton-2">
        <div className="container-site py-16 md:py-24">
          <h2 id="cocon-titre" className="text-heading text-ambre">
            Dans le même métier
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <li>
              <Link href={pillar} className="plate flex h-full flex-col p-6">
                <span className="text-sm text-encre-2">Page métier</span>
                <span className="text-heading mt-2">{metier.name}</span>
                <span className="mt-2 text-encre-2">{metier.summary}</span>
              </Link>
            </li>
            {related.map((r) => (
              <li key={r.path}>
                <Link href={r.path} className="plate flex h-full flex-col p-6">
                  <span className="text-sm text-encre-2">{r.cocon === page.cocon ? kindLabel[r.kind] : `${getMetier(r.cocon)?.name} · ${kindLabel[r.kind]}`}</span>
                  <span className="text-heading mt-2">{r.name}</span>
                  <span className="mt-2 text-encre-2">{r.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactCta quoteHref={quoteHref} />
      <JsonLd data={ld} />
    </>
  );
}

function TocList({ toc }: { toc: { id: string; title: string }[] }) {
  return (
    <ol className="mt-3 grid gap-2 text-[0.95rem]">
      {toc.map((t) => (
        <li key={t.id}>
          <a href={`#${t.id}`} className="block py-0.5 text-encre-2 hover:text-encre">
            {t.title}
          </a>
        </li>
      ))}
    </ol>
  );
}
