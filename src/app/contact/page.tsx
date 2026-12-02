import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm, ContactFormWithParams } from "@/components/contact/ContactForm";
import { Icon, type UiIcon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { company, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "Demander un devis",
  description: "Décrivez votre projet d'électricité, de réseau, d'audiovisuel, de solaire ou de domotique : Lyrtech vous rappelle pour organiser une visite.",
  alternates: { canonical: "/contact" },
};

const channels: { icon: UiIcon; label: string; value: string; href?: string; external?: boolean }[] = [
  { icon: "call", label: "Téléphone", value: company.phoneDisplay, href: company.phoneHref },
  { icon: "chat", label: "WhatsApp", value: "Écrire sur WhatsApp", href: whatsappLink(), external: true },
  { icon: "mail", label: "E-mail", value: company.email, href: `mailto:${company.email}` },
  {
    icon: "pin",
    label: "Adresse",
    value: `${company.address.street}, ${company.address.locality}, ${company.address.postalCode} ${company.address.city}`,
    href: company.mapsUrl,
    external: true,
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumb="Contact"
        title="Demander un devis"
        intro="Quelques lignes suffisent pour démarrer : nous vous rappelons pour préciser votre besoin et organiser une visite sur place."
      />
      <section aria-label="Formulaire et coordonnées" className="bg-sheet">
        <div className="container-site grid gap-14 py-20 md:py-24 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Suspense fallback={<ContactForm />}>
              <ContactFormWithParams />
            </Suspense>
          </div>
          <aside aria-labelledby="coordonnees-titre" className="lg:col-span-5">
            <div className="rounded-xl bg-forest p-8 text-cloud">
              <h2 id="coordonnees-titre" className="text-heading text-white">
                Nous joindre directement
              </h2>
              <ul className="mt-6 grid gap-6">
                {channels.map((c) => (
                  <li key={c.label} className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-night text-lime" aria-hidden="true">
                      <Icon name={c.icon} className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-mist">{c.label}</p>
                      {c.href ? (
                        <a
                          href={c.href}
                          className="break-words font-medium text-white hover:text-lime"
                          {...(c.external ? { target: "_blank", rel: "noopener" } : {})}
                        >
                          {c.value}
                        </a>
                      ) : (
                        <p className="font-medium text-white">{c.value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="mt-8 grid gap-4 border-t border-white/10 pt-6 text-sm">
                <div>
                  <dt className="text-mist">Horaires</dt>
                  <dd className="mt-1 text-white">{company.hours}</dd>
                </div>
                <div>
                  <dt className="text-mist">Zone d&apos;intervention</dt>
                  <dd className="mt-1 text-white">{company.serviceArea}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
