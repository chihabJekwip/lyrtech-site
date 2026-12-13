import { isUuid } from "@/lib/admin/actions/shared.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";
import { CAPTURE_BUCKET } from "@/lib/admin/capture/server.ts";

/** Photo d'une capture, lue dans le bucket privé avec la session de l'administrateur (jamais d'URL publique). */
export async function GET(_request: Request, { params }: RouteContext<"/lyrtechadmin/captures/[id]/photo">) {
  const check = await checkAdmin();
  if (!check.ok) return new Response("Accès refusé", { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Introuvable", { status: 404 });
  const { data: row } = await check.supabase.from("captures").select("storage_path, mime_type").eq("id", id).maybeSingle();
  if (!row) return new Response("Introuvable", { status: 404 });
  const { data, error } = await check.supabase.storage.from(CAPTURE_BUCKET).download(row.storage_path);
  if (error || !data) return new Response("Introuvable", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": row.mime_type,
      // Jamais conservée par un cache partagé ni par le service worker
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Robots-Tag": "noindex",
    },
  });
}
