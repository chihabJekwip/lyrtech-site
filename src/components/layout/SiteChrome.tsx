import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileStage } from "@/components/stage/MobileStage";
import { Stage } from "@/components/stage/Stage";
import { company } from "@/content/site";
import { getSiteUrl } from "@/lib/site-url";

function HeaderFallback() {
  return <div className="fixed inset-x-0 top-0 z-50 h-18" aria-hidden="true" />;
}

/** Habillage du site public : scène 3D, en-tête, pied de page et données structurées. L'administration ne l'utilise pas. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const siteUrl = getSiteUrl();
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
    sameAs: [company.facebookUrl],
  };

  return (
    <>
      <Stage />
      <MobileStage />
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
    </>
  );
}
