import { Suspense } from "react";
import { ContactForm, ContactFormWithParams } from "@/components/contact/ContactForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";
import { company, whatsappLink } from "@/content/site";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Demander un devis",
  description:
    "Demandez un devis à Lyrtech pour vos travaux d'électricité, de courant faible, d'audiovisuel, de solaire ou de domotique, partout au Maroc : formulaire, téléphone, WhatsApp.",
  path: "/contact",
});

const channels: { label: string; value: string; href?: string; external?: boolean }[] = [
  { label: "Téléphone", value: company.phoneDisplay, href: company.phoneHref },
  { label: "WhatsApp", value: "Écrire sur WhatsApp", href: whatsappLink(), external: true },
  { label: "E-mail", value: company.email, href: `mailto:${company.email}` },
];

const toSend = [
  {
    title: "Pour un appel d'offres ou un chantier",
    items: [
      "le dossier de consultation : CPS ou CCTP, bordereau des prix, plans ;",
      "le planning prévisionnel et l'état d'avancement du gros œuvre ;",
      "les coordonnées du maître d'œuvre ou du bureau d'études.",
    ],
  },
  {
    title: "Pour une villa ou un local",
    items: [
      "les plans, ou à défaut quelques photos des lieux ;",
      "ce que vous souhaitez installer ou améliorer ;",
      "pour le solaire, vos factures d'électricité sur une année.",
    ],
  },
];

const next = [
  { title: "Nous vous rappelons", text: "pour préciser le besoin, le bâtiment et les contraintes du chantier." },
  { title: "Nous venons sur place", text: "pour relever l'existant, les distances et les passages possibles." },
  { title: "Vous recevez un devis détaillé", text: "poste par poste : matériel, quantités, travaux et planning." },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumb="Contact"
        title="Demander un devis"
        intro="Décrivez votre projet en quelques lignes : nous vous rappelons pour le préciser et organiser une visite sur place, partout au Maroc."
      />
      <section aria-label="Formulaire et coordonnées" data-stage="off" className="bg-beton">
        <div className="container-site grid gap-x-20 gap-y-16 py-20 md:py-28 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-heading">Votre demande</h2>
            <div className="mt-6">
              <Suspense fallback={<ContactForm />}>
                <ContactFormWithParams />
              </Suspense>
            </div>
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

            <h2 className="text-heading mt-14">Ce qui nous aide à chiffrer</h2>
            {toSend.map((g) => (
              <div key={g.title} className="mt-6">
                <h3 className="font-medium">{g.title}</h3>
                <ul className="mt-2 grid gap-1.5 text-encre-2">
                  {g.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-[0.8em] h-[2px] w-3 shrink-0 bg-ambre" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <h2 className="text-heading mt-14">La suite</h2>
            <ol className="mt-6 grid gap-5">
              {next.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[2rem_1fr]">
                  <span className="font-semibold tabular-nums text-ambre">{i + 1}</span>
                  <p>
                    <span className="font-medium">{s.title}</span> <span className="text-encre-2">{s.text}</span>
                  </p>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
      <JsonLd data={breadcrumbLd([{ label: "Contact" }], "/contact")} />
    </>
  );
}
