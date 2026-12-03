import { CableVia, StopCaption, StopDevice } from "@/components/cable/CableStop";
import { LiveOnView } from "@/components/cable/LiveOnView";
import { ButtonLink } from "@/components/ui/Button";
import { company, whatsappLink } from "@/content/site";
import { stopSprites } from "@/content/stops";

const plug = stopSprites.prise;

/** Dernier arrêt du câble : la fiche se branche, la prise passe sous tension */
export function ContactCta({ cable = false, quoteHref = "/contact" }: { cable?: boolean; quoteHref?: string }) {
  // Sans rail (mobile, pages intérieures), une amorce de câble arrive du bord de la colonne
  const socket = (
    <div className="relative">
      <span
        className={`cable-tail absolute right-full h-[9px] ${cable ? "lg:hidden" : ""}`}
        style={{ top: plug.in.y - 4.5, width: "50vw", marginRight: -plug.in.x - 2 }}
      />
      <StopDevice kind="prise" />
      <StopCaption kind="prise" className="mt-4 text-center" />
    </div>
  );
  return (
    <section aria-labelledby="contact-titre" className="border-t border-beton-3 bg-beton-2">
      <div className="container-site py-28 md:py-36">
        <div className="relative grid items-center gap-x-16 gap-y-16 lg:grid-cols-12">
          {cable ? <CableVia className="-top-18" /> : null}
          <div className="lg:col-span-6 xl:col-span-5">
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
          {cable ? (
            <div
              data-cable-stop=""
              data-live="false"
              aria-hidden="true"
              className="flex flex-col items-center overflow-hidden lg:col-span-6 lg:overflow-visible xl:col-span-7"
            >
              {socket}
            </div>
          ) : (
            <LiveOnView className="flex flex-col items-center overflow-hidden lg:col-span-6 xl:col-span-7">{socket}</LiveOnView>
          )}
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
