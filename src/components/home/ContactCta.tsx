import { BreakerLink } from "@/components/ui/Breaker";
import { Icon } from "@/components/ui/Icon";
import { RailColumn } from "@/components/ui/Section";
import { Socket } from "@/components/ui/Socket";
import { company, whatsappLink } from "@/content/site";

export function ContactCta({
  controlled = false,
  title = "Parlons de votre projet.",
  text = "Décrivez-nous votre bâtiment et vos besoins : nous revenons vers vous pour organiser une visite.",
  quoteHref = "/contact",
}: {
  controlled?: boolean;
  title?: string;
  text?: string;
  quoteHref?: string;
}) {
  return (
    <section aria-labelledby="contact-cta-titre" className="bg-night text-cloud">
      <div className="container-site py-24 md:py-32">
        <RailColumn rail={controlled} className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <Socket controlled={controlled} />
            <h2 id="contact-cta-titre" className="text-title mt-10 text-white">
              {title}
            </h2>
            <p className="text-lead mt-5 max-w-xl text-mist">{text}</p>
            <div className="mt-9">
              <BreakerLink href={quoteHref}>Demander un devis</BreakerLink>
            </div>
          </div>
          <dl className="grid content-end gap-6 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 lg:pb-1">
            <div>
              <dt className="text-sm text-mist">Téléphone</dt>
              <dd className="mt-1">
                <a href={company.phoneHref} className="inline-flex items-center gap-2 text-lg font-medium text-white hover:text-lime">
                  <Icon name="call" className="size-5" />
                  {company.phoneDisplay}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-mist">WhatsApp</dt>
              <dd className="mt-1">
                <a href={whatsappLink()} className="inline-flex items-center gap-2 text-lg font-medium text-white hover:text-lime">
                  <Icon name="chat" className="size-5" />
                  Écrire sur WhatsApp
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-mist">E-mail</dt>
              <dd className="mt-1">
                <a href={`mailto:${company.email}`} className="inline-flex items-center gap-2 break-all text-lg font-medium text-white hover:text-lime">
                  <Icon name="mail" className="size-5 shrink-0" />
                  {company.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-mist">Adresse</dt>
              <dd className="mt-1 text-white">
                {company.address.street}, {company.address.locality}, {company.address.city}
              </dd>
            </div>
          </dl>
        </RailColumn>
      </div>
    </section>
  );
}
