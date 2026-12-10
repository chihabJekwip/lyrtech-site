import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Stage } from "@/components/stage/Stage";
import { company } from "@/content/site";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/Archivo-var-latin.woff2",
  variable: "--font-archivo",
  weight: "300 700",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Lyrtech : électricité, réseaux, audiovisuel, solaire et domotique à Casablanca",
    template: "%s | Lyrtech",
  },
  description: company.description,
  applicationName: "Lyrtech",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Lyrtech",
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#06110d",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Electrician",
  name: company.name,
  legalName: company.legalName,
  description: company.description,
  url: siteUrl,
  telephone: company.phoneE164,
  email: company.email,
  image: `${siteUrl}/opengraph-image.png`,
  logo: `${siteUrl}/icon-512.png`,
  address: {
    "@type": "PostalAddress",
    streetAddress: company.address.street,
    addressLocality: company.address.locality,
    addressRegion: company.address.region,
    postalCode: company.address.postalCode,
    addressCountry: company.address.country,
  },
  areaServed: { "@type": "City", name: "Casablanca" },
  sameAs: [company.facebookUrl],
};

function HeaderFallback() {
  return <div className="fixed inset-x-0 top-0 z-50 h-18" aria-hidden="true" />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={archivo.variable}>
      <body className="flex min-h-svh flex-col">
        <Stage />
        <Suspense fallback={<HeaderFallback />}>
          <Header />
        </Suspense>
        <main id="contenu" className="relative z-10 flex-1">
          {children}
        </main>
        <div className="relative z-10">
          <Footer />
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
