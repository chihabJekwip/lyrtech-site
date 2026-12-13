import "server-only";
import type { DocumentStatus, DocumentType } from "./documents.ts";
import type { SupabaseServerClient } from "./supabase/server.ts";
import type {
  AttachmentRow,
  AuditLogRow,
  CatalogItemRow,
  ClientRow,
  ClosedPeriodRow,
  CompanySettingsRow,
  ContractStatus,
  DocumentLineRow,
  DocumentRow,
  InvoiceBalanceRow,
  PaymentRow,
  PaymentScheduleLineRow,
  ProjectRow,
  RetentionReleaseRow,
  SituationLineRow,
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
  | "id"
  | "type"
  | "status"
  | "number"
  | "title"
  | "issue_date"
  | "valid_until"
  | "due_date"
  | "total_ht_cents"
  | "total_ttc_cents"
  | "created_at"
  | "invoice_kind"
  | "situation_index"
  | "amendment_index"
  | "contract_id"
  | "revision"
  | "retention_cents"
  | "client_order_number"
  | "source_id"
> & {
  client: { id: string; name: string } | null;
  project: { id: string; name: string } | null;
  balance?: Pick<InvoiceBalanceRow, "balance_cents" | "payment_status"> | null;
};

const LIST_COLUMNS =
  "id, type, status, number, title, issue_date, valid_until, due_date, total_ht_cents, total_ttc_cents, created_at, invoice_kind, situation_index, amendment_index, contract_id, revision, retention_cents, client_order_number, source_id, client:clients(id, name), project:projects(id, name)";

export async function listDocuments(
  db: Db,
  opts: { type?: DocumentType; status?: DocumentStatus; clientId?: string; projectId?: string; contractId?: string; limit?: number; hideReplaced?: boolean } = {},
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
  if (opts.contractId) query = query.or(`id.eq.${opts.contractId},contract_id.eq.${opts.contractId}`);
  if (opts.hideReplaced && !opts.status) query = query.neq("status", "remplace");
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

type DocRef = Pick<DocumentRow, "id" | "type" | "number" | "status" | "total_ht_cents" | "total_ttc_cents" | "invoice_kind" | "situation_index" | "amendment_index" | "revision" | "issue_date" | "title">;
const DOC_REF = "id, type, number, status, total_ht_cents, total_ttc_cents, invoice_kind, situation_index, amendment_index, revision, issue_date, title";

export interface DocumentFull {
  doc: DocumentRow;
  lines: DocumentLineRow[];
  client: ClientRow | null;
  project: ProjectRow | null;
  source: Pick<DocumentRow, "id" | "type" | "number" | "status" | "invoice_kind"> | null;
  derived: DocRef[];
  payments: PaymentRow[];
  balance: InvoiceBalanceRow | null;
  // V2
  schedule: PaymentScheduleLineRow[];
  situationLines: SituationLineRow[];
  attachments: AttachmentRow[];
  /** Toutes les versions du devis (original et révisions), du plus ancien au plus récent */
  versions: DocRef[];
  /** Marché auquel le document se rattache (devis d'origine accepté), ou le document lui-même s'il en est un */
  contract: (DocRef & Pick<DocumentRow, "retention_pct" | "retention_cap_pct" | "retention_base">) | null;
  contractStatus: ContractStatus | null;
  /** Documents du marché : avenants, BC, factures, avoirs */
  contractDocs: DocRef[];
  /** Échéancier du devis d'origine et de ses avenants acceptés, avec la facture d'acompte de chaque échéance */
  contractSchedule: (PaymentScheduleLineRow & { documentNumber: string | null; invoice: DocRef | null })[];
  releases: RetentionReleaseRow[];
  audit: AuditLogRow[];
}

export async function getDocumentFull(db: Db, id: string, opts: { audit?: boolean } = {}): Promise<DocumentFull | null> {
  const { data: doc, error } = await db.from("documents").select("*").eq("id", id).maybeSingle();
  fail(error);
  if (!doc) return null;
  const d = doc as DocumentRow;
  const rootId = d.type === "devis" ? (d.revision_root_id ?? d.id) : null;
  const contractId = d.contract_id ?? (d.type === "devis" && d.status === "accepte" ? d.id : null);
  const empty = Promise.resolve({ data: null, error: null });
  const [lines, client, project, source, derived, payments, balance, schedule, situationLines, attachments, versions, releases, audit] = await Promise.all([
    db.from("document_lines").select("*").eq("document_id", id).order("position"),
    db.from("clients").select("*").eq("id", d.client_id).maybeSingle(),
    d.project_id ? db.from("projects").select("*").eq("id", d.project_id).maybeSingle() : empty,
    d.source_id ? db.from("documents").select("id, type, number, status, invoice_kind").eq("id", d.source_id).maybeSingle() : empty,
    db.from("documents").select(DOC_REF).eq("source_id", id).order("created_at"),
    d.type === "facture" ? db.from("payments").select("*").eq("document_id", id).order("paid_on") : Promise.resolve({ data: [], error: null }),
    d.type === "facture" && d.status === "emis" ? db.from("invoice_balances").select("*").eq("document_id", id).maybeSingle() : empty,
    db.from("payment_schedule_lines").select("*").eq("document_id", id).order("position"),
    d.invoice_kind === "situation" ? db.from("situation_lines").select("*").eq("document_id", id).order("position") : Promise.resolve({ data: [], error: null }),
    db.from("attachments").select("*").eq("document_id", id).order("created_at"),
    rootId ? db.from("documents").select(DOC_REF).or(`id.eq.${rootId},revision_root_id.eq.${rootId}`).order("revision") : Promise.resolve({ data: [], error: null }),
    d.type === "facture" ? db.from("retention_releases").select("*").eq("invoice_id", id).order("released_on") : Promise.resolve({ data: [], error: null }),
    opts.audit ? db.from("audit_log").select("*").eq("document_id", id).order("at", { ascending: false }).limit(200) : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [lines, client, project, source, derived, payments, balance, schedule, situationLines, attachments, versions, releases, audit]) fail(r.error);

  let contract: DocumentFull["contract"] = null;
  let contractStatus: ContractStatus | null = null;
  let contractDocs: DocRef[] = [];
  let contractSchedule: DocumentFull["contractSchedule"] = [];
  if (contractId) {
    const [c, st, docs] = await Promise.all([
      db.from("documents").select(`${DOC_REF}, retention_pct, retention_cap_pct, retention_base`).eq("id", contractId).maybeSingle(),
      db.rpc("contract_status", { p_contract_id: contractId }),
      db.from("documents").select(`${DOC_REF}, schedule_line_id, contract_id`).eq("contract_id", contractId).order("issue_date").order("created_at"),
    ]);
    for (const r of [c, st, docs]) fail(r.error);
    contract = c.data as DocumentFull["contract"];
    contractStatus = st.data as ContractStatus | null;
    const all = (docs.data ?? []) as (DocRef & { schedule_line_id: string | null })[];
    contractDocs = all;
    const scheduleDocs = [contract, ...all.filter((x) => x.type === "devis" && x.status === "accepte")].filter(Boolean) as DocRef[];
    const { data: sched, error: schedError } = await db
      .from("payment_schedule_lines")
      .select("*")
      .in(
        "document_id",
        scheduleDocs.map((x) => x.id),
      )
      .order("position");
    fail(schedError);
    const order = new Map(scheduleDocs.map((x, i) => [x.id, i]));
    contractSchedule = ((sched ?? []) as PaymentScheduleLineRow[])
      .sort((a, b) => (order.get(a.document_id) ?? 0) - (order.get(b.document_id) ?? 0) || a.position - b.position)
      .map((line) => {
        const invoices = all.filter((x) => x.schedule_line_id === line.id);
        return {
          ...line,
          documentNumber: scheduleDocs.find((x) => x.id === line.document_id)?.number ?? null,
          invoice: invoices.find((x) => x.status === "brouillon") ?? invoices[invoices.length - 1] ?? null,
        };
      });
  }

  return {
    doc: d,
    lines: (lines.data ?? []) as DocumentLineRow[],
    client: client.data as ClientRow | null,
    project: project.data as ProjectRow | null,
    source: source.data as DocumentFull["source"],
    derived: (derived.data ?? []) as DocRef[],
    payments: (payments.data ?? []) as PaymentRow[],
    balance: balance.data as InvoiceBalanceRow | null,
    schedule: (schedule.data ?? []) as PaymentScheduleLineRow[],
    situationLines: (situationLines.data ?? []) as SituationLineRow[],
    attachments: (attachments.data ?? []) as AttachmentRow[],
    versions: (versions.data ?? []) as DocRef[],
    contract,
    contractStatus,
    contractDocs,
    contractSchedule,
    releases: (releases.data ?? []) as RetentionReleaseRow[],
    audit: (audit.data ?? []) as AuditLogRow[],
  };
}

export interface SituationContext {
  lines: {
    id: string;
    document_id: string;
    ord: number;
    section: string | null;
    designation: string;
    vat_rate: number | string;
    line_ht: number;
    previous_pct: number | string;
    previous_ht: number;
  }[];
  deposits: Record<string, number>;
  previous_deductions: Record<string, number>;
}

export async function getSituationContext(db: Db, contractId: string): Promise<SituationContext | null> {
  const { data, error } = await db.rpc("situation_context", { p_contract_id: contractId });
  fail(error);
  return data as SituationContext | null;
}

export interface ProjectDossier {
  project: ProjectWithClient;
  documents: DocumentListItem[];
  payments: (PaymentRow & { invoice: { id: string; number: string | null } })[];
  attachments: AttachmentRow[];
  releases: (RetentionReleaseRow & { invoice: { id: string; number: string | null } })[];
  contracts: { id: string; number: string | null; title: string | null; status: ContractStatus | null }[];
  retentionHeldCents: number;
}

/** Dossier complet d'un chantier : documents, paiements, pièces, retenues, marchés */
export async function getProjectDossier(db: Db, projectId: string): Promise<ProjectDossier | null> {
  const project = await getProject(db, projectId);
  if (!project) return null;
  const documents = await listDocuments(db, { projectId, limit: 1000 });
  const invoiceIds = documents.filter((d) => d.type === "facture").map((d) => d.id);
  const [payments, attachments, releases] = await Promise.all([
    invoiceIds.length
      ? db.from("payments").select("*, invoice:documents(id, number)").in("document_id", invoiceIds).order("paid_on")
      : Promise.resolve({ data: [], error: null }),
    db.from("attachments").select("*").eq("project_id", projectId).order("created_at"),
    invoiceIds.length
      ? db.from("retention_releases").select("*, invoice:documents(id, number)").in("invoice_id", invoiceIds).order("released_on")
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [payments, attachments, releases]) fail(r.error);
  const contractDocs = documents.filter((d) => d.type === "devis" && d.status === "accepte" && !d.contract_id);
  const statuses = await Promise.all(contractDocs.map((c) => db.rpc("contract_status", { p_contract_id: c.id })));
  for (const r of statuses) fail(r.error);
  const held = await getBalances(
    db,
    documents.filter((d) => d.type === "facture" && d.status === "emis").map((d) => d.id),
  );
  return {
    project,
    documents,
    payments: (payments.data ?? []) as ProjectDossier["payments"],
    attachments: (attachments.data ?? []) as AttachmentRow[],
    releases: (releases.data ?? []) as ProjectDossier["releases"],
    contracts: contractDocs.map((c, i) => ({ id: c.id, number: c.number, title: c.title, status: statuses[i].data as ContractStatus | null })),
    retentionHeldCents: [...held.values()].reduce((s, b) => s + Number(b.retention_held_cents ?? 0), 0),
  };
}

export interface SearchResult {
  kind: "client" | "chantier" | "document" | "paiement" | "piece";
  id: string;
  label: string;
  detail: string | null;
  amount_cents: number | null;
  on_date: string | null;
  target_id: string | null;
}

export async function searchAll(db: Db, text: string, amountCents: number | null): Promise<SearchResult[]> {
  const { data, error } = await db.rpc("search_admin", { p_q: text, p_amount_cents: amountCents });
  fail(error);
  return (data ?? []) as SearchResult[];
}

export async function listClosedPeriods(db: Db): Promise<ClosedPeriodRow[]> {
  const { data, error } = await db.from("closed_periods").select("*").order("month", { ascending: false });
  fail(error);
  return (data ?? []) as ClosedPeriodRow[];
}

export async function listAudit(db: Db, opts: { table?: string; limit?: number } = {}): Promise<AuditLogRow[]> {
  let query = db.from("audit_log").select("*").order("at", { ascending: false });
  if (opts.table) query = query.eq("table_name", opts.table);
  const { data, error } = await query.limit(opts.limit ?? 200);
  fail(error);
  return (data ?? []) as AuditLogRow[];
}

/** URLs signées de courte durée (affichage des miniatures et des pièces) */
export async function signedUrls(db: Db, paths: string[], seconds = 300): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!paths.length) return map;
  const { data, error } = await db.storage.from("documents").createSignedUrls(paths, seconds);
  if (error) return map;
  for (const row of data ?? []) if (row.path && row.signedUrl) map.set(row.path, row.signedUrl);
  return map;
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
