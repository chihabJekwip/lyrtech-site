import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileStage } from "@/components/stage/MobileStage";
import { Stage } from "@/components/stage/Stage";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationLd, websiteLd } from "@/lib/seo";

function HeaderFallback() {
  return <div className="fixed inset-x-0 top-0 z-50 h-18" aria-hidden="true" />;
}

/** Habillage du site public : scène 3D, en-tête, pied de page et données structurées. L'administration ne l'utilise pas. */
export function SiteChrome({ children }: { children: ReactNode }) {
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
      <JsonLd data={[organizationLd(), websiteLd()]} />
    </>
  );
}
