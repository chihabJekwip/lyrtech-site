import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { company } from "@/content/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mentions légales",
  description: "Mentions légales du site lyrtech.ma : éditeur, hébergement, propriété intellectuelle et protection des données personnelles.",
  path: "/mentions-legales",
});

export default function LegalPage() {
  return (
    <>
      <PageHero crumb="Mentions légales" title="Mentions légales" />
      <section data-stage="off" className="bg-beton">
        <div className="container-site prose-legal py-20 md:py-24">
          <h2>Éditeur du site</h2>
          <p>
            {company.legalName}, société à responsabilité limitée de droit marocain.
            <br />
            Siège social : {company.address.street}, {company.address.locality}, {company.address.postalCode} {company.address.city},{" "}
            {company.address.countryName}.
            <br />
            Téléphone : {company.phoneDisplay}
            <br />
            E-mail : {company.email}
          </p>

          <h2>Hébergement</h2>
          <p>Vercel Inc. (vercel.com).</p>

          <h2>Propriété intellectuelle</h2>
          <p>
            Le logo, les textes, les illustrations et les animations de ce site appartiennent à {company.legalName}. Toute reproduction sans
            autorisation écrite est interdite.
          </p>

          <h2>Données personnelles</h2>
          <p>
            Les informations envoyées par le formulaire de contact (nom, téléphone, e-mail, ville, description du projet) servent uniquement à
            répondre à votre demande. Elles ne sont ni revendues ni transmises à des tiers, et ne sont conservées que le temps nécessaire au traitement de cette demande.
          </p>
          <p>
            Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère
            personnel, vous disposez d&apos;un droit d&apos;accès, de rectification et d&apos;opposition. Pour l&apos;exercer, écrivez à{" "}
            {company.email}.
          </p>

          <h2>Cookies</h2>
          <p>Ce site n&apos;utilise pas de cookies publicitaires ni de traceurs de mesure d&apos;audience.</p>
        </div>
      </section>
      <JsonLd data={breadcrumbLd([{ label: "Mentions légales" }], "/mentions-legales")} />
    </>
  );
}
