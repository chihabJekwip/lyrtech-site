import { ButtonLink } from "@/components/ui/Button";
import { company, whatsappLink } from "@/content/site";

export function ContactCta({ quoteHref = "/contact" }: { quoteHref?: string }) {
  return (
    <section aria-labelledby="contact-titre" data-stage="contact" className="border-t border-beton-3">
      <div className="container-site py-28 md:py-36 lg:flex lg:min-h-[86svh] lg:flex-col lg:justify-center">
        <div className="max-w-xl">
          <h2 id="contact-titre" className="text-title">
            Parlons de votre projet.
          </h2>
          <p className="text-lead mt-6 max-w-xl text-encre-2">
            Décrivez-nous votre bâtiment et vos besoins. Nous organisons une visite technique et vous remettons un devis
            détaillé.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <ButtonLink href={quoteHref}>Demander un devis</ButtonLink>
            <ButtonLink href={company.phoneHref} variant="outline">
              Appeler le {company.phoneDisplay}
            </ButtonLink>
          </div>
        </div>

        <dl className="mt-20 grid gap-x-10 gap-y-8 border-t border-beton-3 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-encre-2">Téléphone</dt>
            <dd className="mt-1.5">
              <a href={company.phoneHref} className="link-line tabular-nums">
                {company.phoneDisplay}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-encre-2">WhatsApp</dt>
            <dd className="mt-1.5">
              <a href={whatsappLink()} className="link-line">
                Écrire sur WhatsApp
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-encre-2">E-mail</dt>
            <dd className="mt-1.5 break-all">
              <a href={`mailto:${company.email}`} className="link-line">
                {company.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-encre-2">Adresse</dt>
            <dd className="mt-1.5">
              {company.address.street}, {company.address.locality}, {company.address.city}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
