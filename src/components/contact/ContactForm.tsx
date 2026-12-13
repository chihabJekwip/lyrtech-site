"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { company, metiers, whatsappLink, type MetierSlug } from "@/content/site";

type Status = "idle" | "sending" | "sent" | "error";
type Field = "company" | "name" | "phone" | "email" | "message";
type Kind = "particulier" | "societe";

const messages: Record<Field, string> = {
  company: "Indiquez le nom de votre société.",
  name: "Indiquez votre nom.",
  phone: "Indiquez un numéro de téléphone complet, par exemple 06 12 34 56 78.",
  email: "Cette adresse e-mail n'est pas valide. Corrigez-la ou laissez le champ vide.",
  message: "Décrivez votre projet en quelques mots (10 caractères minimum).",
};

function validate(form: FormData): Field[] {
  const errors: Field[] = [];
  if (form.get("kind") === "societe" && String(form.get("company") ?? "").trim().length < 2) errors.push("company");
  const name = String(form.get("name") ?? "").trim();
  const phone = String(form.get("phone") ?? "");
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (name.length < 2) errors.push("name");
  if ((phone.match(/\d/g) ?? []).length < 9) errors.push("phone");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("email");
  if (message.length < 10) errors.push("message");
  return errors;
}

const inputBase =
  "mt-2 block w-full rounded-[2px] border-0 bg-beton-2 px-4 py-3 text-encre ring-1 ring-inset ring-beton-3 placeholder:text-encre-2/70 hover:ring-encre/40 focus:outline-none focus:ring-2 focus:ring-vert aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#ff8a7a]";

export function ContactFormWithParams() {
  const params = useSearchParams();
  // Ancien lien vers le métier « Solaire et domotique », scindé en deux : on coche le solaire
  const raw = params.get("metier");
  const initial = raw === "solaire-domotique" ? "solaire" : raw;
  const valid = metiers.some((m) => m.slug === initial) ? (initial as MetierSlug) : undefined;
  return <ContactForm initialMetier={valid} />;
}

export function ContactForm({ initialMetier }: { initialMetier?: MetierSlug }) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Field[]>([]);
  const [kind, setKind] = useState<Kind>("particulier");
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const found = validate(form);
    setErrors(found);
    if (found.length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${found[0]}"]`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: form.get("kind"),
          company: form.get("company") ?? "",
          role: form.get("role") ?? "",
          ice: form.get("ice") ?? "",
          name: form.get("name"),
          phone: form.get("phone"),
          email: form.get("email"),
          building: form.get("building") ?? "",
          metiers: form.getAll("metiers"),
          city: form.get("city"),
          message: form.get("message"),
          website: form.get("website"),
        }),
      });
      if (res.status === 422) {
        const data = (await res.json().catch(() => null)) as { fields?: Field[] } | null;
        setErrors(data?.fields ?? []);
        setStatus("idle");
        return;
      }
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="border-l-2 border-ambre bg-beton-2 px-8 py-7">
        <p className="flex items-center gap-2.5 text-encre-2">
          <span className="inline-block size-1.5 rounded-full bg-lime shadow-[0_0_10px_#b5d334]" aria-hidden="true" />
          Demande reçue
        </p>
        <h2 className="text-heading mt-3">Demande envoyée.</h2>
        <p className="mt-2 text-encre-2">Nous revenons vers vous au numéro indiqué pour préciser votre besoin et organiser une visite.</p>
      </div>
    );
  }

  const err = (f: Field) => errors.includes(f);

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-6">
      <fieldset>
        <legend className="font-medium">Vous êtes</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["particulier", "Un particulier"],
              ["societe", "Une société"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] bg-beton-2 px-4 py-2.5 ring-1 ring-inset ring-beton-3 transition-colors hover:ring-encre/40 has-[:checked]:bg-lime has-[:checked]:text-nuit has-[:checked]:ring-lime has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-vert">
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "societe" ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={id("company")} className="font-medium">
              Nom de la société
            </label>
            <input
              id={id("company")}
              name="company"
              autoComplete="organization"
              required
              aria-invalid={err("company")}
              aria-describedby={err("company") ? id("company-error") : undefined}
              className={inputBase}
            />
            {err("company") ? (
              <p id={id("company-error")} className="mt-2 text-sm text-[#ff8a7a]">
                {messages.company}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor={id("role")} className="font-medium">
              Votre fonction <span className="font-normal text-encre-2">(facultatif)</span>
            </label>
            <input id={id("role")} name="role" autoComplete="organization-title" className={inputBase} />
          </div>
          <div>
            <label htmlFor={id("ice")} className="font-medium">
              ICE <span className="font-normal text-encre-2">(facultatif)</span>
            </label>
            <input id={id("ice")} name="ice" inputMode="numeric" autoComplete="off" className={inputBase} />
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={id("name")} className="font-medium">
            {kind === "societe" ? "Nom et prénom du contact" : "Nom et prénom"}
          </label>
          <input
            id={id("name")}
            name="name"
            autoComplete="name"
            required
            aria-invalid={err("name")}
            aria-describedby={err("name") ? id("name-error") : undefined}
            className={inputBase}
          />
          {err("name") ? (
            <p id={id("name-error")} className="mt-2 text-sm text-[#ff8a7a]">
              {messages.name}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor={id("phone")} className="font-medium">
            Téléphone
          </label>
          <input
            id={id("phone")}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            aria-invalid={err("phone")}
            aria-describedby={err("phone") ? id("phone-error") : undefined}
            className={inputBase}
          />
          {err("phone") ? (
            <p id={id("phone-error")} className="mt-2 text-sm text-[#ff8a7a]">
              {messages.phone}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={id("email")} className="font-medium">
            E-mail {kind === "societe" ? "professionnel " : ""}<span className="font-normal text-encre-2">(facultatif)</span>
          </label>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={err("email")}
            aria-describedby={err("email") ? id("email-error") : undefined}
            className={inputBase}
          />
          {err("email") ? (
            <p id={id("email-error")} className="mt-2 text-sm text-[#ff8a7a]">
              {messages.email}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor={id("city")} className="font-medium">
            Ville ou quartier <span className="font-normal text-encre-2">(facultatif)</span>
          </label>
          <input id={id("city")} name="city" autoComplete="address-level2" className={inputBase} />
        </div>
      </div>

      <fieldset>
        <legend className="font-medium">Type de bâtiment</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["villa", "Villa ou résidence"],
            ["pro", "Bureaux ou commerce"],
            ["autre", "Autre"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] bg-beton-2 px-4 py-2.5 ring-1 ring-inset ring-beton-3 transition-colors hover:ring-encre/40 has-[:checked]:bg-lime has-[:checked]:text-nuit has-[:checked]:ring-lime has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-vert"
            >
              <input type="radio" name="building" value={value} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-medium">Métiers concernés</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {metiers.map((m) => (
            <label
              key={m.slug}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-[2px] bg-beton-2 px-4 py-2.5 ring-1 ring-inset ring-beton-3 transition-colors hover:ring-encre/40 has-[:checked]:ring-2 has-[:checked]:ring-vert has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-vert"
            >
              <input
                type="checkbox"
                name="metiers"
                value={m.slug}
                defaultChecked={m.slug === initialMetier}
                className="size-4 accent-vert"
              />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={id("message")} className="font-medium">
          Votre projet
        </label>
        <p id={id("message-hint")} className="mt-1 text-sm text-encre-2">
          Construction ou rénovation, surface, étapes du chantier, délais : tout ce qui nous aide à préparer la visite.
        </p>
        <textarea
          id={id("message")}
          name="message"
          rows={6}
          required
          aria-invalid={err("message")}
          aria-describedby={`${id("message-hint")}${err("message") ? ` ${id("message-error")}` : ""}`}
          className={inputBase}
        />
        {err("message") ? (
          <p id={id("message-error")} className="mt-2 text-sm text-[#ff8a7a]">
            {messages.message}
          </p>
        ) : null}
      </div>

      {/* Champ piège pour les robots, invisible pour les visiteurs */}
      <div className="hidden" aria-hidden="true">
        <label>
          Site web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === "error" ? (
        <div role="alert" className="border-l-2 border-[#ff8a7a] bg-beton-2 px-6 py-5">
          <div>
            <p className="font-medium">La demande n&apos;est pas partie : le service d&apos;envoi ne répond pas.</p>
            <p className="mt-1 text-encre-2">
              Réessayez dans un instant, ou contactez-nous directement au{" "}
              <a href={company.phoneHref} className="link-line font-medium text-vert">
                {company.phoneDisplay}
              </a>{" "}
              ou sur{" "}
              <a href={whatsappLink()} className="link-line font-medium text-vert">
                WhatsApp
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Envoi en cours…" : "Envoyer la demande"}
        </Button>
        <p className="text-sm text-encre-2">Vos coordonnées servent uniquement à répondre à votre demande.</p>
      </div>
    </form>
  );
}
