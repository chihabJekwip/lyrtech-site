"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { BreakerButton } from "@/components/ui/Breaker";
import { Icon } from "@/components/ui/Icon";
import { company, metiers, whatsappLink, type MetierSlug } from "@/content/site";

type Status = "idle" | "sending" | "sent" | "error";
type Field = "name" | "phone" | "email" | "message";

const messages: Record<Field, string> = {
  name: "Indiquez votre nom.",
  phone: "Indiquez un numéro de téléphone complet, par exemple 06 12 34 56 78.",
  email: "Cette adresse e-mail n'est pas valide. Corrigez-la ou laissez le champ vide.",
  message: "Décrivez votre projet en quelques mots (10 caractères minimum).",
};

function validate(form: FormData): Field[] {
  const errors: Field[] = [];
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
  "mt-2 block w-full rounded-md border-0 bg-white px-4 py-3 text-forest ring-1 ring-forest/25 placeholder:text-moss/70 focus:outline-none focus:ring-2 focus:ring-forest aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#b42318]";

export function ContactFormWithParams() {
  const params = useSearchParams();
  const initial = params.get("metier");
  const valid = metiers.some((m) => m.slug === initial) ? (initial as MetierSlug) : undefined;
  return <ContactForm initialMetier={valid} />;
}

export function ContactForm({ initialMetier }: { initialMetier?: MetierSlug }) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Field[]>([]);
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
      <div role="status" className="rounded-lg bg-white p-8 ring-1 ring-forest/15">
        <span className="grid size-12 place-items-center rounded-full bg-lime text-forest" aria-hidden="true">
          <Icon name="shield" className="size-6" />
        </span>
        <h2 className="text-heading mt-5">Demande envoyée.</h2>
        <p className="mt-2 text-moss">Nous revenons vers vous au numéro indiqué pour préciser votre besoin et organiser une visite.</p>
      </div>
    );
  }

  const err = (f: Field) => errors.includes(f);

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={id("name")} className="font-medium">
            Nom et prénom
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
            <p id={id("name-error")} className="mt-2 text-sm text-[#b42318]">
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
            <p id={id("phone-error")} className="mt-2 text-sm text-[#b42318]">
              {messages.phone}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={id("email")} className="font-medium">
            E-mail <span className="font-normal text-moss">(facultatif)</span>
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
            <p id={id("email-error")} className="mt-2 text-sm text-[#b42318]">
              {messages.email}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor={id("city")} className="font-medium">
            Ville ou quartier <span className="font-normal text-moss">(facultatif)</span>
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
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-white px-4 py-2.5 ring-1 ring-forest/20 has-[:checked]:bg-forest has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest"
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
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-md bg-white px-4 py-2.5 ring-1 ring-forest/20 has-[:checked]:ring-2 has-[:checked]:ring-forest has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest"
            >
              <input
                type="checkbox"
                name="metiers"
                value={m.slug}
                defaultChecked={m.slug === initialMetier}
                className="size-4 accent-[#0b4f3a]"
              />
              <span className="size-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={id("message")} className="font-medium">
          Votre projet
        </label>
        <p id={id("message-hint")} className="mt-1 text-sm text-moss">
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
          <p id={id("message-error")} className="mt-2 text-sm text-[#b42318]">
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
        <div role="alert" className="flex gap-4 rounded-lg bg-white p-5 ring-1 ring-[#b42318]/40">
          <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
            <path d="M14 2v12" stroke="#0B4F3A" strokeWidth="4" strokeLinecap="round" />
            <rect x="8" y="14" width="12" height="12" rx="3" fill="#0B4F3A" />
            <path d="M11 26v6M17 26v6" stroke="#0B4F3A" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="26" y="22" width="12" height="16" rx="3" fill="none" stroke="#b42318" strokeWidth="2" />
          </svg>
          <div>
            <p className="font-medium">La demande n&apos;est pas partie : le service d&apos;envoi ne répond pas.</p>
            <p className="mt-1 text-moss">
              Réessayez dans un instant, ou contactez-nous directement au{" "}
              <a href={company.phoneHref} className="link-line font-medium text-forest">
                {company.phoneDisplay}
              </a>{" "}
              ou sur{" "}
              <a href={whatsappLink()} className="link-line font-medium text-forest">
                WhatsApp
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <BreakerButton type="submit" variant="forest" disabled={status === "sending"}>
          {status === "sending" ? "Envoi en cours…" : "Envoyer la demande"}
        </BreakerButton>
        <p className="text-sm text-moss">Vos coordonnées servent uniquement à répondre à votre demande.</p>
      </div>
    </form>
  );
}
