import "server-only";
import type { SupabaseServerClient } from "../supabase/server.ts";
import type { CaptureKind, CaptureStatus } from "./constants.ts";
import { ExtractionError } from "./extraction.ts";
import { extractWithProvider, resolveCaptureConfig, type CaptureProvider, type ConfigResult } from "./providers.ts";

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
  /** Fournisseur et hôte de l'API appelée (migration 20261214000700) */
  provider: CaptureProvider | null;
  api_host: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  /** Coût estimé au moment de la lecture (table de prix indicative), en dollars ; null si inconnu */
  cost_usd: number | string | null;
  extraction_started_at: string | null;
  extracted_at: string | null;
  document_id: string | null;
  created_at: string;
}

/**
 * Configuration du fournisseur d'IA, lue à chaque appel dans les variables d'environnement du serveur
 * (CAPTURE_PROVIDER, CAPTURE_BASE_URL, CAPTURE_API_KEY, CAPTURE_MODEL, CAPTURE_JSON_MODE ; ou ANTHROPIC_API_KEY et
 * ANTHROPIC_MODEL). La clé n'est jamais exposée au navigateur.
 */
export function captureAiConfig(): ConfigResult {
  return resolveCaptureConfig(process.env);
}

export function isAiConfigured(): boolean {
  return captureAiConfig().ok;
}

/** Message affiché quand l'extraction automatique est désactivée (variables absentes ou incohérentes) */
export function aiNotConfiguredMessage(): string {
  const c = captureAiConfig();
  return c.ok ? "" : c.message;
}

/** Colonnes ajoutées par la migration 20261214000700 */
const PROVIDER_COLUMNS = ["provider", "api_host", "cost_usd"];

/**
 * Mise à jour d'une capture. Si la migration 20261214000700 n'est pas encore appliquée (colonne inconnue), la mise à
 * jour est refaite sans les colonnes nouvelles : la capture ne reste jamais bloquée « en cours » pour autant.
 */
async function updateCapture(db: SupabaseServerClient, id: string, fields: Record<string, unknown>): Promise<void> {
  const { error } = await db.from("captures").update(fields).eq("id", id);
  if (!error) return;
  const missingColumn = error.code === "PGRST204" || error.code === "42703";
  if (!missingColumn) {
    console.error("Capture : enregistrement du résultat impossible", error.message);
    return;
  }
  const legacy = Object.fromEntries(Object.entries(fields).filter(([k]) => !PROVIDER_COLUMNS.includes(k)));
  const retry = await db.from("captures").update(legacy).eq("id", id);
  if (retry.error) console.error("Capture : enregistrement du résultat impossible", retry.error.message);
}

/**
 * Lit la photo d'une capture et enregistre le résultat validé. Ne lance rien si une lecture est déjà en cours
 * (depuis moins de 3 minutes). Sans clé d'API : la capture reste « reçue », avec le message « capture IA non configurée ».
 */
export async function runExtraction(db: SupabaseServerClient, captureId: string, image?: { bytes: Uint8Array; mime: "image/jpeg" | "image/png" }): Promise<void> {
  const cfg = captureAiConfig();
  if (!cfg.ok) {
    await db.from("captures").update({ status: "recue", error: cfg.message }).eq("id", captureId).neq("status", "convertie");
    return;
  }
  const config = cfg.config;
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

  // Fournisseur et modèle enregistrés même si l'appel échoue (savoir où l'image est partie et ce qui a échoué)
  let trace: Record<string, unknown> = { provider: config.provider, api_host: null, model: config.model, input_tokens: null, output_tokens: null, cost_usd: null };
  try {
    let bytes = image?.bytes;
    let mime = image?.mime ?? row.mime_type;
    if (!bytes) {
      const { data, error } = await db.storage.from(CAPTURE_BUCKET).download(row.storage_path);
      if (error || !data) throw new ExtractionError("Photo introuvable dans le stockage.", "api");
      bytes = new Uint8Array(await data.arrayBuffer());
      mime = row.mime_type;
    }
    const outcome = await extractWithProvider(config, { bytes, mime }, row.kind, { init: { cache: "no-store" } });
    const u = outcome.usage;
    trace = {
      provider: u.provider,
      api_host: u.apiHost,
      model: u.model,
      input_tokens: u.inputTokens,
      output_tokens: u.outputTokens,
      cost_usd: u.costUsd === null ? null : Number(u.costUsd.toFixed(6)),
    };
    if (!outcome.ok) throw outcome.error;
    await updateCapture(db, captureId, { status: "extraite", extraction: outcome.extraction, error: null, ...trace, extracted_at: new Date().toISOString() });
  } catch (e) {
    // Les jetons d'une réponse rejetée restent facturés : ils sont gardés pour le suivi du coût
    const message = e instanceof ExtractionError ? e.message : "Erreur pendant la lecture de la photo.";
    if (!(e instanceof ExtractionError)) console.error("Capture : extraction en échec", e);
    await updateCapture(db, captureId, { status: "echec", error: message, ...trace });
  }
}
