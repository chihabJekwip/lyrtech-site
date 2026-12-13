/**
 * Fournisseur d'IA interchangeable (capture photo) : choix par variables d'environnement, requêtes et réponses des
 * deux formats (API Messages d'Anthropic, API compatible OpenAI), erreurs, coût. Aucun appel réel : fetch simulé.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_MODEL, ExtractionError, parseJsonText, validateExtraction } from "../src/lib/admin/capture/extraction.ts";
import { canonicalModel, estimateCostUsd, formatUsd, MODEL_PRICES_USD, modelPrice } from "../src/lib/admin/capture/pricing.ts";
import {
  apiHost,
  buildOpenAiRequest,
  extractWithProvider,
  normalizeBaseUrl,
  parseOpenAiResponse,
  readOpenAiText,
  readOpenAiUsage,
  resolveCaptureConfig,
  type ProviderConfig,
} from "../src/lib/admin/capture/providers.ts";

type Json = Record<string, unknown>;

const doc = (over: Json = {}): Json => ({
  type_document: "liste",
  lisible: true,
  client: null,
  reference: null,
  objet: "Éclairage atelier",
  devise: null,
  prix: "absents",
  lignes: [{ designation: "Réglette LED 120 cm", quantite: 8, unite: "u", prix_unitaire: null, taux_tva: null, remarque: null }],
  remarques: null,
  ...over,
});

const openAiResponse = (content: unknown, over: Json = {}, message: Json = {}): Json => ({
  id: "chatcmpl-test",
  object: "chat.completion",
  model: "qwen3-vl-plus",
  choices: [{ index: 0, message: { role: "assistant", content: typeof content === "string" || Array.isArray(content) || content === null ? content : JSON.stringify(content), ...message }, finish_reason: "stop" }],
  usage: { prompt_tokens: 3000, completion_tokens: 500, total_tokens: 3500 },
  ...over,
});

const anthropicResponse = (payload: unknown, over: Json = {}): Json => ({
  id: "msg_test",
  type: "message",
  role: "assistant",
  model: "claude-haiku-5-5",
  content: [{ type: "text", text: JSON.stringify(payload) }],
  stop_reason: "end_turn",
  usage: { input_tokens: 4000, output_tokens: 600 },
  ...over,
});

describe("capture : choix du fournisseur par variables d'environnement", () => {
  it("rétrocompatibilité : ANTHROPIC_API_KEY seule -> Anthropic, modèle claude-haiku-5-5 par défaut", () => {
    const r = resolveCaptureConfig({ ANTHROPIC_API_KEY: " sk-ant-x " });
    assert.ok(r.ok);
    assert.equal(DEFAULT_MODEL, "claude-haiku-5-5");
    assert.deepEqual(r.config, {
      provider: "anthropic",
      baseUrl: "https://api.anthropic.com/v1",
      apiKey: "sk-ant-x",
      apiKeyVar: "ANTHROPIC_API_KEY",
      model: "claude-haiku-5-5",
      jsonMode: "json_schema",
    });
  });

  it("ANTHROPIC_MODEL reste accepté ; CAPTURE_MODEL a priorité", () => {
    const a = resolveCaptureConfig({ ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "claude-sonnet-5-5" });
    assert.ok(a.ok && a.config.model === "claude-sonnet-5-5");
    const b = resolveCaptureConfig({ ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "claude-sonnet-5-5", CAPTURE_MODEL: "claude-haiku-5-5" });
    assert.ok(b.ok && b.config.model === "claude-haiku-5-5");
  });

  it("CAPTURE_PROVIDER=anthropic avec CAPTURE_API_KEY et une autre adresse", () => {
    const r = resolveCaptureConfig({ CAPTURE_PROVIDER: "Anthropic", CAPTURE_API_KEY: "k2", ANTHROPIC_API_KEY: "k1", CAPTURE_BASE_URL: "https://proxy.example.com/v1/" });
    assert.ok(r.ok);
    assert.equal(r.config.apiKey, "k2");
    assert.equal(r.config.apiKeyVar, "CAPTURE_API_KEY");
    assert.equal(r.config.baseUrl, "https://proxy.example.com/v1");
  });

  it("CAPTURE_PROVIDER=openai : base, clé et modèle obligatoires", () => {
    const ok = resolveCaptureConfig({
      CAPTURE_PROVIDER: "openai",
      CAPTURE_BASE_URL: "https://ai-gateway.vercel.sh/v1",
      CAPTURE_API_KEY: "vck_x",
      CAPTURE_MODEL: "anthropic/claude-haiku-5.5",
      ANTHROPIC_API_KEY: "ignorée",
    });
    assert.ok(ok.ok);
    assert.deepEqual(ok.config, {
      provider: "openai",
      baseUrl: "https://ai-gateway.vercel.sh/v1",
      apiKey: "vck_x",
      apiKeyVar: "CAPTURE_API_KEY",
      model: "anthropic/claude-haiku-5.5",
      jsonMode: "json_schema",
    });
    const missing = resolveCaptureConfig({ CAPTURE_PROVIDER: "openai", CAPTURE_API_KEY: "x" });
    assert.ok(!missing.ok && missing.message.includes("CAPTURE_BASE_URL") && missing.message.includes("CAPTURE_MODEL"));
    // Le message ne contient jamais la clé
    assert.ok(!missing.message.includes("x."));
  });

  it("CAPTURE_JSON_MODE, adresse complète collée, adresse non https, fournisseur inconnu", () => {
    const base = { CAPTURE_PROVIDER: "openai", CAPTURE_API_KEY: "k", CAPTURE_MODEL: "qwen3-vl-flash" };
    const a = resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions", CAPTURE_JSON_MODE: "JSON_OBJECT" });
    assert.ok(a.ok && a.config.baseUrl === "https://dashscope-intl.aliyuncs.com/compatible-mode/v1" && a.config.jsonMode === "json_object");
    assert.ok(!resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "http://api.example.com/v1" }).ok, "http refusé hors serveur local");
    assert.ok(resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "http://127.0.0.1:4010/v1" }).ok, "serveur local de test accepté");
    assert.ok(!resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "https://user:pw@api.example.com/v1" }).ok);
    assert.ok(!resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "https://api.example.com/v1", CAPTURE_JSON_MODE: "xml" }).ok);
    assert.ok(!resolveCaptureConfig({ ...base, CAPTURE_BASE_URL: "https://api.example.com/v1", CAPTURE_MODEL: "modèle avec espaces" }).ok);
    const unknown = resolveCaptureConfig({ CAPTURE_PROVIDER: "gemini", CAPTURE_API_KEY: "k" });
    assert.ok(!unknown.ok && unknown.message.includes("inconnu"));
  });

  it("rien de configuré, ou une clé sans fournisseur : extraction désactivée avec un message clair", () => {
    const none = resolveCaptureConfig({});
    assert.ok(!none.ok && none.message.startsWith("Capture IA non configurée"));
    const keyOnly = resolveCaptureConfig({ CAPTURE_API_KEY: "k" });
    assert.ok(!keyOnly.ok && keyOnly.message.includes("CAPTURE_PROVIDER"));
    assert.ok(!resolveCaptureConfig({ CAPTURE_PROVIDER: "anthropic" }).ok);
  });

  it("adresse et hôte", () => {
    assert.equal(normalizeBaseUrl("https://openrouter.ai/api/v1"), "https://openrouter.ai/api/v1");
    assert.equal(normalizeBaseUrl("https://api.anthropic.com/v1/messages"), "https://api.anthropic.com/v1");
    assert.equal(normalizeBaseUrl("pas une adresse"), null);
    assert.equal(normalizeBaseUrl("https://x.example.com/v1?cle=1"), null);
    assert.equal(apiHost("https://AI-Gateway.vercel.sh/v1"), "ai-gateway.vercel.sh");
    assert.equal(apiHost("http://127.0.0.1:4010/v1"), "127.0.0.1:4010");
  });
});

describe("capture : requête compatible OpenAI", () => {
  it("image en data URL, consignes et schéma fixes, format JSON demandé selon le mode", () => {
    const req = buildOpenAiRequest({ model: "qwen3-vl-flash", kind: "bc_client", mediaType: "image/png", imageBase64: "QUJD", jsonMode: "json_schema" });
    const messages = req.messages as { role: string; content: unknown }[];
    assert.equal(messages.length, 2);
    assert.equal(messages[0].role, "system");
    assert.match(String(messages[0].content), /Lyrtech/);
    assert.match(String(messages[0].content), /JSON/);
    assert.match(String(messages[0].content), /"type_document"/, "le schéma est dans les consignes");
    const parts = messages[1].content as Json[];
    assert.deepEqual(parts[0], { type: "image_url", image_url: { url: "data:image/png;base64,QUJD" } });
    assert.match(String(parts[1].text), /bon de commande/);
    assert.deepEqual(Object.keys(req.response_format as Json), ["type", "json_schema"]);
    assert.equal((req.response_format as { json_schema: { strict: boolean } }).json_schema.strict, true);
    assert.equal(req.stream, false);
    assert.ok((req.max_tokens as number) > 0);
    assert.deepEqual(buildOpenAiRequest({ model: "m", kind: "liste", mediaType: "image/jpeg", imageBase64: "A", jsonMode: "json_object" }).response_format, { type: "json_object" });
    assert.equal("response_format" in buildOpenAiRequest({ model: "m", kind: "liste", mediaType: "image/jpeg", imageBase64: "A", jsonMode: "none" }), false);
  });
});

describe("capture : réponse compatible OpenAI", () => {
  it("réponse JSON pure : extraction validée et jetons lus", () => {
    const body = openAiResponse(doc());
    const e = parseOpenAiResponse(body);
    assert.deepEqual(e.lines, [{ designation: "Réglette LED 120 cm", quantity: "8", unit: "u", unitPriceCents: null, vatRate: null, remark: null }]);
    assert.deepEqual(readOpenAiUsage(body), { model: "qwen3-vl-plus", inputTokens: 3000, outputTokens: 500 });
  });

  it("tolère un JSON entouré de texte, de ```json, de <think> ou des balises de GLM ; contenu en parties", () => {
    const json = JSON.stringify(doc());
    const variants = [
      "```json\n" + json + "\n```",
      "Voici le résultat :\n```\n" + json + "\n```\nBonne journée.",
      "Résultat : " + json + " (fin)",
      "<think>Je lis la photo { pas du JSON }</think>\n" + json,
      "<|begin_of_box|>" + json + "<|end_of_box|>",
    ];
    for (const v of variants) assert.equal(parseOpenAiResponse(openAiResponse(v)).lines.length, 1, v.slice(0, 30));
    assert.equal(parseOpenAiResponse(openAiResponse([{ type: "text", text: json.slice(0, 20) }, { type: "text", text: json.slice(20) }])).lines.length, 1);
    // Raisonnement à part (reasoning_content) : ignoré
    assert.equal(parseOpenAiResponse(openAiResponse(doc(), {}, { reasoning_content: "réflexion…" })).lines.length, 1);
  });

  it("la structure reste validée strictement, même quand le JSON est toléré", () => {
    assert.throws(() => parseOpenAiResponse(openAiResponse("```json\n" + JSON.stringify({ ...doc(), total: 3 }) + "\n```")), /Champ inattendu/);
    assert.throws(() => parseOpenAiResponse(openAiResponse(JSON.stringify({ ...doc(), lignes: [{ designation: "x", quantite: "8" }] }))), ExtractionError);
    assert.throws(() => parseOpenAiResponse(openAiResponse("Je ne peux pas lire ce document.")), (e: unknown) => e instanceof ExtractionError && e.code === "json");
    // Deux blocs ```json : ambigu
    const json = JSON.stringify(doc());
    assert.throws(() => parseOpenAiResponse(openAiResponse("```json\n" + json + "\n```\n```json\n" + json + "\n```")), /ambiguë/);
  });

  it("refus, troncature, filtre, erreur et réponse vide", () => {
    const code = (fn: () => unknown, c: string) => assert.throws(fn, (e: unknown) => e instanceof ExtractionError && e.code === c, c);
    code(() => readOpenAiText(openAiResponse(null, {}, { refusal: "Je ne peux pas aider." })), "refus");
    code(() => readOpenAiText(openAiResponse(doc(), { choices: [{ index: 0, message: { role: "assistant", content: "{" }, finish_reason: "length" }] })), "tronquee");
    code(() => readOpenAiText(openAiResponse(doc(), { choices: [{ index: 0, message: { role: "assistant", content: "" }, finish_reason: "content_filter" }] })), "refus");
    code(() => readOpenAiText(openAiResponse(doc(), { choices: [{ index: 0, message: { role: "assistant", content: null }, finish_reason: "tool_calls" }] })), "api");
    code(() => readOpenAiText({ error: { message: "Provider returned error", code: 502 } }), "api");
    code(() => readOpenAiText(openAiResponse("   ")), "json");
    code(() => readOpenAiText({ choices: [] }), "api");
    code(() => readOpenAiText(null), "api");
  });

  it("le format Anthropic reste strict : pas de JSON entouré de texte", () => {
    assert.throws(() => parseJsonText("```json\n{}\n```", false), ExtractionError);
    assert.deepEqual(parseJsonText("```json\n{}\n```", true), {});
  });
});

describe("capture : appel du fournisseur (fetch simulé)", () => {
  const image = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]), mime: "image/jpeg" as const };
  const anthropicCfg: ProviderConfig = { provider: "anthropic", baseUrl: "https://api.anthropic.com/v1", apiKey: "sk-ant", apiKeyVar: "ANTHROPIC_API_KEY", model: "claude-haiku-5-5", jsonMode: "json_schema" };
  const openaiCfg: ProviderConfig = { provider: "openai", baseUrl: "https://ai-gateway.vercel.sh/v1", apiKey: "vck", apiKeyVar: "CAPTURE_API_KEY", model: "alibaba/qwen3-vl-plus", jsonMode: "json_schema" };

  type Call = { url: string; init: RequestInit; body: Json };
  function fakeFetch(responses: (Response | Error)[]) {
    const calls: Call[] = [];
    const f = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init!, body: JSON.parse(String(init!.body)) });
      const next = responses.shift();
      if (!next) throw new Error("aucune réponse prévue");
      if (next instanceof Error) throw next;
      return next;
    }) as typeof fetch;
    return { f, calls };
  }
  const json = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

  it("Anthropic : en-têtes, adresse, sorties structurées, coût", async () => {
    const { f, calls } = fakeFetch([json(200, anthropicResponse(doc()))]);
    const r = await extractWithProvider(anthropicCfg, image, "liste", { fetch: f });
    assert.ok(r.ok, r.ok ? "" : r.error.message);
    assert.equal(calls[0].url, "https://api.anthropic.com/v1/messages");
    const h = calls[0].init.headers as Record<string, string>;
    assert.equal(h["x-api-key"], "sk-ant");
    assert.ok(h["anthropic-version"]);
    assert.equal((calls[0].body.output_config as { format: { type: string } }).format.type, "json_schema");
    // 4 000 jetons à 0,10 $/M + 600 à 0,50 $/M = 0,0007 $
    assert.deepEqual(r.usage, { provider: "anthropic", apiHost: "api.anthropic.com", model: "claude-haiku-5-5", inputTokens: 4000, outputTokens: 600, costUsd: 0.0007 });
    assert.equal(r.jsonMode, null);
  });

  it("compatible OpenAI : Bearer, /chat/completions, coût d'après le modèle renvoyé ou demandé", async () => {
    const { f, calls } = fakeFetch([json(200, openAiResponse(doc(), { model: "alibaba/qwen3-vl-plus" }))]);
    const r = await extractWithProvider(openaiCfg, image, "liste", { fetch: f });
    assert.ok(r.ok);
    assert.equal(calls[0].url, "https://ai-gateway.vercel.sh/v1/chat/completions");
    assert.equal((calls[0].init.headers as Record<string, string>).authorization, "Bearer vck");
    assert.equal((calls[0].body.response_format as Json).type, "json_schema");
    // Aucune donnée autre que l'image et les consignes fixes
    assert.deepEqual(Object.keys(calls[0].body).sort(), ["max_tokens", "messages", "model", "response_format", "stream"]);
    // 3 000 jetons à 0,20 $/M + 500 à 1,60 $/M = 0,0014 $
    assert.equal(r.usage.costUsd?.toFixed(6), "0.001400");
    assert.equal(r.usage.apiHost, "ai-gateway.vercel.sh");
  });

  it("format JSON refusé par le service (400) : nouvel essai json_object puis sans format", async () => {
    const { f, calls } = fakeFetch([
      json(400, { error: { message: "response_format json_schema is not supported" } }),
      json(422, { error: { message: "json_object unsupported" } }),
      json(200, openAiResponse("Voici : " + JSON.stringify(doc()))),
    ]);
    const r = await extractWithProvider(openaiCfg, image, "liste", { fetch: f });
    assert.ok(r.ok);
    assert.equal(calls.length, 3);
    assert.equal((calls[1].body.response_format as Json).type, "json_object");
    assert.equal("response_format" in calls[2].body, false);
    assert.equal(r.jsonMode, "none");
  });

  it("429, 401, 402, 404, 503, délai dépassé, service injoignable : échec propre, sans relance", async () => {
    const cases: [Response | Error, string, RegExp][] = [
      [json(429, { error: { message: "rate limited" } }, { "retry-after": "20" }), "limite", /réessayez plus tard \(dans 20 s\)/],
      [json(401, { error: { message: "invalid key" } }), "auth", /clé CAPTURE_API_KEY refusée/],
      [json(402, { error: { message: "no credits" } }), "limite", /crédit/],
      [json(404, { error: { message: "model not found" } }), "api", /introuvable/],
      [json(503, {}), "api", /surchargé/],
      [Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" }), "delai", /à temps/],
      [new TypeError("fetch failed"), "api", /injoignable/],
    ];
    for (const [response, code, message] of cases) {
      const { f, calls } = fakeFetch([response]);
      const r = await extractWithProvider(openaiCfg, image, "liste", { fetch: f });
      assert.ok(!r.ok);
      assert.equal(r.error.code, code, r.error.message);
      assert.match(r.error.message, message);
      assert.equal(r.stage, "http");
      assert.equal(calls.length, 1);
      assert.ok(!r.error.message.includes("vck"), "la clé n'apparaît jamais");
    }
  });

  it("délai réel : le fournisseur ne répond pas", async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
    // Les minuteries d'AbortSignal.timeout ne retiennent pas Node : une minuterie garde le test en vie
    const keepAlive = setTimeout(() => {}, 5000);
    try {
      const r = await extractWithProvider(openaiCfg, image, "liste", { fetch: hanging, timeoutMs: 50 });
      assert.ok(!r.ok && r.error.code === "delai");
    } finally {
      clearTimeout(keepAlive);
    }
  });

  it("réponse rejetée : les jetons facturés et le coût sont gardés, l'étape est connue", async () => {
    const { f } = fakeFetch([json(200, openAiResponse("Désolé, illisible."))]);
    const r = await extractWithProvider(openaiCfg, image, "liste", { fetch: f });
    assert.ok(!r.ok);
    assert.equal(r.stage, "json");
    assert.equal(r.usage.inputTokens, 3000);
    assert.ok(r.usage.costUsd !== null && r.usage.costUsd > 0);
    const { f: f2 } = fakeFetch([json(200, openAiResponse({ ...doc(), extra: 1 }))]);
    const r2 = await extractWithProvider(openaiCfg, image, "liste", { fetch: f2 });
    assert.ok(!r2.ok && r2.stage === "schema");
    const { f: f3 } = fakeFetch([json(200, anthropicResponse(doc(), { stop_reason: "refusal" }))]);
    const r3 = await extractWithProvider(anthropicCfg, image, "liste", { fetch: f3 });
    assert.ok(!r3.ok && r3.stage === "reponse" && r3.error.code === "refus" && r3.usage.outputTokens === 600);
  });

  it("modèle absent de la table : coût inconnu", async () => {
    const { f } = fakeFetch([json(200, openAiResponse(doc(), { model: "mistral/pixtral-x" }))]);
    const r = await extractWithProvider({ ...openaiCfg, model: "mistral/pixtral-x" }, image, "liste", { fetch: f });
    assert.ok(r.ok);
    assert.equal(r.usage.costUsd, null);
  });
});

describe("capture : coût indicatif", () => {
  it("table de prix : modèles demandés", () => {
    const expected: Record<string, [number, number]> = {
      "claude-haiku-5-5": [0.1, 0.5],
      "claude-sonnet-5-5": [2, 10],
      "qwen3-vl-flash": [0.063, 0.5],
      "qwen3-vl-plus": [0.2, 1.6],
      "glm-4.6v": [0.3, 0.9],
      "kimi-k2.6": [0.95, 4],
    };
    for (const [m, [i, o]] of Object.entries(expected)) {
      assert.equal(MODEL_PRICES_USD[m].input, i, m);
      assert.equal(MODEL_PRICES_USD[m].output, o, m);
    }
  });

  it("calcul : 1 million de jetons d'entrée et de sortie, et cas courant", () => {
    assert.equal(estimateCostUsd("claude-haiku-5-5", 1_000_000, 1_000_000), 0.6);
    assert.equal(estimateCostUsd("kimi-k2.6", 1_000_000, 1_000_000), 4.95);
    // 5 200 jetons à 2 $/M + 900 à 10 $/M = 0,0194 $
    assert.equal(estimateCostUsd("claude-sonnet-5-5", 5200, 900)?.toFixed(4), "0.0194");
    // 5 200 à 0,10 $/M + 900 à 0,50 $/M = 0,00097 $ : 20 fois moins
    assert.equal(estimateCostUsd("claude-haiku-5-5", 5200, 900)?.toFixed(5), "0.00097");
    assert.equal(estimateCostUsd("glm-4.6v", 2000, 1000)?.toFixed(6), "0.001500");
  });

  it("noms de passerelle, versions datées et variantes renvoient au même prix", () => {
    for (const name of ["anthropic/claude-haiku-5.5", "claude-haiku-5-5-20261001", "CLAUDE-HAIKU-5-5"]) assert.equal(modelPrice(name), MODEL_PRICES_USD["claude-haiku-5-5"], name);
    for (const name of ["zai/glm-4.6v", "z-ai/glm-4.6v", "z-ai/glm-4.6v:nitro"]) assert.equal(modelPrice(name), MODEL_PRICES_USD["glm-4.6v"], name);
    assert.equal(modelPrice("qwen3-vl-plus-2025-09-23"), MODEL_PRICES_USD["qwen3-vl-plus"]);
    assert.equal(modelPrice("moonshotai/kimi-k2.6"), MODEL_PRICES_USD["kimi-k2.6"]);
    assert.equal(canonicalModel("alibaba/qwen3-vl-flash"), "qwen3-vl-flash");
    // Un modèle voisin n'emprunte pas le prix d'un autre
    assert.equal(modelPrice("glm-4.6v-flash"), null);
    assert.equal(modelPrice("qwen3-vl-plus-thinking"), null);
  });

  it("modèle inconnu ou jetons absents : coût inconnu", () => {
    assert.equal(estimateCostUsd("modele-inconnu", 5200, 900), null);
    assert.equal(estimateCostUsd("claude-haiku-5-5", null, 900), null);
    assert.equal(estimateCostUsd(null, 1, 1), null);
    assert.equal(estimateCostUsd(["inconnu", "claude-haiku-5-5"], 1_000_000, 0), 0.1, "second nom proposé");
    assert.equal(formatUsd(null), "coût inconnu");
    assert.equal(formatUsd(0.0194), "0,0194 $");
    assert.equal(formatUsd(0.00097), "0,000970 $");
    assert.equal(formatUsd(0.25), "0,250 $");
  });

  it("la validation est commune aux deux formats", () => {
    const viaOpenAi = parseOpenAiResponse(openAiResponse(doc()));
    assert.deepEqual(viaOpenAi, validateExtraction(doc()));
  });
});
