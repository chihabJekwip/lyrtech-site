"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth.ts";
import { ATTACHMENT_CATEGORY_LABELS, ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES, type AttachmentCategory } from "../documents.ts";
import { storageFileName } from "../attachments.ts";
import { dbMessage, isIsoDate, isUuid, type FormState } from "./shared.ts";

/**
 * Pièces jointes : le fichier part directement du navigateur vers Supabase Storage par une URL de dépôt signée
 * (il ne transite pas par le serveur Next, dont le corps de requête est limité), puis la pièce est enregistrée.
 * La base vérifie que le fichier existe, rattache la pièce au chantier du document et applique les règles
 * (PV, pièces des factures émises non supprimables).
 */

export interface UploadTarget {
  projectId?: string | null;
  documentId?: string | null;
  category: AttachmentCategory;
  fileName: string;
  size: number;
  mimeType: string;
}

export type PrepareResult = { ok: true; path: string; token: string } | { ok: false; error: string };

function checkTarget(t: UploadTarget): string | null {
  if (!t || typeof t !== "object") return "Données invalides.";
  if (!t.projectId && !t.documentId) return "Choisissez un chantier ou un document.";
  if (t.projectId && !isUuid(t.projectId)) return "Chantier invalide.";
  if (t.documentId && !isUuid(t.documentId)) return "Document invalide.";
  if (!(t.category in ATTACHMENT_CATEGORY_LABELS)) return "Catégorie invalide.";
  if (typeof t.fileName !== "string" || !t.fileName.trim()) return "Nom de fichier manquant.";
  if (!Number.isSafeInteger(t.size) || t.size <= 0) return "Fichier vide.";
  if (t.size > ATTACHMENT_MAX_BYTES) return "Fichier trop volumineux (25 Mo au maximum).";
  if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(t.mimeType)) return "Type de fichier non accepté (PDF, images, Word, Excel).";
  return null;
}

/** Prépare le dépôt : chemin unique et jeton de dépôt signé (valable deux heures, usage unique) */
export async function prepareUpload(target: UploadTarget): Promise<PrepareResult> {
  const { supabase } = await requireAdmin();
  const problem = checkTarget(target);
  if (problem) return { ok: false, error: problem };
  const folder = target.documentId ? `documents/${target.documentId}` : `projects/${target.projectId}`;
  const path = `${folder}/${randomUUID()}-${storageFileName(target.fileName)}`;
  const { data, error } = await supabase.storage.from("documents").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: `Dépôt impossible : ${error?.message ?? "stockage indisponible"}.` };
  return { ok: true, path: data.path, token: data.token };
}

/** Enregistre la pièce une fois le fichier déposé ; supprime le fichier si l'enregistrement est refusé */
export async function registerAttachment(
  target: UploadTarget & { path: string; documentDate?: string | null; note?: string | null },
): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const problem = checkTarget(target);
  if (problem) return { error: problem };
  const folder = target.documentId ? `documents/${target.documentId}/` : `projects/${target.projectId}/`;
  if (typeof target.path !== "string" || !target.path.startsWith(folder) || target.path.includes("..")) return { error: "Chemin de fichier invalide." };
  if (target.documentDate && !isIsoDate(target.documentDate)) return { error: "Date invalide." };
  const { error } = await supabase.from("attachments").insert({
    project_id: target.projectId || null,
    document_id: target.documentId || null,
    category: target.category,
    storage_path: target.path,
    file_name: target.fileName.trim().slice(0, 200),
    mime_type: target.mimeType,
    size_bytes: target.size,
    document_date: target.documentDate || null,
    note: typeof target.note === "string" && target.note.trim() ? target.note.trim().slice(0, 1000) : null,
  });
  if (error) {
    await supabase.storage.from("documents").remove([target.path]);
    return { error: dbMessage(error) };
  }
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: "Pièce enregistrée." };
}

/** Supprime la pièce puis son fichier (refusé par la base pour une pièce d'une facture émise) */
export async function deleteAttachment(id: string): Promise<FormState> {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return { error: "Pièce invalide." };
  const { data, error } = await supabase.from("attachments").delete().eq("id", id).select("storage_path").maybeSingle();
  if (error) return { error: dbMessage(error) };
  if (data?.storage_path) await supabase.storage.from("documents").remove([data.storage_path]);
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true };
}
