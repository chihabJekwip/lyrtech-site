import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SituationEditor, type SituationEditorLine } from "@/components/admin/SituationEditor";
import { Alert, Money, PageHeader } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getDocumentFull, getSituationContext } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Situation de travaux" };

/** Saisie d'une facture de situation sur le marché d'un devis accepté (?facture= pour reprendre un brouillon) */
export default async function SituationPage({ params, searchParams }: PageProps<"/lyrtechadmin/documents/[id]/situation">) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const invoiceId = typeof query.facture === "string" && isUuid(query.facture) ? query.facture : null;
  const [full, context, invoice] = await Promise.all([
    getDocumentFull(supabase, id),
    getSituationContext(supabase, id),
    invoiceId ? getDocumentFull(supabase, invoiceId) : Promise.resolve(null),
  ]);
  if (!full || !context) notFound();
  const { doc, contractStatus, contractDocs } = full;
  const back = { href: `/lyrtechadmin/documents/${id}`, label: `Devis ${doc.number}` };

  if (doc.type !== "devis" || doc.status !== "accepte" || doc.contract_id) {
    return (
      <>
        <PageHeader title="Situation de travaux" back={back} />
        <Alert tone="warning">Une situation se rattache à un devis d&apos;origine accepté.</Alert>
      </>
    );
  }
  if (invoice && (invoice.doc.contract_id !== id || invoice.doc.invoice_kind !== "situation" || invoice.doc.status !== "brouillon")) notFound();

  const labels = new Map<string, string>([[doc.id, ""]]);
  for (const d of contractDocs) if (d.type === "devis" && d.amendment_index) labels.set(d.id, `Avenant n° ${d.amendment_index} – ${d.number}`);
  const lines: SituationEditorLine[] = context.lines.map((l) => ({
    id: l.id,
    designation: l.designation,
    vatRate: String(l.vat_rate),
    lineHtCents: Number(l.line_ht),
    previousPct: String(l.previous_pct),
    previousHtCents: Number(l.previous_ht),
    section: l.section,
    documentLabel: labels.get(l.document_id) ?? "",
  }));
  const initialProgress = Object.fromEntries((invoice?.situationLines ?? []).map((s) => [s.source_line_id, String(s.progress_pct)]));
  const nextIndex = contractDocs.filter((d) => d.invoice_kind === "situation").reduce((m, d) => Math.max(m, d.situation_index ?? 0), 0) + 1;

  return (
    <>
      <PageHeader
        title={invoice ? `Situation n° ${invoice.doc.situation_index} (brouillon)` : `Nouvelle situation n° ${nextIndex}`}
        subtitle={
          <>
            {doc.title ? `${doc.title} · ` : ""}Marché <Money cents={contractStatus?.contract_ht ?? 0} /> MAD HT · reste à facturer{" "}
            <Money cents={contractStatus?.remaining_ht ?? 0} /> MAD HT
          </>
        }
        back={back}
      />
      <SituationEditor
        contractId={id}
        invoiceId={invoice?.doc.id ?? null}
        lines={lines}
        deposits={context.deposits}
        previousDeductions={context.previous_deductions}
        initialMode={invoice?.doc.progress_mode ?? "ligne"}
        initialProgress={initialProgress}
        backHref={invoice ? `/lyrtechadmin/documents/${invoice.doc.id}` : back.href}
      />
    </>
  );
}
