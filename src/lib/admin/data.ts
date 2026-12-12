import "server-only";
import type { DocumentStatus, DocumentType } from "./documents.ts";
import type { SupabaseServerClient } from "./supabase/server.ts";
import type {
  CatalogItemRow,
  ClientRow,
  CompanySettingsRow,
  DocumentLineRow,
  DocumentRow,
  InvoiceBalanceRow,
  PaymentRow,
  ProjectRow,
} from "./types.ts";

/** Lectures de l'administration. Toutes passent par la session de l'utilisateur (RLS). */

type Db = SupabaseServerClient;

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function getSettings(db: Db): Promise<CompanySettingsRow | null> {
  const { data, error } = await db.from("company_settings").select("*").maybeSingle();
  fail(error);
  return data as CompanySettingsRow | null;
}

export async function listClients(db: Db, opts: { q?: string; includeArchived?: boolean } = {}): Promise<ClientRow[]> {
  let query = db.from("clients").select("*").order("name");
  if (!opts.includeArchived) query = query.eq("archived", false);
  if (opts.q) {
    // Caractères réservés de la syntaxe de filtre PostgREST retirés de la recherche
    const q = opts.q.replace(/[%,()"\\*:]/g, " ").trim();
    if (q) query = query.or(`name.ilike.%${q}%,contact_name.ilike.%${q}%,ice.ilike.%${q}%,city.ilike.%${q}%,email.ilike.%${q}%`);
  }
  const { data, error } = await query.limit(500);
  fail(error);
  return (data ?? []) as ClientRow[];
}

export async function getClient(db: Db, id: string): Promise<ClientRow | null> {
  const { data, error } = await db.from("clients").select("*").eq("id", id).maybeSingle();
  fail(error);
  return data as ClientRow | null;
}

export async function listCatalog(db: Db, opts: { activeOnly?: boolean } = {}): Promise<CatalogItemRow[]> {
  let query = db.from("catalog_items").select("*").order("trade", { nullsFirst: false }).order("designation");
  if (opts.activeOnly) query = query.eq("active", true);
  const { data, error } = await query.limit(2000);
  fail(error);
  return (data ?? []) as CatalogItemRow[];
}

export async function getCatalogItem(db: Db, id: string): Promise<CatalogItemRow | null> {
  const { data, error } = await db.from("catalog_items").select("*").eq("id", id).maybeSingle();
  fail(error);
  return data as CatalogItemRow | null;
}

export type ProjectWithClient = ProjectRow & { client: { id: string; name: string } | null };

export async function listProjects(db: Db, opts: { clientId?: string } = {}): Promise<ProjectWithClient[]> {
  let query = db.from("projects").select("*, client:clients(id, name)").order("created_at", { ascending: false });
  if (opts.clientId) query = query.eq("client_id", opts.clientId);
  const { data, error } = await query.limit(1000);
  fail(error);
  return (data ?? []) as ProjectWithClient[];
}

export async function getProject(db: Db, id: string): Promise<ProjectWithClient | null> {
  const { data, error } = await db.from("projects").select("*, client:clients(id, name)").eq("id", id).maybeSingle();
  fail(error);
  return data as ProjectWithClient | null;
}

export type DocumentListItem = Pick<
  DocumentRow,
  "id" | "type" | "status" | "number" | "title" | "issue_date" | "valid_until" | "due_date" | "total_ht_cents" | "total_ttc_cents" | "created_at"
> & {
  client: { id: string; name: string } | null;
  project: { id: string; name: string } | null;
  balance?: Pick<InvoiceBalanceRow, "balance_cents" | "payment_status"> | null;
};

const LIST_COLUMNS =
  "id, type, status, number, title, issue_date, valid_until, due_date, total_ht_cents, total_ttc_cents, created_at, client:clients(id, name), project:projects(id, name)";

export async function listDocuments(
  db: Db,
  opts: { type?: DocumentType; status?: DocumentStatus; clientId?: string; projectId?: string; limit?: number } = {},
): Promise<DocumentListItem[]> {
  let query = db
    .from("documents")
    .select(LIST_COLUMNS)
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (opts.type) query = query.eq("type", opts.type);
  if (opts.status) query = query.eq("status", opts.status);
  if (opts.clientId) query = query.eq("client_id", opts.clientId);
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  const { data, error } = await query.limit(opts.limit ?? 500);
  fail(error);
  const docs = (data ?? []) as unknown as DocumentListItem[];
  const invoiceIds = docs.filter((d) => d.type === "facture" && d.status === "emis").map((d) => d.id);
  if (invoiceIds.length) {
    const balances = await getBalances(db, invoiceIds);
    for (const d of docs) d.balance = balances.get(d.id) ?? null;
  }
  return docs;
}

export async function getBalances(db: Db, ids: string[]): Promise<Map<string, InvoiceBalanceRow>> {
  const map = new Map<string, InvoiceBalanceRow>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db.from("invoice_balances").select("*").in("document_id", ids.slice(i, i + 200));
    fail(error);
    for (const row of (data ?? []) as InvoiceBalanceRow[]) map.set(row.document_id, row);
  }
  return map;
}

export interface DocumentFull {
  doc: DocumentRow;
  lines: DocumentLineRow[];
  client: ClientRow | null;
  project: ProjectRow | null;
  source: Pick<DocumentRow, "id" | "type" | "number" | "status"> | null;
  derived: Pick<DocumentRow, "id" | "type" | "number" | "status" | "total_ttc_cents">[];
  payments: PaymentRow[];
  balance: InvoiceBalanceRow | null;
}

export async function getDocumentFull(db: Db, id: string): Promise<DocumentFull | null> {
  const { data: doc, error } = await db.from("documents").select("*").eq("id", id).maybeSingle();
  fail(error);
  if (!doc) return null;
  const d = doc as DocumentRow;
  const [lines, client, project, source, derived, payments, balance] = await Promise.all([
    db.from("document_lines").select("*").eq("document_id", id).order("position"),
    db.from("clients").select("*").eq("id", d.client_id).maybeSingle(),
    d.project_id ? db.from("projects").select("*").eq("id", d.project_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    d.source_id ? db.from("documents").select("id, type, number, status").eq("id", d.source_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    db.from("documents").select("id, type, number, status, total_ttc_cents").eq("source_id", id).order("created_at"),
    d.type === "facture" ? db.from("payments").select("*").eq("document_id", id).order("paid_on") : Promise.resolve({ data: [], error: null }),
    d.type === "facture" && d.status === "emis"
      ? db.from("invoice_balances").select("*").eq("document_id", id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  for (const r of [lines, client, project, source, derived, payments, balance]) fail(r.error);
  return {
    doc: d,
    lines: (lines.data ?? []) as DocumentLineRow[],
    client: client.data as ClientRow | null,
    project: project.data as ProjectRow | null,
    source: source.data as DocumentFull["source"],
    derived: (derived.data ?? []) as DocumentFull["derived"],
    payments: (payments.data ?? []) as PaymentRow[],
    balance: balance.data as InvoiceBalanceRow | null,
  };
}

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Date du jour à Casablanca (AAAA-MM-JJ) */
export function todayInMorocco(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export interface DashboardStats {
  pendingQuotes: { count: number; ttcCents: number; overdue: number };
  unpaidInvoices: { count: number; balanceCents: number; overdue: number };
  month: { label: string; htCents: number; ttcCents: number; invoices: number };
  recent: DocumentListItem[];
  toFollowUp: DocumentListItem[];
  overdueInvoices: DocumentListItem[];
}

export async function getDashboard(db: Db): Promise<DashboardStats> {
  const today = todayInMorocco();
  const [y, m] = today.split("-").map(Number);
  const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const nextMonth = isoDate(new Date(y, m, 1));

  const [quotes, invoices, monthDocs, recent] = await Promise.all([
    listDocuments(db, { type: "devis", status: "envoye" }),
    listDocuments(db, { type: "facture", status: "emis", limit: 2000 }),
    db
      .from("documents")
      .select("type, total_ht_cents, total_ttc_cents")
      .in("type", ["facture", "avoir"])
      .eq("status", "emis")
      .gte("issue_date", monthStart)
      .lt("issue_date", nextMonth),
    listDocuments(db, { limit: 8 }),
  ]);
  fail(monthDocs.error);

  const unpaid = invoices.filter((d) => d.balance && d.balance.payment_status !== "payee");
  const overdueInvoices = unpaid.filter((d) => d.due_date && d.due_date < today);
  const toFollowUp = quotes.filter((d) => d.valid_until && d.valid_until < today);
  let htCents = 0;
  let ttcCents = 0;
  let count = 0;
  for (const row of (monthDocs.data ?? []) as { type: DocumentType; total_ht_cents: number; total_ttc_cents: number }[]) {
    const sign = row.type === "avoir" ? -1 : 1;
    htCents += sign * Number(row.total_ht_cents);
    ttcCents += sign * Number(row.total_ttc_cents);
    if (row.type === "facture") count++;
  }

  return {
    pendingQuotes: {
      count: quotes.length,
      ttcCents: quotes.reduce((s, d) => s + Number(d.total_ttc_cents), 0),
      overdue: toFollowUp.length,
    },
    unpaidInvoices: {
      count: unpaid.length,
      balanceCents: unpaid.reduce((s, d) => s + Number(d.balance?.balance_cents ?? 0), 0),
      overdue: overdueInvoices.length,
    },
    month: {
      label: new Intl.DateTimeFormat("fr-MA", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1))),
      htCents,
      ttcCents,
      invoices: count,
    },
    recent,
    toFollowUp: toFollowUp.slice(0, 8),
    overdueInvoices: overdueInvoices.slice(0, 8),
  };
}
