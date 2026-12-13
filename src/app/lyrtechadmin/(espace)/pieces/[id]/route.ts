import { isUuid } from "@/lib/admin/actions/shared.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";

/** Ouvre une pièce jointe : redirection vers une URL signée valable 60 secondes (compartiment privé) */
export async function GET(request: Request, { params }: RouteContext<"/lyrtechadmin/pieces/[id]">) {
  const check = await checkAdmin();
  if (!check.ok) return new Response("Accès refusé", { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Introuvable", { status: 404 });
  const { data: piece } = await check.supabase.from("attachments").select("storage_path, file_name").eq("id", id).maybeSingle();
  if (!piece) return new Response("Introuvable", { status: 404 });
  const download = new URL(request.url).searchParams.has("telecharger") ? piece.file_name : undefined;
  const { data, error } = await check.supabase.storage.from("documents").createSignedUrl(piece.storage_path, 60, download ? { download } : undefined);
  if (error || !data) return new Response("Fichier indisponible", { status: 502 });
  return new Response(null, { status: 302, headers: { Location: data.signedUrl, "Cache-Control": "private, no-store" } });
}
