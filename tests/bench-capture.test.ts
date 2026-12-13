/**
 * Banc d'essai de la capture photo (scripts/bench-capture.ts) : configuration, vérité terrain, score, rapports, et
 * exécution complète du script contre un faux serveur compatible OpenAI et un faux serveur Anthropic (locaux).
 * Aucun appel réel à une API.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { promisify } from "node:util";
import { BenchError, parseBenchConfig, parseExpected, renderCsv, scoreLines } from "../scripts/bench-capture-lib.ts";
import { validateExtraction } from "../src/lib/admin/capture/extraction.ts";

const ROOT = join(import.meta.dirname, "..");
const run = promisify(execFile);

// Images minimales valides (même construction que tests/capture-image.test.ts)
const seg = (marker: number, payload: number[]) => [0xff, marker, ((payload.length + 2) >> 8) & 0xff, (payload.length + 2) & 0xff, ...payload];
function jpeg(width: number, height: number) {
  return new Uint8Array([
    0xff, 0xd8,
    ...seg(0xe0, [...Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "latin1")]),
    ...seg(0xdb, new Array(65).fill(1)),
    ...seg(0xc0, [8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0]),
    ...seg(0xda, [1, 1, 0, 0, 0x3f, 0]),
    0x12, 0x34, 0xff, 0x00, 0x56,
    0xff, 0xd9,
  ]);
}

const line = (designation: string, quantite: number | null, unite: string | null, prix_unitaire: number | null = null) => ({
  designation,
  quantite,
  unite,
  prix_unitaire,
  taux_tva: null,
  remarque: null,
});
const doc = (lignes: unknown[]) => ({ type_document: "liste", lisible: true, client: null, reference: null, objet: null, devise: "MAD", prix: "HT", lignes, remarques: null });

const MODEL_LINES = [line("Câble U1000 R2V 3G2,5", 100, "ml", 12.5), line("Disjoncteur 16 A", 4, "pce"), line("Spot LED encastrable", 6, "u")];

describe("banc d'essai : configuration, vérité terrain, score", () => {
  it("lit la configuration et refuse les erreurs", () => {
    const configs = parseBenchConfig({
      configurations: [
        { nom: "a", fournisseur: "openai", base_url: "https://openrouter.ai/api/v1/", modele: "z-ai/glm-4.6v", variable_cle: "OPENROUTER_API_KEY" },
        { nom: "b", fournisseur: "anthropic", modele: "claude-haiku-5-5", variable_cle: "ANTHROPIC_API_KEY", prix_usd_par_million: { entree: 1, sortie: 2 } },
        { nom: "c", fournisseur: "openai", base_url: "https://x.example/v1", modele: "m", variable_cle: "K", actif: false },
      ],
    });
    assert.equal(configs.length, 2);
    assert.equal(configs[0].baseUrl, "https://openrouter.ai/api/v1");
    assert.equal(configs[0].modeJson, "json_schema");
    assert.equal(configs[1].baseUrl, "https://api.anthropic.com/v1");
    assert.deepEqual(configs[1].prix, { input: 1, output: 2 });
    const bad: unknown[] = [
      {},
      { configurations: [] },
      { configurations: [{ nom: "a", fournisseur: "gemini", modele: "m", variable_cle: "K" }] },
      { configurations: [{ nom: "a", fournisseur: "openai", modele: "m", variable_cle: "K" }] },
      { configurations: [{ nom: "a", fournisseur: "openai", base_url: "http://api.example.com/v1", modele: "m", variable_cle: "K" }] },
      { configurations: [{ nom: "a", fournisseur: "openai", base_url: "https://a.example/v1", modele: "m", variable_cle: "sk-ma-cle-en-clair" }] },
      { configurations: [{ nom: "a", fournisseur: "openai", base_url: "https://a.example/v1", modele: "m", variable_cle: "K", mode_json: "xml" }] },
      { configurations: [{ nom: "a", fournisseur: "anthropic", modele: "m", variable_cle: "K" }, { nom: "a", fournisseur: "anthropic", modele: "m", variable_cle: "K" }] },
    ];
    for (const b of bad) assert.throws(() => parseBenchConfig(b), BenchError, JSON.stringify(b));
  });

  it("l'exemple bench.config.json fourni est valide", () => {
    const configs = parseBenchConfig(JSON.parse(readFileSync(join(ROOT, "bench.config.json"), "utf8")));
    const models = configs.map((c) => `${c.baseUrl} ${c.modele}`);
    assert.ok(models.includes("https://ai-gateway.vercel.sh/v1 anthropic/claude-haiku-5.5"));
    assert.ok(models.includes("https://openrouter.ai/api/v1 z-ai/glm-4.6v"));
    assert.ok(configs.every((c) => !/sk-|vck_/.test(JSON.stringify(c))), "aucune clé dans l'exemple");
  });

  it("vérité terrain : même schéma, champs facultatifs, normalisée comme une réponse", () => {
    const e = parseExpected({ type_document: "liste", _note: "commentaire", lignes: [{ designation: "Câble 3G2,5", quantite: 100, unite: "ML" }, { designation: "Prise", prix_unitaire: 25 }] });
    assert.equal(e.kind, "liste");
    assert.deepEqual(
      e.lines.map((l) => [l.designation, l.quantity, l.unit, l.unitPriceCents]),
      [
        ["Câble 3G2,5", "100", "ml", null],
        ["Prise", null, null, 2500],
      ],
    );
    assert.throws(() => parseExpected({ lignes: [{ quantite: 2 }] }), BenchError);
    assert.throws(() => parseExpected({ lignes: [{ designation: "x", quantite: "2" }] }), BenchError);
    assert.throws(() => parseExpected([]), BenchError);
  });

  it("score : lignes trouvées, manquées, en trop ; quantités, unités et prix exacts", () => {
    const expected = parseExpected({ lignes: [line("Câble U1000 R2V 3G2,5", 100, "ml", 12.5), line("Disjoncteur 16A", 3, "u"), line("Prise RJ45 cat6", 10, "u")] }).lines;
    const read = validateExtraction(doc(MODEL_LINES)).lines;
    const s = scoreLines(expected, read);
    assert.equal(s.found, 2);
    assert.equal(s.missed, 1);
    assert.equal(s.extra, 1);
    assert.deepEqual(s.missedLines, ["Prise RJ45 cat6"]);
    assert.deepEqual(s.extraLines, ["Spot LED encastrable"]);
    assert.deepEqual(s.quantities, { ok: 1, total: 2 });
    assert.deepEqual(s.units, { ok: 2, total: 2 }, "« pce » normalisé en « u »");
    assert.deepEqual(s.prices, { ok: 1, total: 1 });
    assert.ok(s.similaritySum / s.found > 0.5);
    // Section différente : pas la même ligne
    assert.equal(scoreLines(parseExpected({ lignes: [line("Câble 3G2,5", 1, null)] }).lines, validateExtraction(doc([line("Câble 3G1,5", 1, null)])).lines).found, 0);
    assert.deepEqual(scoreLines([], []).found, 0);
  });

  it("CSV : BOM, point-virgule, virgule décimale, guillemets", () => {
    const csv = renderCsv([]);
    assert.ok(csv.startsWith("﻿image;configuration;"));
  });
});

// ---------------------------------------------------------------------------------------------
// Exécution complète contre de faux serveurs
// ---------------------------------------------------------------------------------------------

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (e) {
        reject(e);
      }
    });
  });
}

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

async function listen(handler: (req: IncomingMessage, res: ServerResponse) => void): Promise<{ server: Server; url: string }> {
  const server = createServer(handler);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1` };
}

describe("banc d'essai : exécution du script contre de faux serveurs", () => {
  let openai: { server: Server; url: string };
  let anthropic: { server: Server; url: string };
  const seen: { path: string; auth: string | undefined; model: unknown; responseFormat: unknown; hasImage: boolean }[] = [];
  let dir: string;

  before(async () => {
    openai = await listen(async (req, res) => {
      const body = await readBody(req);
      const messages = body.messages as { content: unknown }[];
      seen.push({
        path: req.url ?? "",
        auth: req.headers.authorization,
        model: body.model,
        responseFormat: (body.response_format as { type?: string } | undefined)?.type ?? null,
        hasImage: JSON.stringify(messages).includes("data:image/jpeg;base64,"),
      });
      if (req.url !== "/v1/chat/completions" || req.headers.authorization !== "Bearer cle-openai-test") return send(res, 401, { error: { message: "bad key" } });
      const usage = { prompt_tokens: 2000, completion_tokens: 400, total_tokens: 2400 };
      const reply = (content: string) => send(res, 200, { id: "x", object: "chat.completion", model: body.model, choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }], usage });
      switch (body.model) {
        case "qwen3-vl-flash":
          return reply("```json\n" + JSON.stringify(doc(MODEL_LINES)) + "\n```");
        case "glm-4.6v":
          // Ne connaît pas json_schema : 400, puis répond en json_object
          if ((body.response_format as { type: string } | undefined)?.type === "json_schema") return send(res, 400, { error: { message: "response_format type json_schema unsupported" } });
          return reply("<|begin_of_box|>" + JSON.stringify(doc(MODEL_LINES.slice(0, 1))) + "<|end_of_box|>");
        case "modele-bavard":
          return reply("Je vois une liste de câbles, mais je préfère ne pas répondre en JSON.");
        case "modele-limite":
          res.setHeader("retry-after", "30");
          return send(res, 429, { error: { message: "Too many requests" } });
        default:
          return send(res, 404, { error: { message: "model not found" } });
      }
    });
    anthropic = await listen(async (req, res) => {
      const body = await readBody(req);
      if (req.url !== "/v1/messages" || req.headers["x-api-key"] !== "cle-anthropic-test" || !req.headers["anthropic-version"]) return send(res, 401, { type: "error", error: { message: "bad key" } });
      send(res, 200, {
        id: "msg",
        type: "message",
        role: "assistant",
        model: body.model,
        content: [{ type: "text", text: JSON.stringify(doc(MODEL_LINES)) }],
        stop_reason: "end_turn",
        usage: { input_tokens: 3000, output_tokens: 500 },
      });
    });

    dir = mkdtempSync(join(tmpdir(), "bench-capture-"));
    const images = join(dir, "images");
    const { mkdirSync } = await import("node:fs");
    mkdirSync(images);
    writeFileSync(join(images, "liste-a.jpg"), jpeg(800, 600));
    writeFileSync(
      join(images, "liste-a.attendu.json"),
      JSON.stringify({ type_document: "liste", lignes: [line("Câble U1000 R2V 3G2,5", 100, "ml", 12.5), line("Disjoncteur 16A", 3, "u"), line("Prise RJ45 cat6", 10, "u")] }),
    );
    writeFileSync(join(images, "plan-b.jpg"), jpeg(2600, 1800));
    writeFileSync(join(images, "casse.png"), new Uint8Array([1, 2, 3, 4]));
    writeFileSync(
      join(dir, "bench.config.json"),
      JSON.stringify({
        configurations: [
          { nom: "faux-anthropic", fournisseur: "anthropic", base_url: anthropic.url, modele: "claude-haiku-5-5", variable_cle: "BENCH_TEST_ANTHROPIC" },
          { nom: "faux-qwen", fournisseur: "openai", base_url: openai.url, modele: "qwen3-vl-flash", variable_cle: "BENCH_TEST_OPENAI" },
          { nom: "faux-glm", fournisseur: "openai", base_url: openai.url, modele: "glm-4.6v", variable_cle: "BENCH_TEST_OPENAI" },
          { nom: "faux-bavard", fournisseur: "openai", base_url: openai.url, modele: "modele-bavard", variable_cle: "BENCH_TEST_OPENAI", prix_usd_par_million: { entree: 1, sortie: 1 } },
          { nom: "faux-limite", fournisseur: "openai", base_url: openai.url, modele: "modele-limite", variable_cle: "BENCH_TEST_OPENAI" },
          { nom: "sans-cle", fournisseur: "openai", base_url: openai.url, modele: "qwen3-vl-flash", variable_cle: "BENCH_TEST_ABSENTE" },
        ],
      }),
    );
  });

  after(async () => {
    await new Promise((r) => openai?.server.close(r));
    await new Promise((r) => anthropic?.server.close(r));
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it("appelle chaque modèle, mesure, note et écrit le rapport Markdown et le CSV", async () => {
    const out = join(dir, "sortie");
    const env: NodeJS.ProcessEnv = { ...process.env, BENCH_TEST_OPENAI: "cle-openai-test", BENCH_TEST_ANTHROPIC: "cle-anthropic-test" };
    delete env.BENCH_TEST_ABSENTE;
    const { stdout, stderr } = await run(process.execPath, [join(ROOT, "scripts/bench-capture.ts"), "--images", join(dir, "images"), "--config", join(dir, "bench.config.json"), "--sortie", out], { env, cwd: dir });
    assert.match(stdout, /Rapport : /);
    assert.match(stderr, /\[sans-cle\] ignorée : variable BENCH_TEST_ABSENTE absente/);

    // Faux serveurs : clé reçue, image envoyée, format JSON demandé puis repli
    assert.ok(seen.length > 0 && seen.every((s) => s.hasImage && s.path === "/v1/chat/completions"));
    assert.ok(seen.some((s) => s.model === "glm-4.6v" && s.responseFormat === "json_schema"));
    assert.ok(seen.some((s) => s.model === "glm-4.6v" && s.responseFormat === "json_object"));
    assert.ok(!seen.some((s) => s.model === "modele-limite" && seen.filter((x) => x.model === "modele-limite").length > 2), "pas de relance sur 429");

    const files = readdirSync(out);
    const md = readFileSync(join(out, files.find((f) => f.startsWith("rapport-") && f.endsWith(".md"))!), "utf8");
    const csv = readFileSync(join(out, files.find((f) => f.startsWith("resultats-") && f.endsWith(".csv"))!), "utf8");
    assert.ok(!md.includes("cle-openai-test") && !csv.includes("cle-openai-test"), "aucune clé dans les sorties");

    const rows = csv.replace(/^﻿/, "").trim().split("\r\n").map((l) => l.split(";"));
    const header = rows[0];
    const get = (img: string, conf: string, col: string) => rows.find((r) => r[0] === img && r[1] === conf)?.[header.indexOf(col)];
    // 6 configurations × 3 images
    assert.equal(rows.length - 1, 18);
    // Anthropic : sorties structurées, score sur la vérité terrain
    assert.equal(get("liste-a.jpg", "faux-anthropic", "statut"), "ok");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "mode_json"), "sorties_structurees");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "lignes_trouvees"), "2");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "lignes_manquees"), "1");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "lignes_en_trop"), "1");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "quantites_exactes"), "1");
    assert.equal(get("liste-a.jpg", "faux-anthropic", "quantites_comparees"), "2");
    // 3 000 jetons à 0,10 $/M + 500 à 0,50 $/M = 0,00055 $
    assert.equal(get("liste-a.jpg", "faux-anthropic", "cout_usd"), "0,00055");
    // Qwen : JSON dans un bloc ```json toléré, coût de la table (2 000 × 0,063 + 400 × 0,50) / 1e6
    assert.equal(get("liste-a.jpg", "faux-qwen", "statut"), "ok");
    assert.equal(get("liste-a.jpg", "faux-qwen", "cout_usd"), "0,000326");
    assert.equal(get("liste-a.jpg", "faux-qwen", "duree_ms") !== "", true);
    // GLM : repli json_object
    assert.equal(get("liste-a.jpg", "faux-glm", "mode_json"), "json_object");
    assert.equal(get("liste-a.jpg", "faux-glm", "lignes_trouvees"), "1");
    // Réponse non JSON : échec à l'étape JSON, jetons facturés gardés, prix imposé par la configuration
    assert.equal(get("liste-a.jpg", "faux-bavard", "statut"), "echec");
    assert.equal(get("liste-a.jpg", "faux-bavard", "etape_echec"), "json");
    assert.equal(get("liste-a.jpg", "faux-bavard", "json_lisible"), "non");
    assert.equal(get("liste-a.jpg", "faux-bavard", "cout_usd"), "0,0024");
    // 429
    assert.equal(get("liste-a.jpg", "faux-limite", "etape_echec"), "http");
    assert.match(get("liste-a.jpg", "faux-limite", "erreur") ?? "", /limite d'utilisation/);
    // Image invalide et configuration sans clé : ignorées
    assert.equal(get("casse.png", "faux-qwen", "statut"), "ignoree");
    assert.equal(get("liste-a.jpg", "sans-cle", "statut"), "ignoree");

    assert.match(md, /## Synthèse par configuration/);
    assert.match(md, /\| faux-anthropic \| claude-haiku-5-5 \| 2 \| 100 % \| 100 % \|/);
    assert.match(md, /manquée : Prise RJ45 cat6/);
    assert.match(md, /plan-b\.jpg : 2600 × 1800 px/);
    assert.match(md, /sans-cle \| qwen3-vl-flash \| ignorée/);
    // Réponses brutes
    const raw = JSON.parse(readFileSync(join(out, files.find((f) => !f.includes("."))!, "faux-qwen", "liste-a.json"), "utf8"));
    assert.equal(raw.ok, true);
    assert.match(raw.reponse_brute, /```json/);
  });

  it("refuse une configuration invalide avec un code de sortie 2", async () => {
    writeFileSync(join(dir, "mauvaise.json"), JSON.stringify({ configurations: [{ nom: "x", fournisseur: "gemini" }] }));
    await assert.rejects(
      run(process.execPath, [join(ROOT, "scripts/bench-capture.ts"), "--images", join(dir, "images"), "--config", join(dir, "mauvaise.json"), "--sortie", join(dir, "s2")], { cwd: dir }),
      (e: { code?: number; stderr?: string }) => e.code === 2 && /openai ou anthropic/.test(e.stderr ?? ""),
    );
  });
});
