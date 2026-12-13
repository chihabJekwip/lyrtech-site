import type { Metadata } from "next";
import { company } from "@/content/site";
import type { Faq } from "@/content/types";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Métadonnées et données structurées communes aux pages publiques.
 * Les métadonnées d'un segment remplacent celles du layout clé par clé (fusion superficielle) :
 * chaque page reçoit donc un openGraph complet, sinon type, locale et siteName disparaîtraient.
 */

export const ORG_ID = "/#organization";

/** Image de partage commune (src/app/opengraph-image.png) : déclarée explicitement, car un openGraph de page remplace celui hérité */
export const ogImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Logo Lyrtech : électricité, réseaux, audiovisuel, solaire et domotique",
};

export function absoluteUrl(path: string) {
  return `${getSiteUrl()}${path === "/" ? "" : path}`;
}

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  index?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, locale: "fr_MA", siteName: company.name, title: `${title} | ${company.name}`, description, url: path, images: [ogImage] },
    twitter: { card: "summary_large_image", title: `${title} | ${company.name}`, description, images: [ogImage.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

export interface Crumb {
  label: string;
  href?: string;
}

/** Fil d'Ariane en données structurées : Accueil, puis les éléments donnés ; le dernier est la page courante */
export function breadcrumbLd(items: Crumb[], currentPath: string) {
  const list = [{ label: "Accueil", href: "/" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      item: absoluteUrl(item.href ?? currentPath),
    })),
  };
}

export function faqLd(faq: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: stripLinks(f.a) } })),
  };
}

const areaServed = { "@type": "Country", name: "Maroc" };

export function serviceLd({
  name,
  description,
  path,
  serviceType,
  offers,
}: {
  name: string;
  description: string;
  path: string;
  serviceType: string;
  offers?: { name: string; description: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    serviceType,
    url: absoluteUrl(path),
    provider: { "@id": absoluteUrl(ORG_ID) },
    areaServed,
    ...(offers?.length
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name,
            itemListElement: offers.map((o) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: o.name, description: o.description } })),
          },
        }
      : {}),
  };
}

export function articleLd({
  headline,
  description,
  path,
  published,
  updated,
}: {
  headline: string;
  description: string;
  path: string;
  published: string;
  updated: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    inLanguage: "fr-MA",
    datePublished: published,
    dateModified: updated,
    mainEntityOfPage: absoluteUrl(path),
    image: absoluteUrl("/opengraph-image.png"),
    author: { "@id": absoluteUrl(ORG_ID) },
    publisher: { "@id": absoluteUrl(ORG_ID) },
  };
}

/** Société : Organization, sans adresse publique (Lyrtech intervient partout au Maroc) */
export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absoluteUrl(ORG_ID),
    name: company.name,
    legalName: company.legalName,
    description: company.description,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon-512.png"),
    image: absoluteUrl("/opengraph-image.png"),
    foundingDate: company.foundingYear,
    telephone: company.phoneE164,
    email: company.email,
    areaServed,
    knowsAbout: ["Courant fort", "Courant faible", "Audiovisuel", "Solaire photovoltaïque", "Domotique", "Gestion technique du bâtiment"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: company.phoneE164,
      email: company.email,
      areaServed: "MA",
      availableLanguage: ["fr"],
    },
    sameAs: [company.facebookUrl],
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: company.name,
    url: absoluteUrl("/"),
    inLanguage: "fr-MA",
    publisher: { "@id": absoluteUrl(ORG_ID) },
  };
}

/** Retire la syntaxe [ancre](/chemin) d'un texte enrichi */
export function stripLinks(text: string) {
  return text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
}
