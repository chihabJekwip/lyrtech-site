import "server-only";
import { buildPdfData } from "@/pdf/data";
import { renderDocumentPdf } from "@/pdf/render";
import { getDocumentFull, getSettings } from "../data.ts";
import type { SupabaseServerClient } from "../supabase/server.ts";
import type { ClientSnapshot } from "../types.ts";
import type { JournalBalance, JournalDocument, JournalLine, JournalPayment } from "./journal.ts";
import { paymentsSheet, salesSheet } from "./journal.ts";
import { toCsv, toXlsx } from "./spreadsheet.ts";
import { createZip, type ZipEntry } from "./zip.ts";

type Db = SupabaseServerClient;

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

interface DocRow {
  id: string;
  type: "facture" | "avoir";
  invoice_kind: JournalDocument["invoice_kind"];
  situation_index: number | null;
  number: string;
  issue_date: string;
  client_snapshot: ClientSnapshot | null;
  retention_cents: number;
  source: { number: string | null } | null;
  lines: (JournalLine & { position: number })[];
}

const DOC_COLUMNS =
  "id, type, invoice_kind, situation_index, number, issue_date, client_snapshot, retention_cents, source:documents!source_id(number), lines:document_lines(position, kind, quantity, unit_price_cents, discount_pct, vat_rate)";

function toJournal(d: DocRow): JournalDocument {
  return {
    id: d.id,
    type: d.type,
    invoice_kind: d.invoice_kind,
    situation_index: d.situation_index,
    number: d.number,
    issue_date: d.issue_date,
    client_name: d.client_snapshot?.name ?? "",
    client_ice: d.client_snapshot?.ice ?? null,
    source_number: d.source?.number ?? null,
    retention_cents: Number(d.retention_cents),
    lines: [...d.lines].sort((a, b) => a.position - b.position).map((l) => ({ ...l, unit_price_cents: Number(l.unit_price_cents) })),
  };
}

async function inChunks<T>(ids: string[], fn: (chunk: string[]) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 150) out.push(...(await fn(ids.slice(i, i + 150))));
  return out;
}

export interface ExportResult {
  zip: Uint8Array;
  invoices: number;
  creditNotes: number;
  payments: number;
}

/** Export d'une période : PDF des factures et avoirs émis, récapitulatif des ventes et des paiements (CSV et XLSX) */
export async function buildPeriodExport(db: Db, from: string, to: string): Promise<ExportResult> {
  const { data: docs, error } = await db
    .from("documents")
    .select(DOC_COLUMNS)
    .in("type", ["facture", "avoir"])
    .eq("status", "emis")
    .gte("issue_date", from)
    .lte("issue_date", to)
    .order("type")
    .order("sequence");
  fail(error);
  const journal = ((docs ?? []) as unknown as DocRow[]).map(toJournal).sort((a, b) => a.issue_date.localeCompare(b.issue_date) || a.number.localeCompare(b.number));
  const invoiceIds = journal.filter((d) => d.type === "facture").map((d) => d.id);

  // Situation des factures à la date de fin : paiements, avoirs et libérations de retenue jusqu'à cette date
  const [paid, credited, released] = await Promise.all([
    inChunks(invoiceIds, async (ids) => {
      const r = await db.from("payments").select("document_id, amount_cents").in("document_id", ids).lte("paid_on", to);
      fail(r.error);
      return (r.data ?? []) as { document_id: string; amount_cents: number }[];
    }),
    inChunks(invoiceIds, async (ids) => {
      const r = await db.from("documents").select("source_id, total_ttc_cents").eq("type", "avoir").eq("status", "emis").in("source_id", ids).lte("issue_date", to);
      fail(r.error);
      return (r.data ?? []) as { source_id: string; total_ttc_cents: number }[];
    }),
    inChunks(invoiceIds, async (ids) => {
      const r = await db.from("retention_releases").select("invoice_id, amount_cents").in("invoice_id", ids).lte("released_on", to);
      fail(r.error);
      return (r.data ?? []) as { invoice_id: string; amount_cents: number }[];
    }),
  ]);
  const balances = new Map<string, JournalBalance>(invoiceIds.map((id) => [id, { paidCents: 0, creditedCents: 0, releasedCents: 0 }]));
  for (const p of paid) balances.get(p.document_id)!.paidCents += Number(p.amount_cents);
  for (const a of credited) balances.get(a.source_id)!.creditedCents += Number(a.total_ttc_cents);
  for (const r of released) balances.get(r.invoice_id)!.releasedCents += Number(r.amount_cents);

  // Encaissements de la période (sur des factures éventuellement émises avant)
  const { data: pays, error: payError } = await db
    .from("payments")
    .select("paid_on, amount_cents, method, reference, document_id")
    .gte("paid_on", from)
    .lte("paid_on", to)
    .order("paid_on")
    .order("created_at");
  fail(payError);
  const payRows = (pays ?? []) as { paid_on: string; amount_cents: number; method: JournalPayment["method"]; reference: string | null; document_id: string }[];
  const known = new Map(journal.map((d) => [d.id, d]));
  const missing = [...new Set(payRows.map((p) => p.document_id).filter((id) => !known.has(id)))];
  for (const d of await inChunks(missing, async (ids) => {
    const r = await db.from("documents").select(DOC_COLUMNS).in("id", ids);
    fail(r.error);
    return ((r.data ?? []) as unknown as DocRow[]).map(toJournal);
  }))
    known.set(d.id, d);
  const payments: JournalPayment[] = payRows.map((p) => ({ ...p, amount_cents: Number(p.amount_cents), invoice: known.get(p.document_id)! }));

  const sales = salesSheet(journal, balances, to);
  const cash = paymentsSheet(payments);
  const label = `${from}_${to}`;
  const entries: ZipEntry[] = [
    { name: `ventes_${label}.csv`, data: toCsv(sales) },
    { name: `paiements_${label}.csv`, data: toCsv(cash) },
    { name: `recapitulatif_${label}.xlsx`, data: toXlsx([sales, cash]) },
  ];

  // PDF des pièces émises (rendus depuis les données figées à l'émission)
  const settings = await getSettings(db);
  for (const d of journal) {
    const full = await getDocumentFull(db, d.id);
    if (!full || !settings) continue;
    const pdf = await renderDocumentPdf(buildPdfData(full, settings));
    entries.push({ name: `${d.type === "avoir" ? "avoirs" : "factures"}/${d.number}.pdf`, data: new Uint8Array(pdf) });
  }

  return {
    zip: createZip(entries),
    invoices: journal.filter((d) => d.type === "facture").length,
    creditNotes: journal.filter((d) => d.type === "avoir").length,
    payments: payments.length,
  };
}
