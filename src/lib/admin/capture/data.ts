import "server-only";
import type { SupabaseServerClient } from "../supabase/server.ts";
import type { CaptureRow } from "./server.ts";

export type CaptureListItem = Pick<
  CaptureRow,
  "id" | "kind" | "note" | "status" | "error" | "created_at" | "extracted_at" | "document_id" | "model" | "input_tokens" | "output_tokens"
> & { line_count: number | null; document: { id: string; number: string | null; status: string } | null };

export async function listCaptures(db: SupabaseServerClient, limit = 100): Promise<CaptureListItem[]> {
  const { data, error } = await db
    .from("captures")
    .select("id, kind, note, status, error, created_at, extracted_at, document_id, model, input_tokens, output_tokens, extraction, document:documents(id, number, status)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as (CaptureListItem & { extraction: { lines?: unknown[] } | null })[]).map(({ extraction, ...row }) => ({
    ...row,
    line_count: Array.isArray(extraction?.lines) ? extraction.lines.length : null,
  }));
}

export async function getCapture(db: SupabaseServerClient, id: string): Promise<CaptureRow | null> {
  const { data, error } = await db.from("captures").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as CaptureRow | null;
}

/** Capture d'origine d'un document (lien « photo source » sur la fiche du document) */
export async function getCaptureForDocument(db: SupabaseServerClient, documentId: string): Promise<Pick<CaptureRow, "id" | "kind" | "created_at"> | null> {
  const { data } = await db.from("captures").select("id, kind, created_at").eq("document_id", documentId).order("created_at").limit(1).maybeSingle();
  return (data as Pick<CaptureRow, "id" | "kind" | "created_at"> | null) ?? null;
}
