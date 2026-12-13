import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Attachments } from "@/components/admin/Attachments";
import { documentKindLabel } from "@/components/admin/DocumentViews";
import { ProjectForm, ReleaseRetentionForm } from "@/components/admin/forms";
import { Badge, Card, Money, PageHeader, buttonClass } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { isImage } from "@/lib/admin/attachments.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getProjectDossier, listClients, signedUrls, todayInMorocco } from "@/lib/admin/data.ts";
import { ATTACHMENT_CATEGORY_LABELS, attachmentCategoriesFor, PAYMENT_METHOD_LABELS, PROJECT_STATUS_LABELS, statusLabel, statusTone, type Tone } from "@/lib/admin/documents.ts";
import { formatDate } from "@/lib/admin/format.ts";
import { getSupabaseEnv } from "@/lib/admin/supabase/env.ts";

export const metadata: Metadata = { title: "Chantier" };

interface TimelineEvent {
  key: string;
  date: string;
  order: number;
  label: string;
  detail?: string | null;
  href?: string;
  cents?: number;
  badge?: { tone: Tone; text: string };
}

export default async function ProjectPage({ params }: PageProps<"/lyrtechadmin/chantiers/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const [dossier, clients] = await Promise.all([getProjectDossier(supabase, id), listClients(supabase, { includeArchived: true })]);
  if (!dossier) notFound();
  const { project, documents, payments, attachments, releases, contracts, retentionHeldCents } = dossier;
  const thumbs = await signedUrls(
    supabase,
    attachments.filter((a) => isImage(a.mime_type)).map((a) => a.storage_path),
  );
  const lockedDocs = new Set(documents.filter((d) => (d.type === "facture" || d.type === "avoir") && d.status === "emis").map((d) => d.id));
  const today = todayInMorocco();
  const hasFinalPv = attachments.some((a) => a.category === "pv_reception_definitive");

  // Chronologie du dossier : devis (révisions) -> avenants -> BC -> factures -> paiements -> avoirs -> PV -> pièces
  const ORDER = { devis: 1, bon_commande: 3, facture: 4, avoir: 6 } as const;
  const events: TimelineEvent[] = [
    ...documents.map<TimelineEvent>((d) => ({
      key: d.id,
      date: d.issue_date,
      order: d.type === "devis" && d.amendment_index ? 2 : ORDER[d.type],
      label: `${documentKindLabel(d)} ${d.number ?? "(brouillon)"}`,
      detail: [d.title, d.client_order_number ? `BC client ${d.client_order_number}` : null].filter(Boolean).join(" · "),
      href: `/lyrtechadmin/documents/${d.id}`,
      cents: d.type === "avoir" ? -d.total_ttc_cents : d.total_ttc_cents,
      badge: { tone: statusTone(d.status), text: statusLabel(d.type, d.status) },
    })),
    ...payments.map<TimelineEvent>((p) => ({
      key: p.id,
      date: p.paid_on,
      order: 5,
      label: `Paiement ${PAYMENT_METHOD_LABELS[p.method].toLowerCase()} · ${p.invoice.number ?? ""}`,
      detail: p.reference,
      href: `/lyrtechadmin/documents/${p.invoice.id}`,
      cents: p.amount_cents,
    })),
    ...releases.map<TimelineEvent>((r) => ({
      key: r.id,
      date: r.released_on,
      order: 8,
      label: `Retenue de garantie libérée · ${r.invoice.number ?? ""}`,
      href: `/lyrtechadmin/documents/${r.invoice.id}`,
      cents: r.amount_cents,
    })),
    ...attachments.map<TimelineEvent>((a) => ({
      key: a.id,
      date: a.document_date ?? a.created_at.slice(0, 10),
      order: a.category.startsWith("pv_") ? 7 : 9,
      label: `${ATTACHMENT_CATEGORY_LABELS[a.category]} · ${a.file_name}`,
      detail: a.note,
      href: `/lyrtechadmin/pieces/${a.id}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);

  const totals = contracts.reduce(
    (s, c) => ({ ht: s.ht + (c.status?.contract_ht ?? 0), invoiced: s.invoiced + (c.status?.invoiced_ht ?? 0), remaining: s.remaining + (c.status?.remaining_ht ?? 0) }),
    { ht: 0, invoiced: 0, remaining: 0 },
  );

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {project.name}
            <Badge tone={project.status === "receptionne" ? "success" : project.status === "annule" ? "danger" : "neutral"}>{PROJECT_STATUS_LABELS[project.status]}</Badge>
          </span>
        }
        subtitle={project.client ? <Link href={`/lyrtechadmin/clients/${project.client.id}`}>{project.client.name}</Link> : null}
        back={{ href: "/lyrtechadmin/chantiers", label: "Chantiers" }}
        actions={
          <>
            <Link href={`/lyrtechadmin/devis/nouveau?chantier=${project.id}`} className={buttonClass.primary}>
              Nouveau devis
            </Link>
            <Link href={`/lyrtechadmin/factures/nouveau?chantier=${project.id}`} className={buttonClass.secondary}>
              Nouvelle facture
            </Link>
          </>
        }
      />
      <dl className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Kpi label="Marchés acceptés (HT, avenants compris)" cents={totals.ht} />
        <Kpi label="Facturé HT (avoirs déduits)" cents={totals.invoiced} />
        <Kpi label="Reste à facturer HT" cents={totals.remaining} />
        <Kpi label="Retenue de garantie non libérée" cents={retentionHeldCents} />
      </dl>
      {project.provisional_acceptance_on || project.final_acceptance_on ? (
        <p className="mb-5 text-encre-2">
          {project.provisional_acceptance_on ? `Réception provisoire le ${formatDate(project.provisional_acceptance_on)}. ` : ""}
          {project.final_acceptance_on ? `Réception définitive le ${formatDate(project.final_acceptance_on)}.` : ""}
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid h-fit gap-5">
          <Card title="Dossier chronologique">
            {events.length ? (
              <ol className="grid gap-0">
                {events.map((e) => (
                  <li key={e.key} className="grid grid-cols-[5.5rem_1fr_auto] items-start gap-3 border-t border-beton-3/60 py-2 first:border-t-0">
                    <span className="tabular-nums text-encre-2">{formatDate(e.date)}</span>
                    <span className="min-w-0">
                      {e.href ? (
                        <a href={e.href} className="hover:text-lime" target={e.href.startsWith("/lyrtechadmin/pieces/") ? "_blank" : undefined} rel="noopener">
                          {e.label}
                        </a>
                      ) : (
                        e.label
                      )}
                      {e.badge ? (
                        <span className="ml-2">
                          <Badge tone={e.badge.tone}>{e.badge.text}</Badge>
                        </span>
                      ) : null}
                      {e.detail ? <span className="block text-xs text-encre-2">{e.detail}</span> : null}
                    </span>
                    <span className="text-right">{e.cents !== undefined ? <Money cents={e.cents} /> : null}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-encre-2">Aucun document pour ce chantier.</p>
            )}
          </Card>

          {contracts.length ? (
            <Card title="Marchés">
              <ul className="grid gap-2">
                {contracts.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/lyrtechadmin/documents/${c.id}`} className="font-medium hover:text-lime">
                      {c.number} {c.title ? <span className="font-normal text-encre-2">· {c.title}</span> : null}
                    </Link>
                    <span className="text-encre-2">
                      Marché <Money cents={c.status?.contract_ht ?? 0} /> HT · facturé <Money cents={c.status?.invoiced_ht ?? 0} /> · reste{" "}
                      <Money cents={c.status?.remaining_ht ?? 0} />
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="PV, photos et documents du chantier">
            <Attachments
              items={attachments.map((a) => ({ ...a, thumbUrl: thumbs.get(a.storage_path) ?? null, locked: !!a.document_id && lockedDocs.has(a.document_id) }))}
              target={{ projectId: project.id }}
              categories={attachmentCategoriesFor({ project: true })}
              supabase={getSupabaseEnv()}
            />
          </Card>

          {retentionHeldCents > 0 ? (
            <Card title="Retenue de garantie">
              {hasFinalPv ? (
                <ReleaseRetentionForm projectId={project.id} today={today} />
              ) : (
                <p className="text-encre-2">
                  <Money cents={retentionHeldCents} /> MAD retenus. La libération exige le PV de réception définitive signé (à déposer ci-dessus).
                </p>
              )}
            </Card>
          ) : null}
        </div>
        <Card title="Fiche">
          <ProjectForm project={project} clients={clients.map((c) => ({ id: c.id, name: c.name }))} />
        </Card>
      </div>
    </>
  );
}

function Kpi({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="rounded-[2px] border border-beton-3 p-3">
      <dt className="text-xs text-encre-2">{label}</dt>
      <dd className="text-lg font-semibold">
        <Money cents={cents} />
      </dd>
    </div>
  );
}
