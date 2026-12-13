/**
 * Fournisseur d'IA de la capture photo, interchangeable par variables d'environnement (sans changer le code) :
 *
 * - CAPTURE_PROVIDER=anthropic : API Messages d'Anthropic (sorties structurées). Clé CAPTURE_API_KEY ou
 *   ANTHROPIC_API_KEY ; modèle CAPTURE_MODEL ou ANTHROPIC_MODEL, claude-haiku-5-5 par défaut.
 * - CAPTURE_PROVIDER=openai : toute API compatible OpenAI Chat Completions acceptant des images (Vercel AI Gateway,
 *   OpenRouter, Alibaba Model Studio en mode compatible pour Qwen, Z.ai pour GLM, Moonshot pour Kimi…).
 *   CAPTURE_BASE_URL, CAPTURE_API_KEY et CAPTURE_MODEL obligatoires ; CAPTURE_JSON_MODE facultatif.
 * - Rétrocompatibilité : sans CAPTURE_PROVIDER, ANTHROPIC_API_KEY seule suffit (fournisseur Anthropic).
 *
 * Les deux formats reçoivent les mêmes consignes, le même schéma, et passent par la même validation stricte
 * (extraction.ts). Seuls l'image et ces consignes fixes sont envoyés : aucune donnée client.
 *
 * Module sans dépendance serveur (le réseau passe par fetch, remplaçable) : utilisé par le serveur (server.ts) et par
 * le banc d'essai (scripts/bench-capture.ts), testé avec de fausses réponses (tests/capture-providers.test.ts).
 */
import type { CaptureKind } from "./constants.ts";
import {
  DEFAULT_MODEL,
  ANTHROPIC_VERSION,
  EXTRACTION_SCHEMA,
  ExtractionError,
  MAX_OUTPUT_TOKENS,
  REFUSAL_MESSAGE,
  SYSTEM_PROMPT,
  TRUNCATED_MESSAGE,
  buildExtractionRequest,
  parseJsonText,
  readAnthropicText,
  readUsage,
  userInstruction,
  validateExtraction,
  type CaptureExtraction,
} from "./extraction.ts";
import { estimateCostUsd } from "./pricing.ts";

export type CaptureProvider = "anthropic" | "openai";
/** Mécanisme de sortie JSON demandé à une API compatible OpenAI */
export type JsonMode = "json_schema" | "json_object" | "none";
export const JSON_MODES: readonly JsonMode[] = ["json_schema", "json_object", "none"];

export const ANTHROPIC_BASE_URL = "https://api.anthropic.com/v1";
/** Délai total accordé au fournisseur (la route d'envoi dispose de 150 s : maxDuration) */
export const PROVIDER_TIMEOUT_MS = 110_000;

export interface ProviderConfig {
  provider: CaptureProvider;
  /** URL de base sans barre finale, ex. https://ai-gateway.vercel.sh/v1 */
  baseUrl: string;
  apiKey: string;
  /** Nom de la variable qui porte la clé (messages d'erreur ; jamais la clé elle-même) */
  apiKeyVar: string;
  model: string;
  /** Compatible OpenAI seulement : mécanisme de sortie JSON demandé en premier */
  jsonMode: JsonMode;
}

export type ConfigResult = { ok: true; config: ProviderConfig } | { ok: false; message: string };

type Env = Record<string, string | undefined>;

const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{1,119}$/;

const NOT_CONFIGURED =
  "Capture IA non configurée : la photo est conservée, l'extraction automatique est désactivée (définir CAPTURE_PROVIDER, CAPTURE_API_KEY et CAPTURE_MODEL, ou ANTHROPIC_API_KEY).";

const env1 = (env: Env, name: string) => {
  const v = env[name]?.trim();
  return v ? v : undefined;
};

/** URL de base validée : https obligatoire (http accepté pour un serveur local de test). */
export function normalizeBaseUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  // Adresse complète collée par erreur : …/chat/completions ou …/messages
  const path = url.pathname.replace(/\/+$/, "").replace(/\/(chat\/completions|messages)$/, "");
  return `${url.origin}${path}`;
}

/** Hôte du fournisseur (enregistré avec chaque capture : où l'image est partie) ; null s'il n'a pas une forme simple. */
export function apiHost(baseUrl: string): string | null {
  try {
    const host = new URL(baseUrl).host.toLowerCase();
    return /^[a-z0-9.-]{1,253}(:[0-9]{1,5})?$/.test(host) ? host : null;
  } catch {
    return null;
  }
}

/** Lit la configuration du fournisseur dans les variables d'environnement (lues sur le serveur uniquement). */
export function resolveCaptureConfig(env: Env): ConfigResult {
  const providerRaw = env1(env, "CAPTURE_PROVIDER")?.toLowerCase();
  const captureKey = env1(env, "CAPTURE_API_KEY");
  const anthropicKey = env1(env, "ANTHROPIC_API_KEY");

  let provider: CaptureProvider;
  if (!providerRaw) {
    if (anthropicKey) provider = "anthropic";
    else if (captureKey) return { ok: false, message: "Capture IA mal configurée : CAPTURE_PROVIDER manquant (anthropic ou openai)." };
    else return { ok: false, message: NOT_CONFIGURED };
  } else if (providerRaw === "anthropic" || providerRaw === "openai") {
    provider = providerRaw;
  } else {
    return { ok: false, message: `Capture IA mal configurée : CAPTURE_PROVIDER « ${providerRaw.slice(0, 30)} » inconnu (anthropic ou openai).` };
  }

  if (provider === "anthropic") {
    const apiKey = captureKey ?? anthropicKey;
    if (!apiKey) return { ok: false, message: NOT_CONFIGURED };
    const model = env1(env, "CAPTURE_MODEL") ?? env1(env, "ANTHROPIC_MODEL") ?? DEFAULT_MODEL;
    if (!MODEL_RE.test(model)) return { ok: false, message: "Capture IA mal configurée : nom de modèle invalide (CAPTURE_MODEL ou ANTHROPIC_MODEL)." };
    const baseRaw = env1(env, "CAPTURE_BASE_URL");
    const baseUrl = baseRaw ? normalizeBaseUrl(baseRaw) : ANTHROPIC_BASE_URL;
    if (!baseUrl) return { ok: false, message: "Capture IA mal configurée : CAPTURE_BASE_URL invalide (adresse https attendue)." };
    return { ok: true, config: { provider, baseUrl, apiKey, apiKeyVar: captureKey ? "CAPTURE_API_KEY" : "ANTHROPIC_API_KEY", model, jsonMode: "json_schema" } };
  }

  const missing = ["CAPTURE_BASE_URL", "CAPTURE_API_KEY", "CAPTURE_MODEL"].filter((n) => !env1(env, n));
  if (missing.length) return { ok: false, message: `Capture IA mal configurée : ${missing.join(", ")} manquant(s) pour CAPTURE_PROVIDER=openai.` };
  const baseUrl = normalizeBaseUrl(env1(env, "CAPTURE_BASE_URL")!);
  if (!baseUrl) return { ok: false, message: "Capture IA mal configurée : CAPTURE_BASE_URL invalide (adresse https attendue)." };
  const model = env1(env, "CAPTURE_MODEL")!;
  if (!MODEL_RE.test(model)) return { ok: false, message: "Capture IA mal configurée : nom de modèle invalide (CAPTURE_MODEL)." };
  const modeRaw = env1(env, "CAPTURE_JSON_MODE")?.toLowerCase() ?? "json_schema";
  if (!(JSON_MODES as readonly string[]).includes(modeRaw)) {
    return { ok: false, message: "Capture IA mal configurée : CAPTURE_JSON_MODE doit valoir json_schema, json_object ou none." };
  }
  return { ok: true, config: { provider, baseUrl, apiKey: captureKey!, apiKeyVar: "CAPTURE_API_KEY", model, jsonMode: modeRaw as JsonMode } };
}

// ---------------------------------------------------------------------------------------------
// Format compatible OpenAI (Chat Completions)
// ---------------------------------------------------------------------------------------------

/**
 * Sans sorties structurées garanties, le modèle doit voir le schéma : il est ajouté aux consignes (texte fixe).
 * Le mot « JSON » y figure (exigé par certains fournisseurs pour response_format json_object).
 */
export const OPENAI_JSON_INSTRUCTIONS = `Réponds uniquement par un objet JSON valide, sans texte avant ni après et sans balises Markdown, conforme à ce schéma JSON (tous les champs sont obligatoires ; null quand une valeur est absente) :
${JSON.stringify(EXTRACTION_SCHEMA)}`;

export function buildOpenAiRequest(opts: { model: string; kind: CaptureKind; mediaType: "image/jpeg" | "image/png"; imageBase64: string; jsonMode: JsonMode }) {
  const body: Record<string, unknown> = {
    model: opts.model,
    max_tokens: MAX_OUTPUT_TOKENS,
    stream: false,
    messages: [
      { role: "system", content: `${SYSTEM_PROMPT}\n\n${OPENAI_JSON_INSTRUCTIONS}` },
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${opts.mediaType};base64,${opts.imageBase64}` } },
          { type: "text", text: userInstruction(opts.kind) },
        ],
      },
    ],
  };
  if (opts.jsonMode === "json_schema") {
    body.response_format = { type: "json_schema", json_schema: { name: "extraction_document", strict: true, schema: EXTRACTION_SCHEMA } };
  } else if (opts.jsonMode === "json_object") {
    body.response_format = { type: "json_object" };
  }
  return body;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const tokens = (v: unknown) => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);

/** Jetons facturés d'une réponse Chat Completions (lisibles même si la réponse est ensuite rejetée). */
export function readOpenAiUsage(body: unknown): { model: string | null; inputTokens: number | null; outputTokens: number | null } {
  if (!isObject(body)) return { model: null, inputTokens: null, outputTokens: null };
  const u = isObject(body.usage) ? body.usage : {};
  return {
    model: typeof body.model === "string" && body.model ? body.model.slice(0, 120) : null,
    inputTokens: tokens(u.prompt_tokens),
    outputTokens: tokens(u.completion_tokens),
  };
}

function apiErrorMessage(body: unknown): string {
  if (!isObject(body)) return "";
  const err = body.error;
  if (typeof err === "string") return err.slice(0, 200);
  if (isObject(err) && typeof err.message === "string") return err.message.slice(0, 200);
  if (typeof body.message === "string") return body.message.slice(0, 200);
  return "";
}

/** Corps d'une réponse de POST /chat/completions -> texte de la réponse. Lève ExtractionError (erreur, refus, troncature). */
export function readOpenAiText(body: unknown): string {
  if (!isObject(body)) throw new ExtractionError("Réponse de l'IA illisible.", "api");
  if (body.error !== undefined && body.error !== null) throw new ExtractionError(`Service d'IA : ${apiErrorMessage(body) || "erreur"}.`, "api");
  if (!Array.isArray(body.choices) || !body.choices.length || !isObject(body.choices[0])) throw new ExtractionError("Réponse de l'IA hors format.", "api");
  const choice = body.choices[0];
  const message = isObject(choice.message) ? choice.message : null;
  if (!message) throw new ExtractionError("Réponse de l'IA hors format.", "api");
  if (typeof message.refusal === "string" && message.refusal.trim()) throw new ExtractionError(REFUSAL_MESSAGE, "refus");
  const finish = typeof choice.finish_reason === "string" ? choice.finish_reason.toLowerCase() : null;
  if (finish === "length" || finish === "max_tokens") throw new ExtractionError(TRUNCATED_MESSAGE, "tronquee");
  if (finish === "content_filter" || finish === "refusal" || finish === "safety") throw new ExtractionError(REFUSAL_MESSAGE, "refus");
  if (finish !== null && !["stop", "end_turn", "eos", "stop_sequence"].includes(finish)) {
    throw new ExtractionError(`Réponse de l'IA inattendue (${finish.slice(0, 40)}).`, "api");
  }
  // Contenu : texte, ou liste de parties { type: "text", text } selon les fournisseurs. Le raisonnement éventuel
  // (reasoning, reasoning_content) est ignoré.
  let text: string | null = null;
  if (typeof message.content === "string") text = message.content;
  else if (Array.isArray(message.content)) {
    const parts = message.content.filter((p): p is { type: string; text: string } => isObject(p) && p.type === "text" && typeof p.text === "string");
    if (parts.length) text = parts.map((p) => p.text).join("");
  }
  if (text === null || !text.trim()) throw new ExtractionError("Réponse de l'IA vide.", "json");
  return text;
}

/** Corps d'une réponse Chat Completions -> extraction validée (JSON toléré entouré de texte, structure stricte). */
export function parseOpenAiResponse(body: unknown): CaptureExtraction {
  return validateExtraction(parseJsonText(readOpenAiText(body), true));
}

// ---------------------------------------------------------------------------------------------
// Appel du fournisseur
// ---------------------------------------------------------------------------------------------

export interface CaptureUsage {
  provider: CaptureProvider;
  /** Hôte de l'API appelée */
  apiHost: string | null;
  /** Modèle renvoyé par l'API, à défaut le modèle demandé */
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
  /** Coût estimé (table de prix indicative) ; null si le modèle n'y figure pas */
  costUsd: number | null;
}

/** Étape où la lecture a échoué : appel HTTP, réponse du service, JSON, ou structure (validation stricte) */
export type FailureStage = "http" | "reponse" | "json" | "schema";

export type ProviderOutcome =
  | { ok: true; extraction: CaptureExtraction; usage: CaptureUsage; jsonMode: JsonMode | null; durationMs: number; rawText: string }
  | { ok: false; error: ExtractionError; stage: FailureStage; usage: CaptureUsage; jsonMode: JsonMode | null; durationMs: number; rawText: string | null; httpStatus: number | null };

export interface CallOptions {
  /** fetch à utiliser (tests, banc d'essai) ; par défaut le fetch global */
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** Options fetch supplémentaires (ex. cache: "no-store" côté Next) */
  init?: RequestInit;
  /** Prix imposé (banc d'essai, modèle absent de la table) en USD par million de jetons */
  priceOverride?: { input: number; output: number } | null;
}

function httpFailure(status: number, body: unknown, config: ProviderConfig, retryAfter: string | null): ExtractionError {
  const apiMessage = apiErrorMessage(body);
  if (status === 401 || status === 403) return new ExtractionError(`Service d'IA : clé ${config.apiKeyVar} refusée${apiMessage ? ` (${apiMessage})` : ""}.`, "auth");
  if (status === 402) return new ExtractionError("Service d'IA : crédit épuisé ou plafond de dépense atteint.", "limite");
  if (status === 429) {
    const wait = retryAfter && /^\d{1,5}$/.test(retryAfter) ? ` (dans ${retryAfter} s)` : "";
    return new ExtractionError(`Service d'IA : limite d'utilisation atteinte, réessayez plus tard${wait}.`, "limite");
  }
  if (status === 404) return new ExtractionError(`Service d'IA : modèle « ${config.model} » ou adresse introuvable${apiMessage ? ` (${apiMessage})` : ""}.`, "api");
  if (status === 408 || status === 504) return new ExtractionError("Le service d'IA n'a pas répondu à temps.", "delai");
  if (status === 413) return new ExtractionError("Service d'IA : image trop lourde pour ce fournisseur.", "api");
  if (status === 529 || status >= 500) return new ExtractionError("Service d'IA : service momentanément surchargé, réessayez plus tard.", "api");
  return new ExtractionError(`Service d'IA : ${apiMessage || `erreur ${status}`}.`, "api");
}

/**
 * Envoie l'image au fournisseur configuré et renvoie l'extraction validée, ou l'échec avec son étape. Ne lève pas
 * d'exception pour une erreur du service : les jetons d'une réponse rejetée (facturés) restent dans usage.
 * Compatible OpenAI : si le service refuse le format JSON demandé (400 ou 422), nouvel essai avec le mécanisme
 * suivant (json_schema -> json_object -> none) ; une requête refusée n'est pas facturée.
 */
export async function extractWithProvider(
  config: ProviderConfig,
  image: { bytes: Uint8Array; mime: "image/jpeg" | "image/png" },
  kind: CaptureKind,
  options: CallOptions = {},
): Promise<ProviderOutcome> {
  const doFetch = options.fetch ?? fetch;
  const started = Date.now();
  const signal = AbortSignal.timeout(options.timeoutMs ?? PROVIDER_TIMEOUT_MS);
  const imageBase64 = Buffer.from(image.bytes).toString("base64");
  const usage: CaptureUsage = { provider: config.provider, apiHost: apiHost(config.baseUrl), model: config.model, inputTokens: null, outputTokens: null, costUsd: null };
  const price = (model: string | null) => {
    if (usage.inputTokens === null || usage.outputTokens === null) return null;
    if (options.priceOverride) return (usage.inputTokens * options.priceOverride.input + usage.outputTokens * options.priceOverride.output) / 1_000_000;
    return estimateCostUsd([model, config.model], usage.inputTokens, usage.outputTokens);
  };

  const modes: (JsonMode | null)[] = config.provider === "anthropic" ? [null] : JSON_MODES.slice(JSON_MODES.indexOf(config.jsonMode));
  let lastHttp: { error: ExtractionError; status: number } | null = null;
  for (const mode of modes) {
    const anthropic = config.provider === "anthropic";
    const url = `${config.baseUrl}/${anthropic ? "messages" : "chat/completions"}`;
    const payload = anthropic
      ? buildExtractionRequest({ model: config.model, kind, mediaType: image.mime, imageBase64 })
      : buildOpenAiRequest({ model: config.model, kind, mediaType: image.mime, imageBase64, jsonMode: mode as JsonMode });
    const headers: Record<string, string> = anthropic
      ? { "content-type": "application/json", "x-api-key": config.apiKey, "anthropic-version": ANTHROPIC_VERSION }
      : { "content-type": "application/json", authorization: `Bearer ${config.apiKey}` };

    let res: Response;
    try {
      res = await doFetch(url, { ...options.init, method: "POST", headers, body: JSON.stringify(payload), signal });
    } catch (e) {
      const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      const error = timeout ? new ExtractionError("Le service d'IA n'a pas répondu à temps.", "delai") : new ExtractionError("Service d'IA injoignable.", "api");
      return { ok: false, error, stage: "http", usage, jsonMode: mode, durationMs: Date.now() - started, rawText: null, httpStatus: null };
    }
    let body: unknown = null;
    try {
      body = await res.json();
    } catch (e) {
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
        return { ok: false, error: new ExtractionError("Le service d'IA n'a pas répondu à temps.", "delai"), stage: "http", usage, jsonMode: mode, durationMs: Date.now() - started, rawText: null, httpStatus: res.status };
      }
      body = null;
    }
    if (!res.ok) {
      const error = httpFailure(res.status, body, config, res.headers.get("retry-after"));
      lastHttp = { error, status: res.status };
      if (!anthropic && (res.status === 400 || res.status === 422) && mode !== "none") continue;
      return { ok: false, error, stage: "http", usage, jsonMode: mode, durationMs: Date.now() - started, rawText: null, httpStatus: res.status };
    }

    const u = anthropic ? readUsage(body) : readOpenAiUsage(body);
    usage.model = u.model ?? config.model;
    usage.inputTokens = u.inputTokens;
    usage.outputTokens = u.outputTokens;
    usage.costUsd = price(u.model);

    let stage: FailureStage = "reponse";
    let rawText: string | null = null;
    try {
      rawText = anthropic ? readAnthropicText(body) : readOpenAiText(body);
      stage = "json";
      const data = parseJsonText(rawText, !anthropic);
      stage = "schema";
      const extraction = validateExtraction(data);
      return { ok: true, extraction, usage, jsonMode: mode, durationMs: Date.now() - started, rawText };
    } catch (e) {
      const error = e instanceof ExtractionError ? e : new ExtractionError("Réponse de l'IA inexploitable.", "api");
      // Réponse vide (code json levé par readOpenAiText) : classée à l'étape JSON
      const finalStage: FailureStage = stage === "reponse" && error.code === "json" ? "json" : stage;
      return { ok: false, error, stage: finalStage, usage, jsonMode: mode, durationMs: Date.now() - started, rawText, httpStatus: res.status };
    }
  }
  // Tous les mécanismes JSON refusés par le service (400 / 422)
  const error = lastHttp?.error ?? new ExtractionError("Service d'IA : requête refusée.", "api");
  return { ok: false, error, stage: "http", usage, jsonMode: "none", durationMs: Date.now() - started, rawText: null, httpStatus: lastHttp?.status ?? null };
}
