import "server-only";
import type { SupabaseServerClient } from "../supabase/server.ts";
import type { CaptureKind, CaptureStatus } from "./constants.ts";
import {
  ANTHROPIC_VERSION,
  DEFAULT_MODEL,
  ExtractionError,
  buildExtractionRequest,
  parseExtractionResponse,
  readUsage,
  type ExtractionUsage,
} from "./extraction.ts";

export const CAPTURE_BUCKET = "captures";

export interface CaptureRow {
  id: string;
  client_key: string;
  kind: CaptureKind;
  note: string | null;
  storage_path: string;
  mime_type: "image/jpeg" | "image/png";
  size_bytes: number;
  width: number | null;
  height: number | null;
  status: CaptureStatus;
  extraction: unknown;
  error: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  extraction_started_at: string | null;
  extracted_at: string | null;
  document_id: string | null;
  created_at: string;
}

export const AI_NOT_CONFIGURED = "Capture IA non configurée : la photo est conservée, l'extraction automatique est désactivée (variable ANTHROPIC_API_KEY absente).";

/** La clé n'est lue que sur le serveur ; jamais exposée au navigateur. */
export function isAiConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY?.trim();
}

function model(): string {
  const m = process.env.ANTHROPIC_MODEL?.trim();
  return m && /^[a-z0-9.-]{3,80}$/.test(m) ? m : DEFAULT_MODEL;
}

/** Appel de l'API Messages d'Anthropic. Ne transmet que l'image et des consignes fixes. */
async function callAnthropic(bytes: Uint8Array, mime: "image/jpeg" | "image/png", kind: CaptureKind): Promise<unknown> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new ExtractionError(AI_NOT_CONFIGURED, "api");
  const body = buildExtractionRequest({ model: model(), kind, mediaType: mime, imageBase64: Buffer.from(bytes).toString("base64") });
  let res: Response;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": ANTHROPIC_VERSION },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(110_000),
      cache: "no-store",
    });
  } catch (e) {
    throw new ExtractionError(e instanceof Error && e.name === "TimeoutError" ? "Le service d'IA n'a pas répondu à temps." : "Service d'IA injoignable.", "api");
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const apiMessage =
      json && typeof json === "object" && "error" in json && json.error && typeof json.error === "object" && "message" in json.error
        ? String((json.error as { message: unknown }).message).slice(0, 200)
        : "";
    const reason =
      res.status === 401 || res.status === 403
        ? "clé ANTHROPIC_API_KEY refusée"
        : res.status === 429
          ? "limite d'utilisation atteinte, réessayez plus tard"
          : res.status === 529 || res.status >= 500
            ? "service momentanément surchargé, réessayez plus tard"
            : apiMessage || `erreur ${res.status}`;
    throw new ExtractionError(`Service d'IA : ${reason}.`, "api");
  }
  return json;
}

/**
 * Lit la photo d'une capture et enregistre le résultat validé. Ne lance rien si une lecture est déjà en cours
 * (depuis moins de 3 minutes). Sans clé d'API : la capture reste « reçue », avec le message « capture IA non configurée ».
 */
export async function runExtraction(db: SupabaseServerClient, captureId: string, image?: { bytes: Uint8Array; mime: "image/jpeg" | "image/png" }): Promise<void> {
  if (!isAiConfigured()) {
    await db.from("captures").update({ status: "recue", error: AI_NOT_CONFIGURED }).eq("id", captureId).neq("status", "convertie");
    return;
  }
  const staleBefore = new Date(Date.now() - 3 * 60_000).toISOString();
  // Verrou optimiste : seule la requête qui fait passer la capture à « en_cours » poursuit
  const { data: claimed } = await db
    .from("captures")
    .update({ status: "en_cours", error: null, extraction_started_at: new Date().toISOString() })
    .eq("id", captureId)
    .or(`status.in.(recue,echec,extraite),and(status.eq.en_cours,extraction_started_at.lt.${staleBefore})`)
    .select("id, kind, storage_path, mime_type")
    .maybeSingle();
  if (!claimed) return;
  const row = claimed as Pick<CaptureRow, "id" | "kind" | "storage_path" | "mime_type">;

  let usage: ExtractionUsage = { model: null, inputTokens: null, outputTokens: null };
  try {
    let bytes = image?.bytes;
    let mime = image?.mime ?? row.mime_type;
    if (!bytes) {
      const { data, error } = await db.storage.from(CAPTURE_BUCKET).download(row.storage_path);
      if (error || !data) throw new ExtractionError("Photo introuvable dans le stockage.", "api");
      bytes = new Uint8Array(await data.arrayBuffer());
      mime = row.mime_type;
    }
    const body = await callAnthropic(bytes, mime, row.kind);
    usage = readUsage(body);
    const parsed = parseExtractionResponse(body);
    await db
      .from("captures")
      .update({
        status: "extraite",
        extraction: parsed.extraction,
        error: null,
        model: usage.model,
        input_tokens: usage.inputTokens,
        output_tokens: usage.outputTokens,
        extracted_at: new Date().toISOString(),
      })
      .eq("id", captureId);
  } catch (e) {
    // Les jetons d'une réponse rejetée restent facturés : ils sont gardés pour le suivi du coût
    const message = e instanceof ExtractionError ? e.message : "Erreur pendant la lecture de la photo.";
    if (!(e instanceof ExtractionError)) console.error("Capture : extraction en échec", e);
    await db
      .from("captures")
      .update({ status: "echec", error: message, model: usage.model, input_tokens: usage.inputTokens, output_tokens: usage.outputTokens })
      .eq("id", captureId);
  }
}
