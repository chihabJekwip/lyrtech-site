import { after, type NextRequest } from "next/server";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";
import { CAPTURE_MAX_BYTES, isCaptureKind } from "@/lib/admin/capture/constants.ts";
import { ImageError, inspectImage } from "@/lib/admin/capture/image.ts";
import { CAPTURE_BUCKET, isAiConfigured, runExtraction } from "@/lib/admin/capture/server.ts";

/** Lecture par l'IA lancée après la réponse : jusqu'à deux minutes */
export const maxDuration = 150;

const json = (body: Record<string, unknown>, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });

/**
 * Réception d'une photo (formulaire multipart : photo, client_key, kind, note), depuis la page de capture ou la
 * file d'attente hors ligne. Réservé aux administrateurs autorisés. La photo est contrôlée (type réel, taille,
 * dimensions), débarrassée de ses métadonnées, rangée dans le bucket privé « captures », puis lue par l'IA
 * après la réponse. Un renvoi avec le même client_key ne crée pas de doublon.
 */
export async function POST(request: NextRequest) {
  const check = await checkAdmin();
  if (!check.ok) return json({ error: "Session expirée : reconnectez-vous.", code: "auth" }, 401);
  const db = check.supabase;

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > CAPTURE_MAX_BYTES + 64 * 1024) return json({ error: "Photo trop lourde (6 Mo au plus).", code: "taille" }, 413);
  if (!(request.headers.get("content-type") ?? "").startsWith("multipart/form-data")) return json({ error: "Envoi invalide.", code: "format" }, 400);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Envoi invalide.", code: "format" }, 400);
  }
  const photo = form.get("photo");
  const clientKey = form.get("client_key");
  const kindRaw = form.get("kind");
  const noteRaw = form.get("note");
  if (!(photo instanceof Blob)) return json({ error: "Photo manquante.", code: "format" }, 400);
  if (!isUuid(clientKey)) return json({ error: "Identifiant d'envoi invalide.", code: "format" }, 400);
  if (photo.size > CAPTURE_MAX_BYTES) return json({ error: "Photo trop lourde (6 Mo au plus).", code: "taille" }, 413);
  const kind = isCaptureKind(kindRaw) ? kindRaw : "autre";
  const note = typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim().slice(0, 1000) : null;

  // Renvoi d'une photo déjà reçue (connexion coupée avant la réponse) : même capture
  const existing = await db.from("captures").select("id, status").eq("client_key", clientKey).maybeSingle();
  if (existing.error) return json({ error: "Base de données indisponible.", code: "serveur" }, 503);
  if (existing.data) return json({ id: existing.data.id, status: existing.data.status, duplicate: true });

  let image;
  try {
    image = inspectImage(new Uint8Array(await photo.arrayBuffer()));
  } catch (e) {
    return json({ error: e instanceof ImageError ? e.message : "Image illisible.", code: "image" }, 415);
  }

  const id = crypto.randomUUID();
  const year = new Date().getUTCFullYear();
  const path = `${year}/${id}.${image.mime === "image/png" ? "png" : "jpg"}`;
  const ai = isAiConfigured();

  const inserted = await db.from("captures").insert({
    id,
    client_key: clientKey,
    kind,
    note,
    storage_path: path,
    mime_type: image.mime,
    size_bytes: image.bytes.length,
    width: image.width,
    height: image.height,
    status: "recue",
  });
  if (inserted.error) {
    // Deux envois simultanés de la même photo : le second retrouve la capture du premier
    if (inserted.error.code === "23505") {
      const again = await db.from("captures").select("id, status").eq("client_key", clientKey).maybeSingle();
      if (again.data) return json({ id: again.data.id, status: again.data.status, duplicate: true });
    }
    return json({ error: inserted.error.code === "42501" ? "Accès refusé." : "Enregistrement impossible.", code: "serveur" }, inserted.error.code === "42501" ? 403 : 500);
  }

  const uploaded = await db.storage.from(CAPTURE_BUCKET).upload(path, image.bytes, { contentType: image.mime, upsert: false, cacheControl: "0" });
  if (uploaded.error) {
    await db.from("captures").delete().eq("id", id);
    return json({ error: "Stockage de la photo impossible. Réessayez.", code: "serveur" }, 502);
  }

  // Lecture par l'IA après la réponse : la photo quitte le téléphone sans attendre l'extraction
  after(() => runExtraction(db, id, { bytes: image.bytes, mime: image.mime }));

  return json({ id, status: ai ? "en_cours" : "recue", ai }, 201);
}
