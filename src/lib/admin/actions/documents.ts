"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { parseScaled, scaledToString } from "../decimal.ts";
import { DOCUMENT_TYPES, isDocumentType, PAYMENT_METHOD_LABELS, type DocumentStatus, type DocumentType } from "../documents.ts";
import { parseCents } from "../money.ts";
import { dbMessage, field, isIsoDate, isUuid, type FormState } from "./shared.ts";

export interface DraftLineInput {
  kind: "article" | "section" | "texte";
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
  lines: DraftLineInput[];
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
  if (!Array.isArray(input.lines) || input.lines.length === 0) return { error: "Ajoutez au moins une ligne." };
  if (input.lines.length > 500) return { error: "500 lignes au maximum." };
  const method = text(input.payment_method, 20);
  if (method && !(method in PAYMENT_METHOD_LABELS)) return { error: "Mode de paiement invalide." };

  const lines = [];
  for (const [i, l] of input.lines.entries()) {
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
  if (!lines.some((l) => l.kind === "article")) return { error: "Ajoutez au moins une ligne chiffrée." };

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
  };

  const { data, error } = await supabase.rpc("save_document", { p_document: doc, p_lines: lines });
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
  redirect(`/lyrtechadmin/documents/${data as string}/modifier`);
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
