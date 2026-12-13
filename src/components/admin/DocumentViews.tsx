import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentEditor, type EditorInitial } from "@/components/admin/DocumentEditor";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getDocumentFull, getSettings, listCatalog, listClients, listDocuments, listProjects, todayInMorocco, type DocumentListItem } from "@/lib/admin/data.ts";
import {
  DOCUMENT_TYPES,
  INVOICE_KIND_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentTone,
  statusLabel,
  statusTone,
  type DocumentStatus,
  type DocumentType,
} from "@/lib/admin/documents.ts";
import { addDays, formatDate } from "@/lib/admin/format.ts";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import type { ScheduleLine } from "@/lib/admin/schedule.ts";
import { Badge, Empty, Money, PageHeader, Table, buttonClass } from "./ui";

/** Libellé court d'un document : « Facture de situation n° 2 », « Avenant n° 1 »… */
export function documentKindLabel(d: Pick<DocumentListItem, "type" | "invoice_kind" | "situation_index" | "amendment_index">): string {
  if (d.type === "facture" && d.invoice_kind) {
    const label = INVOICE_KIND_LABELS[d.invoice_kind];
    return d.invoice_kind === "situation" && d.situation_index ? `${label} n° ${d.situation_index}` : label;
  }
  if (d.type === "devis" && d.amendment_index) return `Avenant n° ${d.amendment_index}`;
  return DOCUMENT_TYPES[d.type].label;
}

/** Tableau de documents (listes, fiches client et chantier, tableau de bord) */
export function DocumentTable({ docs, showType = false, today }: { docs: DocumentListItem[]; showType?: boolean; today?: string }) {
  if (!docs.length) return <Empty>Aucun document.</Empty>;
  return (
    <>
      <DocumentCards docs={docs} showType={showType} today={today} />
      <div className="hidden sm:block">
        <DocumentRows docs={docs} showType={showType} today={today} />
      </div>
    </>
  );
}

function isLate(d: DocumentListItem, today?: string) {
  return (
    !!today &&
    ((d.type === "devis" && d.status === "envoye" && !!d.valid_until && d.valid_until < today) ||
      (d.type === "facture" && !!d.balance && d.balance.payment_status !== "payee" && !!d.due_date && d.due_date < today))
  );
}

/** Téléphone : une fiche par document (numéro, client, montant, statut), sans tableau à faire défiler */
function DocumentCards({ docs, showType, today }: { docs: DocumentListItem[]; showType: boolean; today?: string }) {
  return (
    <ul className="grid gap-2 sm:hidden">
      {docs.map((d) => (
        <li key={d.id}>
          <Link href={`/lyrtechadmin/documents/${d.id}`} className="block rounded-[2px] border border-beton-3 bg-beton-2/60 px-3 py-2.5 active:bg-beton-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                {showType ? `${DOCUMENT_TYPES[d.type].label} ` : ""}
                {d.number ?? <span className="text-encre-2">Brouillon</span>}
              </span>
              <span className="font-semibold">
                <Money cents={d.total_ttc_cents} /> <span className="text-xs font-normal text-encre-2">TTC</span>
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-3 text-encre-2">
              <span className="min-w-0 truncate">{d.client?.name}</span>
              <span className="shrink-0 tabular-nums text-xs">{formatDate(d.issue_date)}</span>
            </div>
            {d.title || d.project ? <p className="truncate text-xs text-encre-2">{[d.title, d.project?.name].filter(Boolean).join(" · ")}</p> : null}
            <div className="mt-1.5 flex flex-wrap gap-1">
              <Badge tone={statusTone(d.status)}>{statusLabel(d.type, d.status)}</Badge>
              {d.balance ? <Badge tone={paymentTone(d.balance.payment_status)}>{PAYMENT_STATUS_LABELS[d.balance.payment_status]}</Badge> : null}
              {isLate(d, today) ? <Badge tone="warning">{d.type === "devis" ? "Validité dépassée" : "En retard"}</Badge> : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DocumentRows({ docs, showType, today }: { docs: DocumentListItem[]; showType: boolean; today?: string }) {
  return (
    <Table>
      <thead>
        <tr>
          <th>Numéro</th>
          {showType ? <th>Type</th> : null}
          <th>Date</th>
          <th>Client</th>
          <th>Objet / chantier</th>
          <th className="text-right">Total HT</th>
          <th className="text-right">Total TTC</th>
          <th>Statut</th>
        </tr>
      </thead>
      <tbody>
        {docs.map((d) => {
          const late =
            today &&
            ((d.type === "devis" && d.status === "envoye" && d.valid_until && d.valid_until < today) ||
              (d.type === "facture" && d.balance && d.balance.payment_status !== "payee" && d.due_date && d.due_date < today));
          return (
            <tr key={d.id}>
              <td className="whitespace-nowrap font-medium">
                <Link href={`/lyrtechadmin/documents/${d.id}`} className="hover:text-lime">
                  {d.number ?? <span className="text-encre-2">Brouillon</span>}
                </Link>
              </td>
              {showType ? <td className="whitespace-nowrap text-encre-2">{documentKindLabel(d)}</td> : null}
              <td className="whitespace-nowrap tabular-nums">{formatDate(d.issue_date)}</td>
              <td>{d.client?.name}</td>
              <td className="text-encre-2">
                {!showType && ((d.invoice_kind && d.invoice_kind !== "standard") || d.amendment_index) ? <span className="text-encre">{documentKindLabel(d)} · </span> : null}
                {[d.title, d.project?.name].filter(Boolean).join(" · ")}
              </td>
              <td className="text-right">
                <Money cents={d.total_ht_cents} />
              </td>
              <td className="text-right">
                <Money cents={d.total_ttc_cents} />
              </td>
              <td>
                <div className="flex flex-wrap gap-1">
                  <Badge tone={statusTone(d.status)}>{statusLabel(d.type, d.status)}</Badge>
                  {d.balance ? <Badge tone={paymentTone(d.balance.payment_status)}>{PAYMENT_STATUS_LABELS[d.balance.payment_status]}</Badge> : null}
                  {late ? <Badge tone="warning">{d.type === "devis" ? "Validité dépassée" : "En retard"}</Badge> : null}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Page de liste d'un type de document, avec filtre par statut */
export async function DocumentListPage({ type, searchParams }: { type: DocumentType; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireAdmin();
  const config = DOCUMENT_TYPES[type];
  const params = await searchParams;
  const status = typeof params.statut === "string" && config.statuses.includes(params.statut as DocumentStatus) ? (params.statut as DocumentStatus) : undefined;
  const docs = await listDocuments(supabase, { type, status, hideReplaced: type === "devis" });
  const today = todayInMorocco();
  const base = `/lyrtechadmin/${config.path}`;
  const canCreate = type === "devis" || type === "facture";

  return (
    <>
      <PageHeader
        title={config.plural}
        subtitle={
          type === "bon_commande"
            ? "Établis à partir d'un devis accepté."
            : type === "avoir"
              ? "Établis à partir d'une facture émise, pour la corriger ou l'annuler."
              : undefined
        }
        actions={
          canCreate ? (
            <Link href={`${base}/nouveau`} className={buttonClass.primary}>
              {type === "devis" ? "Nouveau devis" : "Nouvelle facture"}
            </Link>
          ) : null
        }
      />
      <nav aria-label="Filtrer par statut" className="mb-3 flex flex-wrap gap-1">
        <Link href={base} className={`${buttonClass.ghost} ${!status ? "bg-beton-3 text-encre" : ""}`}>
          Tous
        </Link>
        {config.statuses.map((s) => (
          <Link key={s} href={`${base}?statut=${s}`} className={`${buttonClass.ghost} ${status === s ? "bg-beton-3 text-encre" : ""}`}>
            {statusLabel(type, s)}
          </Link>
        ))}
      </nav>
      <DocumentTable docs={docs} today={today} />
      {type === "devis" && !status ? <p className="mt-2 text-xs text-encre-2">Les versions remplacées par une révision sont masquées (filtre « Remplacé »).</p> : null}
    </>
  );
}

/** Création d'un devis ou d'une facture directe */
export async function DocumentNewPage({ type, searchParams }: { type: "devis" | "facture"; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const [settings, clients, projects, catalog] = await Promise.all([
    getSettings(supabase),
    listClients(supabase, { includeArchived: false }),
    listProjects(supabase),
    listCatalog(supabase, { activeOnly: true }),
  ]);
  const today = todayInMorocco();
  const clientId = typeof params.client === "string" && isUuid(params.client) ? params.client : "";
  const projectId = typeof params.chantier === "string" && isUuid(params.chantier) ? params.chantier : "";
  const project = projects.find((p) => p.id === projectId);
  const validity = settings?.quote_validity_days ?? 30;
  const due = settings?.invoice_due_days ?? 30;
  const config = DOCUMENT_TYPES[type];

  const initial: EditorInitial = {
    id: null,
    number: null,
    type,
    client_id: project?.client_id ?? clientId,
    project_id: project?.id ?? null,
    issue_date: today,
    valid_until: type === "devis" ? addDays(today, validity) : null,
    due_date: type === "facture" ? addDays(today, due) : null,
    conditions: type === "devis" ? (settings?.default_quote_conditions ?? null) : null,
    payment_terms: settings?.default_payment_terms ?? null,
    // Retenue de garantie : valeurs par défaut du chantier, s'il en a
    retention_pct: type === "devis" && project?.retention_pct ? String(project.retention_pct) : null,
    retention_cap_pct: type === "devis" && project?.retention_cap_pct ? String(project.retention_cap_pct) : null,
    retention_base: type === "devis" ? project?.retention_base ?? null : null,
    lines: [],
  };

  return (
    <>
      <PageHeader title={type === "devis" ? "Nouveau devis" : "Nouvelle facture"} back={{ href: `/lyrtechadmin/${config.path}`, label: config.plural }} />
      <DocumentEditor
        initial={initial}
        clients={clients.map((c) => ({ id: c.id, name: c.name, archived: c.archived }))}
        projects={projects.map((p) => ({ id: p.id, name: p.name, client_id: p.client_id }))}
        catalog={catalog}
        defaults={{ quoteValidityDays: validity, invoiceDueDays: due }}
      />
    </>
  );
}

/** Modification d'un brouillon */
export async function DocumentEditPage({ id }: { id: string }) {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const [full, settings, clients, projects, catalog] = await Promise.all([
    getDocumentFull(supabase, id),
    getSettings(supabase),
    listClients(supabase, { includeArchived: true }),
    listProjects(supabase),
    listCatalog(supabase, { activeOnly: true }),
  ]);
  if (!full) notFound();
  const { doc, lines, contract } = full;
  const config = DOCUMENT_TYPES[doc.type];
  const label = `${config.label} ${doc.number ?? "(brouillon)"}`;

  if (doc.status !== "brouillon") {
    return (
      <>
        <PageHeader title={label} back={{ href: `/lyrtechadmin/documents/${id}`, label: "Retour au document" }} />
        <p className="text-encre-2">
          {doc.type === "facture" || doc.type === "avoir"
            ? "Une pièce émise ne se modifie plus. Pour corriger une facture, établissez un avoir."
            : doc.status === "accepte"
              ? "Un devis accepté est figé. Pour des travaux supplémentaires, établissez un avenant."
              : doc.status === "remplace"
                ? "Cette version est remplacée par une révision : elle reste consultable en lecture seule."
                : "Repassez le document en brouillon pour le modifier."}
        </p>
      </>
    );
  }

  const initial: EditorInitial = {
    id: doc.id,
    number: doc.number,
    type: doc.type,
    client_id: doc.client_id,
    project_id: doc.project_id,
    title: doc.title,
    issue_date: doc.issue_date,
    valid_until: doc.valid_until,
    due_date: doc.due_date,
    service_date: doc.service_date,
    payment_method: doc.payment_method,
    client_reference: doc.client_reference,
    intro: doc.intro,
    conditions: doc.conditions,
    payment_terms: doc.payment_terms,
    notes: doc.notes,
    internal_note: doc.internal_note,
    schedule_model: doc.schedule_model,
    schedule: full.schedule.map<ScheduleLine>((l) => ({
      percent: String(l.percent),
      trigger: l.trigger,
      trigger_percent: l.trigger_percent === null ? null : String(l.trigger_percent),
      trigger_days: l.trigger_days,
      label: l.label,
    })),
    retention_pct: doc.retention_pct === null ? null : String(doc.retention_pct),
    retention_cap_pct: doc.retention_cap_pct === null ? null : String(doc.retention_cap_pct),
    retention_base: doc.retention_base,
    retention_enabled: doc.retention_pct !== null,
    client_order_number: doc.client_order_number,
    client_order_date: doc.client_order_date,
    invoiceKind: doc.invoice_kind,
    amendmentOf: doc.type === "devis" ? doc.contract_id : null,
    contractRetention:
      doc.type === "facture" && contract && contract.retention_pct !== null && contract.retention_base
        ? { pct: String(contract.retention_pct), capPct: contract.retention_cap_pct === null ? null : String(contract.retention_cap_pct), base: contract.retention_base }
        : null,
    lines: lines.map((l) => ({
      kind: l.kind,
      designation: l.designation,
      description: l.description,
      quantity: String(l.quantity),
      unit: l.unit,
      unit_price_cents: Number(l.unit_price_cents),
      discount_pct: String(l.discount_pct),
      vat_rate: String(l.vat_rate),
      catalog_item_id: l.catalog_item_id,
    })),
  };

  return (
    <>
      <PageHeader title={`Modifier : ${label}`} back={{ href: `/lyrtechadmin/documents/${id}`, label: "Retour au document" }} />
      <DocumentEditor
        initial={initial}
        clients={clients.map((c) => ({ id: c.id, name: c.name, archived: c.archived }))}
        projects={projects.map((p) => ({ id: p.id, name: p.name, client_id: p.client_id }))}
        catalog={catalog}
        defaults={{ quoteValidityDays: settings?.quote_validity_days ?? 30, invoiceDueDays: settings?.invoice_due_days ?? 30 }}
      />
    </>
  );
}
