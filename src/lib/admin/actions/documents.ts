"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { parseScaled, scaledToString } from "../decimal.ts";
import { DOCUMENT_TYPES, isDocumentType, PAYMENT_METHOD_LABELS, type DocumentStatus, type DocumentType } from "../documents.ts";
import { parseCents } from "../money.ts";
import { DEFAULT_RETENTION_BASE, type RetentionBase } from "../retention.ts";
import { normalizeScheduleLine, validateSchedule, type ScheduleLine, type ScheduleModel, SCHEDULE_MODEL_LABELS } from "../schedule.ts";
import { dbMessage, field, isIsoDate, isUuid, type FormState } from "./shared.ts";

export interface DraftLineInput {
  kind: "article" | "section" | "texte" | "deduction";
  designation: string;
  description?: string | null;
  quantity: string;
  unit?: string | null;
  unit_price_cents: number;
  discount_pct?: string | null;
  vat_rate: string;
  catalog_item_id?: string | null;
}

export interface DraftInput {
  id?: string | null;
  type: DocumentType;
  client_id: string;
  project_id?: string | null;
  title?: string | null;
  issue_date?: string | null;
  valid_until?: string | null;
  due_date?: string | null;
  service_date?: string | null;
  payment_method?: string | null;
  client_reference?: string | null;
  intro?: string | null;
  conditions?: string | null;
  payment_terms?: string | null;
  notes?: string | null;
  internal_note?: string | null;
  /** V2 : échéancier (null = inchangé, [] = aucun) */
  schedule_model?: ScheduleModel | null;
  schedule?: ScheduleLine[] | null;
  /** V2 : retenue de garantie du devis d'origine (vide = désactivée) */
  retention_pct?: string | null;
  retention_cap_pct?: string | null;
  retention_base?: RetentionBase | null;
  /** V2 : facture d'un marché : appliquer la retenue prévue au devis */
  retention_enabled?: boolean | null;
  /** V2 : bon de commande du client */
  client_order_number?: string | null;
  client_order_date?: string | null;
  /** null pour une facture calculée par la base (acompte, situation, solde) : lignes inchangées */
  lines: DraftLineInput[] | null;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const date = (v: unknown) => (isIsoDate(v) ? v : null);

function normalizeDecimal(v: unknown, scale: number, min: bigint, max: bigint): string | null {
  const s = parseScaled(typeof v === "number" ? v : typeof v === "string" ? v : null, scale);
  if (s === null || s < min || s > max) return null;
  return scaledToString(s, scale);
}

/** Enregistre un brouillon (création ou modification) : validation ici, règles de gestion dans la base. */
export async function saveDocumentAction(input: DraftInput): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!input || typeof input !== "object") return { error: "Données invalides." };
  if (!isDocumentType(input.type)) return { error: "Type de document invalide." };
  const id = input.id && isUuid(input.id) ? input.id : null;
  if (!id && !["devis", "facture"].includes(input.type)) return { error: "Ce type de document se crée par transformation." };
  if (!isUuid(input.client_id)) return { error: "Choisissez un client.", fields: { client_id: "Client requis." } };
  if (input.project_id && !isUuid(input.project_id)) return { error: "Chantier invalide." };
  const computed = input.lines === null && !!id;
  if (!computed && (!Array.isArray(input.lines) || input.lines.length === 0)) return { error: "Ajoutez au moins une ligne." };
  if (!computed && input.lines!.length > 500) return { error: "500 lignes au maximum." };
  const method = text(input.payment_method, 20);
  if (method && !(method in PAYMENT_METHOD_LABELS)) return { error: "Mode de paiement invalide." };

  const lines = [];
  for (const [i, l] of (input.lines ?? []).entries()) {
    const kind = l?.kind === "section" || l?.kind === "texte" ? l.kind : "article";
    const designation = text(l?.designation, 2000);
    if (kind !== "texte" && !designation) return { error: `Ligne ${i + 1} : désignation requise.` };
    if (kind === "texte" && !designation && !text(l?.description, 4000)) return { error: `Ligne ${i + 1} : texte vide.` };
    const quantity = kind === "article" ? normalizeDecimal(l.quantity, 3, 0n, 10n ** 13n) : "0";
    if (quantity === null) return { error: `Ligne ${i + 1} : quantité invalide.` };
    const price = kind === "article" ? Number(l.unit_price_cents) : 0;
    if (!Number.isSafeInteger(price) || price < 0 || price > 1e13) return { error: `Ligne ${i + 1} : prix unitaire invalide.` };
    const discount = kind === "article" ? normalizeDecimal(l.discount_pct || "0", 2, 0n, 10000n) : "0";
    if (discount === null) return { error: `Ligne ${i + 1} : remise entre 0 et 100 %.` };
    const vat = normalizeDecimal(l.vat_rate || "20", 2, 0n, 10000n);
    if (vat === null) return { error: `Ligne ${i + 1} : taux de TVA invalide.` };
    lines.push({
      kind,
      designation,
      description: text(l.description, 4000) || null,
      quantity,
      unit: kind === "article" ? text(l.unit, 20) || null : null,
      unit_price_cents: price,
      discount_pct: discount,
      vat_rate: vat,
      catalog_item_id: l.catalog_item_id && isUuid(l.catalog_item_id) ? l.catalog_item_id : null,
    });
  }
  if (!computed && !lines.some((l) => l.kind === "article")) return { error: "Ajoutez au moins une ligne chiffrée." };

  // Échéancier : total exactement 100 % (revérifié par la base)
  let schedule: ScheduleLine[] | undefined;
  if (Array.isArray(input.schedule)) {
    const errors = validateSchedule(input.schedule);
    if (errors.length) return { error: errors[0].message };
    schedule = input.schedule.map(normalizeScheduleLine);
  }
  const scheduleModel = input.schedule_model && input.schedule_model in SCHEDULE_MODEL_LABELS ? input.schedule_model : null;

  // Retenue de garantie (devis d'origine) : taux et plafond entre 0 et 100, base HT ou TTC
  const retentionPct = input.retention_pct ? normalizeDecimal(input.retention_pct, 2, 1n, 10000n) : null;
  if (input.retention_pct && retentionPct === null) return { error: "Retenue de garantie : taux entre 0,01 et 100 %." };
  const retentionCap = input.retention_cap_pct ? normalizeDecimal(input.retention_cap_pct, 2, 1n, 10000n) : null;
  if (input.retention_cap_pct && retentionCap === null) return { error: "Retenue de garantie : plafond entre 0,01 et 100 %." };
  if (retentionCap && !retentionPct) return { error: "Retenue de garantie : fixez le taux avant le plafond." };
  const retentionBase: RetentionBase = input.retention_base === "ht" ? "ht" : DEFAULT_RETENTION_BASE;

  const doc = {
    id,
    type: input.type,
    client_id: input.client_id,
    project_id: input.project_id || null,
    title: text(input.title, 300) || null,
    issue_date: date(input.issue_date),
    valid_until: date(input.valid_until),
    due_date: date(input.due_date),
    service_date: date(input.service_date),
    payment_method: method || null,
    client_reference: text(input.client_reference, 200) || null,
    intro: text(input.intro, 4000) || null,
    conditions: text(input.conditions, 8000) || null,
    payment_terms: text(input.payment_terms, 4000) || null,
    notes: text(input.notes, 4000) || null,
    internal_note: text(input.internal_note, 4000) || null,
    retention_pct: retentionPct,
    retention_cap_pct: retentionCap,
    retention_base: retentionPct ? retentionBase : null,
    retention_enabled: typeof input.retention_enabled === "boolean" ? input.retention_enabled : null,
    client_order_number: text(input.client_order_number, 100) || null,
    client_order_date: date(input.client_order_date),
    ...(schedule ? { schedule, schedule_model: schedule.length ? scheduleModel : null } : {}),
  };

  const { data, error } = await supabase.rpc("save_document", { p_document: doc, p_lines: computed ? null : lines });
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  redirect(`/lyrtechadmin/documents/${data as string}`);
}

export async function setDocumentStatus(id: string, status: DocumentStatus): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Document invalide." };
  const { error } = await supabase.from("documents").update({ status }).eq("id", id);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true };
}

export async function convertDocument(id: string, type: DocumentType): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id) || !isDocumentType(type)) return { error: "Transformation invalide." };
  const { data, error } = await supabase.rpc("create_document_from", { p_source_id: id, p_type: type });
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  // La facture d'un devis ou d'un BC est la facture de solde, calculée par la base : on l'affiche
  redirect(type === "facture" ? `/lyrtechadmin/documents/${data as string}` : `/lyrtechadmin/documents/${data as string}/modifier`);
}

export async function deleteDocument(id: string, type: DocumentType): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id) || !isDocumentType(type)) return { error: "Document invalide." };
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  redirect(`/lyrtechadmin/${DOCUMENT_TYPES[type].path}`);
}

export async function saveInternalNote(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = field(fd, "id");
  if (!isUuid(id)) return { error: "Document invalide." };
  const { error } = await supabase.from("documents").update({ internal_note: field(fd, "internal_note", 4000) }).eq("id", id);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: "Note enregistrée." };
}

export async function addPayment(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const documentId = field(fd, "document_id");
  const amount = parseCents(field(fd, "amount", 30));
  const paidOn = field(fd, "paid_on");
  const method = field(fd, "method") ?? "";
  const fields: Record<string, string> = {};
  if (!isUuid(documentId)) return { error: "Facture invalide." };
  if (amount === null || amount <= 0) fields.amount = "Montant invalide.";
  if (!isIsoDate(paidOn)) fields.paid_on = "Date invalide.";
  if (!(method in PAYMENT_METHOD_LABELS)) fields.method = "Mode de paiement requis.";
  if (Object.keys(fields).length) return { error: "Vérifiez les champs signalés.", fields };
  const { error } = await supabase.from("payments").insert({
    document_id: documentId,
    amount_cents: amount,
    paid_on: paidOn,
    method,
    reference: field(fd, "reference", 200),
    note: field(fd, "note", 1000),
  });
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: "Paiement enregistré." };
}

export async function deletePayment(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Paiement invalide." };
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------------
// V2 : révisions, duplication, avenants, factures du marché, BC client, retenue
// ---------------------------------------------------------------------

async function rpcAndOpen(fn: string, args: Record<string, unknown>, to: (id: string) => string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  redirect(to(data as string));
}

/** Révision d'un devis : même numéro avec l'indice suivant (A, B…) */
export async function reviseDocument(id: string): Promise<FormState> {
  if (!isUuid(id)) return { error: "Document invalide." };
  return rpcAndOpen("create_revision", { p_document_id: id }, (n) => `/lyrtechadmin/documents/${n}/modifier`);
}

/** Duplication d'un devis : nouveau numéro, nouveau dossier */
export async function duplicateDocument(id: string): Promise<FormState> {
  if (!isUuid(id)) return { error: "Document invalide." };
  return rpcAndOpen("duplicate_document", { p_document_id: id }, (n) => `/lyrtechadmin/documents/${n}/modifier`);
}

/** Avenant au devis d'origine accepté */
export async function createAmendment(contractId: string): Promise<FormState> {
  if (!isUuid(contractId)) return { error: "Devis invalide." };
  return rpcAndOpen("create_amendment", { p_contract_id: contractId }, (n) => `/lyrtechadmin/documents/${n}/modifier`);
}

/** Facture d'acompte d'une échéance du devis */
export async function createDepositInvoice(scheduleLineId: string): Promise<FormState> {
  if (!isUuid(scheduleLineId)) return { error: "Échéance invalide." };
  return rpcAndOpen("create_deposit_invoice", { p_schedule_line_id: scheduleLineId }, (n) => `/lyrtechadmin/documents/${n}`);
}

/** Facture de solde du marché */
export async function createClosingInvoice(contractId: string): Promise<FormState> {
  if (!isUuid(contractId)) return { error: "Devis invalide." };
  return rpcAndOpen("create_closing_invoice", { p_contract_id: contractId, p_source_id: null }, (n) => `/lyrtechadmin/documents/${n}`);
}

export interface ProgressInput {
  mode: "global" | "ligne";
  pct?: string;
  lines?: { line_id: string; pct: string }[];
}

/** Crée ou met à jour une facture de situation (avancement cumulé) */
export async function saveProgressInvoice(contractId: string, invoiceId: string | null, progress: ProgressInput): Promise<FormState> {
  if (!isUuid(contractId) || (invoiceId !== null && !isUuid(invoiceId))) return { error: "Situation invalide." };
  if (!progress || (progress.mode !== "global" && progress.mode !== "ligne")) return { error: "Mode d'avancement invalide." };
  const pct = (v: unknown) => normalizeDecimal(v, 2, 0n, 10000n);
  let payload: Record<string, unknown>;
  if (progress.mode === "global") {
    const p = pct(progress.pct);
    if (p === null) return { error: "Avancement global entre 0 et 100 %." };
    payload = { mode: "global", pct: p };
  } else {
    if (!Array.isArray(progress.lines) || progress.lines.length > 2000) return { error: "Avancement par ligne invalide." };
    const lines = [];
    for (const l of progress.lines) {
      if (!isUuid(l?.line_id)) return { error: "Ligne invalide." };
      const p = pct(l.pct);
      if (p === null) return { error: "Chaque avancement est compris entre 0 et 100 %." };
      lines.push({ line_id: l.line_id, pct: p });
    }
    payload = { mode: "ligne", lines };
  }
  return rpcAndOpen("save_progress_invoice", { p_contract_id: contractId, p_invoice_id: invoiceId, p_progress: payload }, (n) => `/lyrtechadmin/documents/${n}`);
}

/** Référence et date du bon de commande du client (BC brouillon ou validé) */
export async function saveClientOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = field(fd, "id");
  const orderDate = field(fd, "client_order_date");
  if (!isUuid(id)) return { error: "Document invalide." };
  if (orderDate && !isIsoDate(orderDate)) return { error: "Date invalide.", fields: { client_order_date: "Date invalide." } };
  const { error } = await supabase
    .from("documents")
    .update({ client_order_number: field(fd, "client_order_number", 100), client_order_date: orderDate })
    .eq("id", id)
    .eq("type", "bon_commande");
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: "Bon de commande du client enregistré." };
}

/** Libère la retenue de garantie des factures d'un chantier (PV de réception définitive requis par la base) */
export async function releaseRetention(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const projectId = field(fd, "project_id");
  const releasedOn = field(fd, "released_on");
  if (!isUuid(projectId)) return { error: "Chantier invalide." };
  if (!isIsoDate(releasedOn)) return { error: "Date invalide.", fields: { released_on: "Date invalide." } };
  const { data, error } = await supabase.rpc("release_project_retention", { p_project_id: projectId, p_released_on: releasedOn, p_note: field(fd, "note", 1000) });
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  const n = data as number;
  return { ok: true, message: `Retenue libérée sur ${n} facture${n > 1 ? "s" : ""}.` };
}

export async function deleteRetentionRelease(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Libération invalide." };
  const { error } = await supabase.from("retention_releases").delete().eq("id", id);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true };
}
