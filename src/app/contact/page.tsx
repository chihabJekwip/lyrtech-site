import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm, ContactFormWithParams } from "@/components/contact/ContactForm";
import { PageHero } from "@/components/ui/PageHero";
import { company, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "Demander un devis",
  description: "Décrivez votre projet d'électricité, de réseau, d'audiovisuel, de solaire ou de domotique : Lyrtech vous rappelle pour organiser une visite.",
  alternates: { canonical: "/contact" },
};

const channels: { label: string; value: string; href?: string; external?: boolean }[] = [
  { label: "Téléphone", value: company.phoneDisplay, href: company.phoneHref },
  { label: "WhatsApp", value: "Écrire sur WhatsApp", href: whatsappLink(), external: true },
  { label: "E-mail", value: company.email, href: `mailto:${company.email}` },
  {
    label: "Adresse",
    value: `${company.address.street}, ${company.address.locality}, ${company.address.postalCode} ${company.address.city}`,
    href: company.mapsUrl,
    external: true,
  },
  { label: "Horaires", value: company.hours },
  { label: "Zone d'intervention", value: company.serviceArea },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumb="Contact"
        title="Demander un devis"
        intro="Quelques lignes suffisent pour démarrer : nous vous rappelons pour préciser votre besoin et organiser une visite sur place."
      />
      <section aria-label="Formulaire et coordonnées" className="bg-beton">
        <div className="container-site grid gap-x-20 gap-y-16 py-20 md:py-28 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Suspense fallback={<ContactForm />}>
              <ContactFormWithParams />
            </Suspense>
          </div>
          <aside aria-labelledby="coordonnees-titre" className="lg:col-span-5">
            <h2 id="coordonnees-titre" className="text-heading">
              Nous joindre directement
            </h2>
            <dl className="mt-6 border-t border-beton-3">
              {channels.map((c) => (
                <div key={c.label} className="grid gap-1 border-b border-beton-3 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
                  <dt className="text-encre-2">{c.label}</dt>
                  <dd className="min-w-0 break-words font-medium">
                    {c.href ? (
                      <a href={c.href} className="link-line" {...(c.external ? { target: "_blank", rel: "noopener" } : {})}>
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>
    </>
  );
}
