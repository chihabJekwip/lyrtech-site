"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { CAPTURE_BUCKET, aiNotConfiguredMessage, runExtraction } from "../capture/server.ts";
import { parseScaled, scaledToString } from "../decimal.ts";
import { addDays } from "../format.ts";
import { getSettings, todayInMorocco } from "../data.ts";
import { dbMessage, isUuid, type FormState } from "./shared.ts";

export interface CaptureDraftLine {
  designation: string;
  quantity: string;
  unit: string | null;
  unit_price_cents: number;
  vat_rate: string;
  catalog_item_id: string | null;
}

export interface CaptureDraftInput {
  captureId: string;
  client:
    | { mode: "existing"; id: string }
    | { mode: "new"; kind: "societe" | "particulier"; name: string; ice: string | null; phone: string | null; email: string | null; address: string | null; city: string | null };
  title: string | null;
  clientReference: string | null;
  lines: CaptureDraftLine[];
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Relance la lecture par l'IA (après un échec, ou une fois le fournisseur d'IA configuré). */
export async function retryCaptureExtraction(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Capture invalide." };
  const notConfigured = aiNotConfiguredMessage();
  if (notConfigured) return { error: notConfigured };
  await runExtraction(supabase, id);
  revalidatePath("/lyrtechadmin/captures", "layout");
  return { ok: true };
}

/** Supprime la capture et sa photo. Le brouillon de devis éventuellement créé est conservé. */
export async function deleteCapture(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Capture invalide." };
  const { data: row, error } = await supabase.from("captures").select("storage_path").eq("id", id).maybeSingle();
  if (error) return { error: dbMessage(error) };
  if (!row) return { error: "Capture introuvable." };
  const removed = await supabase.storage.from(CAPTURE_BUCKET).remove([row.storage_path]);
  if (removed.error) return { error: "Suppression de la photo impossible." };
  const { error: delError } = await supabase.from("captures").delete().eq("id", id);
  if (delError) return { error: dbMessage(delError) };
  revalidatePath("/lyrtechadmin/captures", "layout");
  redirect("/lyrtechadmin/captures");
}

/**
 * Crée le BROUILLON de devis relu (public.save_document), et le client si demandé. Rien n'est émis ni envoyé :
 * l'utilisateur arrive ensuite dans l'éditeur du devis pour une dernière relecture.
 */
export async function createDraftFromCapture(input: CaptureDraftInput): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!input || !isUuid(input.captureId)) return { error: "Capture invalide." };
  if (!Array.isArray(input.lines) || input.lines.length === 0) return { error: "Gardez au moins une ligne." };
  if (input.lines.length > 150) return { error: "150 lignes au maximum." };

  const lines = [];
  for (const [i, l] of input.lines.entries()) {
    const designation = text(l?.designation, 2000);
    if (!designation) return { error: `Ligne ${i + 1} : désignation requise.` };
    const q = parseScaled(typeof l.quantity === "string" ? l.quantity : null, 3);
    if (q === null || q <= 0n || q > 10n ** 13n) return { error: `Ligne ${i + 1} : quantité invalide.` };
    const price = Number(l.unit_price_cents);
    if (!Number.isSafeInteger(price) || price < 0 || price > 1e13) return { error: `Ligne ${i + 1} : prix unitaire invalide.` };
    const vat = parseScaled(typeof l.vat_rate === "string" ? l.vat_rate : null, 2);
    if (vat === null || vat < 0n || vat > 10000n) return { error: `Ligne ${i + 1} : taux de TVA invalide.` };
    lines.push({
      kind: "article",
      designation,
      quantity: scaledToString(q, 3),
      unit: text(l.unit, 20) || null,
      unit_price_cents: price,
      discount_pct: "0",
      vat_rate: scaledToString(vat, 2),
      catalog_item_id: l.catalog_item_id && isUuid(l.catalog_item_id) ? l.catalog_item_id : null,
    });
  }

  // Réserve la capture (deux clics simultanés ne créent pas deux devis)
  const before = await supabase.from("captures").select("status").eq("id", input.captureId).maybeSingle();
  if (before.error) return { error: dbMessage(before.error) };
  const previous = before.data?.status as string | undefined;
  if (!previous || !["recue", "extraite", "echec"].includes(previous)) return { error: "Cette capture a déjà donné un brouillon, ou sa lecture est en cours." };
  const claimed = await supabase.from("captures").update({ status: "convertie" }).eq("id", input.captureId).eq("status", previous).select("id").maybeSingle();
  if (claimed.error) return { error: dbMessage(claimed.error) };
  if (!claimed.data) return { error: "Cette capture a déjà donné un brouillon, ou sa lecture est en cours." };
  const release = () => supabase.from("captures").update({ status: previous }).eq("id", input.captureId);

  // Client : existant, ou créé à partir des informations lues (et relues)
  let clientId: string;
  if (input.client?.mode === "existing") {
    if (!isUuid(input.client.id)) {
      await release();
      return { error: "Choisissez un client." };
    }
    clientId = input.client.id;
  } else if (input.client?.mode === "new") {
    const c = input.client;
    const name = text(c.name, 200);
    const ice = text(c.ice, 30).replace(/\s/g, "") || null;
    const email = text(c.email, 200) || null;
    const problem = !name
      ? "Nom du nouveau client requis."
      : ice && !/^\d{15}$/.test(ice)
        ? "L'ICE du nouveau client comporte 15 chiffres."
        : email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? "E-mail du nouveau client invalide."
          : null;
    if (problem) {
      await release();
      return { error: problem };
    }
    const created = await supabase
      .from("clients")
      .insert({
        kind: c.kind === "particulier" ? "particulier" : "societe",
        name,
        ice,
        phone: text(c.phone, 60) || null,
        email,
        address: text(c.address, 500) || null,
        city: text(c.city, 120) || null,
        notes: "Client créé depuis une capture photo.",
      })
      .select("id")
      .single();
    if (created.error) {
      await release();
      return { error: dbMessage(created.error) };
    }
    clientId = created.data.id as string;
  } else {
    await release();
    return { error: "Choisissez un client." };
  }

  const settings = await getSettings(supabase);
  const today = todayInMorocco();
  const doc = {
    type: "devis",
    client_id: clientId,
    title: text(input.title, 300) || null,
    issue_date: today,
    valid_until: addDays(today, settings?.quote_validity_days ?? 30),
    client_reference: text(input.clientReference, 200) || null,
    conditions: settings?.default_quote_conditions ?? null,
    payment_terms: settings?.default_payment_terms ?? null,
    internal_note: `Brouillon préparé par l'IA à partir d'une photo (capture du ${today.split("-").reverse().join("/")}). À relire avant envoi.`,
  };
  const { data: docId, error } = await supabase.rpc("save_document", { p_document: doc, p_lines: lines });
  if (error) {
    await release();
    return { error: dbMessage(error) };
  }
  await supabase.from("captures").update({ document_id: docId as string }).eq("id", input.captureId);
  revalidatePath("/lyrtechadmin", "layout");
  redirect(`/lyrtechadmin/documents/${docId as string}/modifier`);
}
