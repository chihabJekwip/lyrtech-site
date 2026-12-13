"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveCatalogItem } from "@/lib/admin/actions/catalog.ts";
import { saveClient } from "@/lib/admin/actions/clients.ts";
import { closePeriod } from "@/lib/admin/actions/accounting.ts";
import { addPayment, releaseRetention, saveClientOrder, saveInternalNote } from "@/lib/admin/actions/documents.ts";
import { saveProject } from "@/lib/admin/actions/projects.ts";
import { addAdminUser, saveSettings } from "@/lib/admin/actions/settings.ts";
import type { FormState } from "@/lib/admin/actions/shared.ts";
import { PAYMENT_METHOD_LABELS, PROJECT_STATUS_LABELS, TRADE_LABELS, UNITS, VAT_RATES } from "@/lib/admin/documents.ts";
import { centsToInput } from "@/lib/admin/money.ts";
import type { CatalogItemRow, ClientRow, CompanySettingsRow, ProjectRow } from "@/lib/admin/types.ts";
import { Alert, Field, Input, Select, Textarea, buttonClass } from "./ui";

const initial: FormState = {};

function Feedback({ state }: { state: FormState }) {
  if (state.error) return <Alert>{state.error}</Alert>;
  if (state.ok && state.message) return <Alert tone="success">{state.message}</Alert>;
  return null;
}

function Submit({ pending, children = "Enregistrer" }: { pending: boolean; children?: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass.primary}>
      {pending ? "Enregistrement…" : children}
    </button>
  );
}

export function ClientForm({ client, cancelHref }: { client?: ClientRow | null; cancelHref: string }) {
  const [state, action, pending] = useActionState(saveClient, initial);
  const [kind, setKind] = useState(client?.kind ?? "societe");
  const f = state.fields ?? {};
  const societe = kind === "societe";
  return (
    <form action={action} className="grid max-w-3xl gap-4" noValidate>
      {client ? <input type="hidden" name="id" value={client.id} /> : null}
      <Feedback state={state} />
      <fieldset className="flex gap-4">
        <legend className="mb-1 text-xs font-medium text-encre-2">Type de client</legend>
        {(["societe", "particulier"] as const).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="accent-lime" />
            {k === "societe" ? "Société" : "Particulier"}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={societe ? "Raison sociale *" : "Nom complet *"} name="name" error={f.name}>
          <Input name="name" defaultValue={client?.name ?? ""} required invalid={!!f.name} />
        </Field>
        <Field label={societe ? "Contact (nom, fonction)" : "Autre contact"} name="contact_name">
          <Input name="contact_name" defaultValue={client?.contact_name ?? ""} />
        </Field>
      </div>
      {societe ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="ICE" name="ice" error={f.ice} hint="15 chiffres">
            <Input name="ice" defaultValue={client?.ice ?? ""} inputMode="numeric" invalid={!!f.ice} />
          </Field>
          <Field label="RC" name="rc">
            <Input name="rc" defaultValue={client?.rc ?? ""} />
          </Field>
          <Field label="IF" name="if_number">
            <Input name="if_number" defaultValue={client?.if_number ?? ""} />
          </Field>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Adresse" name="address" className="sm:col-span-2">
          <Input name="address" defaultValue={client?.address ?? ""} />
        </Field>
        <Field label="Ville" name="city">
          <Input name="city" defaultValue={client?.city ?? ""} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="E-mail" name="email" error={f.email}>
          <Input name="email" type="email" defaultValue={client?.email ?? ""} invalid={!!f.email} />
        </Field>
        <Field label="Téléphone" name="phone">
          <Input name="phone" type="tel" defaultValue={client?.phone ?? ""} />
        </Field>
      </div>
      <Field label="Notes internes" name="notes">
        <Textarea name="notes" defaultValue={client?.notes ?? ""} />
      </Field>
      <div className="flex gap-2">
        <Submit pending={pending} />
        <Link href={cancelHref} className={buttonClass.secondary}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

export function CatalogItemForm({ item }: { item?: CatalogItemRow | null }) {
  const [state, action, pending] = useActionState(saveCatalogItem, initial);
  const f = state.fields ?? {};
  return (
    <form action={action} className="grid max-w-3xl gap-4" noValidate>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <Feedback state={state} />
      <Field label="Désignation *" name="designation" error={f.designation}>
        <Input name="designation" defaultValue={item?.designation ?? ""} invalid={!!f.designation} />
      </Field>
      <Field label="Description (imprimée sous la désignation)" name="description">
        <Textarea name="description" defaultValue={item?.description ?? ""} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Unité" name="unit">
          <Input name="unit" defaultValue={item?.unit ?? "u"} list="units" />
          <datalist id="units">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </Field>
        <Field label="Prix unitaire HT (MAD) *" name="unit_price" error={f.unit_price}>
          <Input name="unit_price" inputMode="decimal" defaultValue={item ? centsToInput(item.unit_price_cents) : ""} invalid={!!f.unit_price} />
        </Field>
        <Field label="TVA (%)" name="vat_rate" error={f.vat_rate}>
          <Input name="vat_rate" inputMode="decimal" list="vat-rates" defaultValue={item ? String(Number(item.vat_rate)) : "20"} invalid={!!f.vat_rate} />
          <datalist id="vat-rates">
            {VAT_RATES.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </Field>
        <Field label="Métier" name="trade">
          <Select name="trade" defaultValue={item?.trade ?? ""}>
            <option value="">—</option>
            {Object.entries(TRADE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <label className="flex items-center gap-2">
        <input type="hidden" name="active" value="off" />
        <input type="checkbox" name="active" value="on" defaultChecked={item?.active ?? true} className="accent-lime" />
        Proposé dans les devis et factures
      </label>
      <div className="flex gap-2">
        <Submit pending={pending} />
        <Link href="/lyrtechadmin/catalogue" className={buttonClass.secondary}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

export function ProjectForm({
  project,
  clients,
  defaultClientId,
}: {
  project?: ProjectRow | null;
  clients: Pick<ClientRow, "id" | "name">[];
  defaultClientId?: string;
}) {
  const [state, action, pending] = useActionState(saveProject, initial);
  const f = state.fields ?? {};
  return (
    <form action={action} className="grid max-w-3xl gap-4" noValidate>
      {project ? <input type="hidden" name="id" value={project.id} /> : null}
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom du chantier *" name="name" error={f.name}>
          <Input name="name" defaultValue={project?.name ?? ""} invalid={!!f.name} />
        </Field>
        <Field label="Client *" name="client_id" error={f.client_id}>
          <Select name="client_id" defaultValue={project?.client_id ?? defaultClientId ?? ""} invalid={!!f.client_id}>
            <option value="">Choisir…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Adresse du chantier" name="site_address">
        <Input name="site_address" defaultValue={project?.site_address ?? ""} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Statut" name="status">
          <Select name="status" defaultValue={project?.status ?? "en_cours"}>
            {Object.entries(PROJECT_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Début" name="start_date">
          <Input name="start_date" type="date" defaultValue={project?.start_date ?? ""} />
        </Field>
        <Field label="Fin" name="end_date">
          <Input name="end_date" type="date" defaultValue={project?.end_date ?? ""} />
        </Field>
      </div>
      <Field label="Notes" name="notes">
        <Textarea name="notes" defaultValue={project?.notes ?? ""} />
      </Field>
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-xs font-medium text-encre-2">Retenue de garantie proposée aux nouveaux devis du chantier (facultatif)</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Taux (%)" name="retention_pct" error={f.retention_pct}>
            <Input name="retention_pct" inputMode="decimal" defaultValue={project?.retention_pct ? String(Number(project.retention_pct)).replace(".", ",") : ""} invalid={!!f.retention_pct} />
          </Field>
          <Field label="Plafond (% du marché)" name="retention_cap_pct" error={f.retention_cap_pct}>
            <Input name="retention_cap_pct" inputMode="decimal" defaultValue={project?.retention_cap_pct ? String(Number(project.retention_cap_pct)).replace(".", ",") : ""} invalid={!!f.retention_cap_pct} />
          </Field>
          <Field label="Base" name="retention_base">
            <Select name="retention_base" defaultValue={project?.retention_base ?? "ttc"}>
              <option value="ttc">Montant TTC</option>
              <option value="ht">Montant HT</option>
            </Select>
          </Field>
        </div>
      </fieldset>
      <div className="flex gap-2">
        <Submit pending={pending} />
        <Link href="/lyrtechadmin/chantiers" className={buttonClass.secondary}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

export function SettingsForm({ settings }: { settings: CompanySettingsRow }) {
  const [state, action, pending] = useActionState(saveSettings, initial);
  const f = state.fields ?? {};
  const text = (name: keyof CompanySettingsRow, label: string, opts: { hint?: string; span?: string } = {}) => (
    <Field label={label} name={name} error={f[name]} hint={opts.hint} className={opts.span}>
      <Input name={name} defaultValue={(settings[name] as string | null) ?? ""} invalid={!!f[name]} />
    </Field>
  );
  return (
    <form action={action} className="grid gap-6" noValidate>
      <Feedback state={state} />
      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Identité</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("legal_name", "Raison sociale *")}
          {text("legal_form", "Forme juridique")}
          <Field label="Capital (MAD)" name="share_capital" error={f.share_capital}>
            <Input
              name="share_capital"
              inputMode="decimal"
              defaultValue={settings.share_capital_cents !== null ? centsToInput(settings.share_capital_cents) : ""}
              invalid={!!f.share_capital}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("address_line1", "Adresse")}
          {text("address_line2", "Complément")}
          {text("city", "Ville")}
          {text("postal_code", "Code postal")}
          {text("country", "Pays")}
        </div>
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Identifiants légaux</legend>
        <p className="-mt-2 text-xs text-encre-2">Une mention n&apos;est imprimée sur les documents que si elle est renseignée.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("ice", "ICE", { hint: "15 chiffres" })}
          {text("rc_number", "RC (numéro)")}
          {text("rc_court", "RC (tribunal)")}
          {text("if_number", "Identifiant fiscal (IF)")}
          {text("patente", "Taxe professionnelle (patente)")}
          {text("cnss", "CNSS")}
        </div>
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Contact et banque</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("email", "E-mail")}
          {text("phone", "Téléphone")}
          {text("website", "Site web")}
          {text("bank_name", "Banque")}
          {text("rib", "RIB", { span: "sm:col-span-2" })}
        </div>
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 font-semibold">Valeurs par défaut des documents</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Validité des devis (jours)" name="quote_validity_days" error={f.quote_validity_days}>
            <Input name="quote_validity_days" type="number" min={1} max={365} defaultValue={settings.quote_validity_days} />
          </Field>
          <Field label="Échéance des factures (jours)" name="invoice_due_days" error={f.invoice_due_days}>
            <Input name="invoice_due_days" type="number" min={0} max={120} defaultValue={settings.invoice_due_days} />
          </Field>
        </div>
        <Field label="Conditions des devis" name="default_quote_conditions">
          <Textarea name="default_quote_conditions" rows={4} defaultValue={settings.default_quote_conditions ?? ""} />
        </Field>
        <Field label="Conditions de paiement" name="default_payment_terms">
          <Textarea name="default_payment_terms" rows={3} defaultValue={settings.default_payment_terms ?? ""} />
        </Field>
        <Field label="Mention de pied de page" name="document_footer" hint="Imprimée au-dessus de la ligne légale de chaque page.">
          <Input name="document_footer" defaultValue={settings.document_footer ?? ""} />
        </Field>
      </fieldset>
      <div>
        <Submit pending={pending} />
      </div>
    </form>
  );
}

export function AddAdminForm() {
  const [state, action, pending] = useActionState(addAdminUser, initial);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
      <Field label="E-mail Google (@lyrtech.ma ou @ekwip.ma)" name="email" error={state.fields?.email}>
        <Input name="email" type="email" invalid={!!state.fields?.email} />
      </Field>
      <Field label="Nom" name="full_name">
        <Input name="full_name" />
      </Field>
      <Submit pending={pending}>Ajouter</Submit>
      <div className="sm:col-span-3">
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function PaymentForm({ documentId, balanceCents, today }: { documentId: string; balanceCents: number; today: string }) {
  const [state, action, pending] = useActionState(addPayment, initial);
  const f = state.fields ?? {};
  return (
    <form action={action} className="grid gap-3" noValidate key={state.ok ? state.message : "form"}>
      <input type="hidden" name="document_id" value={documentId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Montant (MAD)" name="amount" error={f.amount}>
          <Input name="amount" inputMode="decimal" defaultValue={centsToInput(balanceCents)} invalid={!!f.amount} />
        </Field>
        <Field label="Date" name="paid_on" error={f.paid_on}>
          <Input name="paid_on" type="date" defaultValue={today} invalid={!!f.paid_on} />
        </Field>
        <Field label="Mode" name="method" error={f.method}>
          <Select name="method" defaultValue="virement">
            {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Référence (n° de chèque, virement…)" name="reference">
          <Input name="reference" />
        </Field>
        <Field label="Note" name="note">
          <Input name="note" />
        </Field>
      </div>
      <Feedback state={state} />
      <div>
        <Submit pending={pending}>Enregistrer le paiement</Submit>
      </div>
    </form>
  );
}

export function InternalNoteForm({ documentId, note }: { documentId: string; note: string | null }) {
  const [state, action, pending] = useActionState(saveInternalNote, initial);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={documentId} />
      <Textarea name="internal_note" defaultValue={note ?? ""} placeholder="Non imprimée sur le document" />
      <Feedback state={state} />
      <div>
        <Submit pending={pending}>Enregistrer la note</Submit>
      </div>
    </form>
  );
}

/** Bon de commande du client sur le BC Lyrtech (modifiable même après validation) */
export function ClientOrderForm({ documentId, number, date }: { documentId: string; number: string | null; date: string | null }) {
  const [state, action, pending] = useActionState(saveClientOrder, initial);
  return (
    <form action={action} className="grid gap-3" noValidate>
      <input type="hidden" name="id" value={documentId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="N° du BC du client" name="client_order_number">
          <Input name="client_order_number" defaultValue={number ?? ""} />
        </Field>
        <Field label="Date du BC" name="client_order_date" error={state.fields?.client_order_date}>
          <Input name="client_order_date" type="date" defaultValue={date ?? ""} />
        </Field>
      </div>
      <Feedback state={state} />
      <div>
        <Submit pending={pending}>Enregistrer la référence</Submit>
      </div>
    </form>
  );
}

/** Libération de la retenue de garantie d'un chantier (PV de réception définitive exigé par la base) */
export function ReleaseRetentionForm({ projectId, today }: { projectId: string; today: string }) {
  const [state, action, pending] = useActionState(releaseRetention, initial);
  return (
    <form action={action} className="grid gap-3" noValidate>
      <input type="hidden" name="project_id" value={projectId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date de libération" name="released_on" error={state.fields?.released_on}>
          <Input name="released_on" type="date" defaultValue={today} />
        </Field>
        <Field label="Note" name="note">
          <Input name="note" />
        </Field>
      </div>
      <Feedback state={state} />
      <div>
        <Submit pending={pending}>Libérer la retenue de garantie</Submit>
      </div>
    </form>
  );
}

/** Clôture d'un mois échu (définitive) */
export function ClosePeriodForm({ defaultMonth }: { defaultMonth: string }) {
  const [state, action, pending] = useActionState(closePeriod, initial);
  return (
    <form action={action} className="grid gap-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mois à clôturer" name="month" error={state.fields?.month}>
          <Input name="month" type="month" defaultValue={defaultMonth} />
        </Field>
        <Field label="Note" name="note">
          <Input name="note" />
        </Field>
      </div>
      <label className="flex items-start gap-2">
        <input type="checkbox" name="confirm" className="mt-1 accent-lime" />
        <span>
          Je confirme : plus aucune facture ni aucun avoir ne pourra être émis à une date de ce mois, et aucun paiement daté de ce mois ne pourra
          être ajouté, modifié ou supprimé. La clôture est définitive.
        </span>
      </label>
      <Feedback state={state} />
      <div>
        <Submit pending={pending}>Clôturer le mois</Submit>
      </div>
    </form>
  );
}
