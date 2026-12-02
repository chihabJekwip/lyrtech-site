import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { company } from "@/content/site";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales et protection des données du site Lyrtech.",
  alternates: { canonical: "/mentions-legales" },
};

export default function LegalPage() {
  return (
    <>
      <PageHero crumb="Mentions légales" title="Mentions légales" />
      <section className="bg-sheet">
        <div className="container-site prose-legal py-20 md:py-24">
          <p className="rounded-md bg-white px-4 py-3 text-moss ring-1 ring-forest/15">
            Les éléments entre crochets sont à compléter par Lyrtech, et l&apos;ensemble de la page est à faire valider avant la mise en ligne.
          </p>

          <h2>Éditeur du site</h2>
          <p>
            {company.legalName}, société à responsabilité limitée au capital de [montant] dirhams.
            <br />
            Siège social : {company.address.street}, {company.address.locality}, {company.address.postalCode} {company.address.city},{" "}
            {company.address.countryName}.
            <br />
            RC : [numéro]
            <br />
            ICE : [numéro]
            <br />
            IF : [numéro]
            <br />
            Patente : [numéro]
            <br />
            Téléphone : {company.phoneDisplay}
            <br />
            E-mail : {company.email}
          </p>

          <h2>Directeur de la publication</h2>
          <p>[Nom et fonction]</p>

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
            répondre à votre demande. Elles ne sont ni revendues ni transmises à des tiers, et sont conservées [durée de conservation].
          </p>
          <p>
            Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère
            personnel, vous disposez d&apos;un droit d&apos;accès, de rectification et d&apos;opposition. Pour l&apos;exercer, écrivez à{" "}
            {company.email}. [Numéro de déclaration ou d&apos;autorisation CNDP, le cas échéant.]
          </p>

          <h2>Cookies</h2>
          <p>Ce site n&apos;utilise pas de cookies publicitaires ni de traceurs de mesure d&apos;audience. [À mettre à jour si un outil de statistiques est ajouté.]</p>
        </div>
      </section>
    </>
  );
}
