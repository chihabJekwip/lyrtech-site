/**
 * Migration 20261214000600 (captures photo) sur un vrai Postgres : table captures, bucket privé « captures »
 * et ses politiques de stockage, conversion en brouillon de devis par public.save_document.
 *
 * TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:db
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import pg from "pg";

const ADMIN_URL = process.env.TEST_DATABASE_URL;
const ROOT = join(import.meta.dirname, "..", "..");
const DB_NAME = `lyrtech_captures_${process.pid}`;

type Claims = { email: string; provider?: string };
const ADMIN: Claims = { email: "chihab@ekwip.ma" };
const OUTSIDER: Claims = { email: "stagiaire@lyrtech.ma" };

describe("captures photo (base de données)", { skip: !ADMIN_URL && "TEST_DATABASE_URL non défini" }, () => {
  let pool: pg.Pool;

  async function as<T>(who: Claims | "anon", fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await pool.connect();
    try {
      await c.query("begin");
      if (who === "anon") await c.query("set local role anon");
      else {
        await c.query("set local role authenticated");
        await c.query("select set_config('request.jwt.claims', $1, true)", [
          JSON.stringify({ email: who.email, role: "authenticated", app_metadata: { provider: who.provider ?? "google" } }),
        ]);
      }
      const r = await fn(c);
      await c.query("commit");
      return r;
    } catch (e) {
      await c.query("rollback").catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  }

  const capture = (over: Record<string, unknown> = {}) => {
    const id = crypto.randomUUID();
    return {
      id,
      client_key: crypto.randomUUID(),
      kind: "liste",
      storage_path: `2026/${id}.jpg`,
      mime_type: "image/jpeg",
      size_bytes: 123456,
      ...over,
    };
  };

  async function insertCapture(c: pg.PoolClient, row: Record<string, unknown>) {
    const keys = Object.keys(row);
    await c.query(`insert into captures (${keys.join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(row));
  }

  before(async () => {
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB_NAME}`);
    await admin.query(`create database ${DB_NAME}`);
    await admin.end();
    const url = new URL(ADMIN_URL!);
    url.pathname = `/${DB_NAME}`;
    const setup = new pg.Client({ connectionString: url.toString() });
    await setup.connect();
    await setup.query(readFileSync(join(ROOT, "tests/db/supabase-stub.sql"), "utf8"));
    await setup.query(readFileSync(join(ROOT, "tests/db/supabase-stub-storage.sql"), "utf8"));
    const dir = join(ROOT, "supabase/migrations");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) await setup.query(readFileSync(join(dir, file), "utf8"));
    // Un autre bucket, pour vérifier que les politiques « captures » ne s'y appliquent pas
    await setup.query("insert into storage.buckets (id, name, public) values ('autre', 'autre', false)");
    await setup.end();
    pool = new pg.Pool({ connectionString: url.toString(), max: 4 });
  });

  after(async () => {
    await pool?.end();
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB_NAME} with (force)`);
    await admin.end();
  });

  it("crée un bucket privé, limité à 10 Mo, JPEG et PNG", async () => {
    const r = await pool.query("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'captures'");
    assert.equal(r.rows.length, 1);
    assert.equal(r.rows[0].public, false);
    assert.equal(Number(r.rows[0].file_size_limit), 10485760);
    assert.deepEqual(r.rows[0].allowed_mime_types, ["image/jpeg", "image/png"]);
  });

  it("refuse la table et le stockage au visiteur et aux comptes hors liste blanche", async () => {
    await assert.rejects(as("anon", (c) => c.query("select * from captures")), /permission denied/);
    await assert.rejects(as("anon", (c) => c.query("insert into storage.objects (bucket_id, name) values ('captures', '2026/a.jpg')")), /permission denied|row-level security/);
    await assert.rejects(as(OUTSIDER, (c) => insertCapture(c, capture())), /row-level security/);
    await assert.rejects(as(OUTSIDER, (c) => c.query("insert into storage.objects (bucket_id, name) values ('captures', '2026/b.jpg')")), /row-level security/);
    await assert.rejects(as({ email: "chihab@ekwip.ma", provider: "email" }, (c) => insertCapture(c, capture())), /row-level security/);
  });

  it("donne l'accès aux administrateurs, sans fuite vers les autres comptes", async () => {
    const row = capture();
    await as(ADMIN, (c) => insertCapture(c, row));
    await as(ADMIN, (c) => c.query("insert into storage.objects (bucket_id, name) values ('captures', $1)", [row.storage_path]));
    assert.equal((await as(ADMIN, (c) => c.query("select id from captures where id = $1", [row.id]))).rows.length, 1);
    assert.equal((await as(ADMIN, (c) => c.query("select 1 from storage.objects where name = $1", [row.storage_path]))).rows.length, 1);
    assert.equal((await as(OUTSIDER, (c) => c.query("select id from captures"))).rows.length, 0);
    assert.equal((await as(OUTSIDER, (c) => c.query("select 1 from storage.objects where bucket_id = 'captures'"))).rows.length, 0);
    // Suppression par un compte non autorisé : sans effet
    const del = await as(OUTSIDER, (c) => c.query("delete from storage.objects where bucket_id = 'captures'"));
    assert.equal(del.rowCount, 0);
  });

  it("ne donne aucun droit sur les autres buckets", async () => {
    await assert.rejects(as(ADMIN, (c) => c.query("insert into storage.objects (bucket_id, name) values ('autre', 'x.jpg')")), /row-level security/);
  });

  it("rejette les valeurs hors contrat (statut, type, chemin, taille, doublon d'envoi)", async () => {
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ status: "emise" }))), /captures_status_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ kind: "facture" }))), /captures_kind_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ mime_type: "image/svg+xml" }))), /captures_mime_type_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ storage_path: "../../autre/x.jpg" }))), /captures_storage_path_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ size_bytes: 20 * 1024 * 1024 }))), /captures_size_bytes_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ extraction: JSON.stringify([1, 2]) }))), /captures_extraction_check/);
    const key = crypto.randomUUID();
    await as(ADMIN, (c) => insertCapture(c, capture({ client_key: key })));
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ client_key: key }))), /captures_client_key_key/);
  });

  it("migration 700 : fournisseur, hôte de l'API et coût estimé enregistrés avec contraintes", async () => {
    const row = capture({
      status: "extraite",
      provider: "openai",
      api_host: "ai-gateway.vercel.sh",
      model: "anthropic/claude-haiku-5.5",
      input_tokens: 5200,
      output_tokens: 900,
      cost_usd: 0.00097,
    });
    await as(ADMIN, (c) => insertCapture(c, row));
    const saved = (await pool.query("select provider, api_host, model, cost_usd from captures where id = $1", [row.id])).rows[0];
    assert.deepEqual({ ...saved, cost_usd: Number(saved.cost_usd) }, { provider: "openai", api_host: "ai-gateway.vercel.sh", model: "anthropic/claude-haiku-5.5", cost_usd: 0.00097 });
    // Hôte local avec port (banc d'essai, tests) accepté
    await as(ADMIN, (c) => insertCapture(c, capture({ provider: "anthropic", api_host: "127.0.0.1:4010" })));
    // Colonnes facultatives : une capture sans lecture reste valide
    await as(ADMIN, (c) => insertCapture(c, capture()));
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ provider: "gemini" }))), /captures_provider_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ api_host: "https://api.example.com/v1" }))), /captures_api_host_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ cost_usd: -1 }))), /captures_cost_usd_check/);
    await assert.rejects(as(ADMIN, (c) => insertCapture(c, capture({ model: "m".repeat(121) }))), /captures_model_check/);
    // Le visiteur et les comptes hors liste blanche ne lisent toujours rien
    assert.equal((await as(OUTSIDER, (c) => c.query("select provider, cost_usd from captures"))).rows.length, 0);
  });

  it("migration 700 : les lectures faites avant elle sont attribuées à Anthropic, les autres données ne changent pas", async () => {
    // Base appliquée jusqu'à la migration 600, lectures existantes, puis migration 700
    const name = `${DB_NAME}_reprise`;
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${name}`);
    await admin.query(`create database ${name}`);
    await admin.end();
    const url = new URL(ADMIN_URL!);
    url.pathname = `/${name}`;
    const c = new pg.Client({ connectionString: url.toString() });
    await c.connect();
    try {
      await c.query(readFileSync(join(ROOT, "tests/db/supabase-stub.sql"), "utf8"));
      await c.query(readFileSync(join(ROOT, "tests/db/supabase-stub-storage.sql"), "utf8"));
      const dir = join(ROOT, "supabase/migrations");
      const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
      for (const f of files.filter((f) => f < "20261214000700")) await c.query(readFileSync(join(dir, f), "utf8"));
      const read = capture({ status: "extraite", model: "claude-sonnet-5-5", input_tokens: 5200, output_tokens: 900, extraction: JSON.stringify({ version: 1, lines: [] }) });
      const unread = capture();
      for (const r of [read, unread]) {
        const keys = Object.keys(r);
        await c.query(`insert into captures (${keys.join(", ")}) values (${keys.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(r));
      }
      const before = (await c.query("select id, status, model, input_tokens, output_tokens, extraction from captures order by id")).rows;
      for (const f of files.filter((f) => f >= "20261214000700")) await c.query(readFileSync(join(dir, f), "utf8"));
      const after = (await c.query("select id, status, model, input_tokens, output_tokens, extraction, provider, api_host, cost_usd from captures order by id")).rows;
      const unchanged = ["id", "status", "model", "input_tokens", "output_tokens", "extraction"];
      assert.deepEqual(
        after.map((r) => Object.fromEntries(unchanged.map((k) => [k, r[k]]))),
        before,
      );
      const byId = Object.fromEntries(after.map((r) => [r.id, r]));
      assert.deepEqual([byId[read.id].provider, byId[read.id].api_host, byId[read.id].cost_usd], ["anthropic", "api.anthropic.com", null]);
      assert.deepEqual([byId[unread.id].provider, byId[unread.id].api_host], [null, null]);
    } finally {
      await c.end();
      const a = new pg.Client({ connectionString: ADMIN_URL });
      await a.connect();
      await a.query(`drop database if exists ${name} with (force)`);
      await a.end();
    }
  });

  it("relie la capture au brouillon de devis créé par save_document, sans rien émettre", async () => {
    const row = capture({ status: "extraite", extraction: JSON.stringify({ version: 1, lines: [] }) });
    const docId = await as(ADMIN, async (c) => {
      await insertCapture(c, row);
      const client = (await c.query("insert into clients (name) values ('Riad Atlas') returning id")).rows[0].id;
      const doc = (
        await c.query("select save_document($1::jsonb, $2::jsonb) as id", [
          JSON.stringify({ type: "devis", client_id: client, internal_note: "Brouillon préparé par l'IA" }),
          JSON.stringify([{ designation: "Spot LED 7W", quantity: "12", unit_price_cents: 4500, vat_rate: "20", unit: "u" }]),
        ])
      ).rows[0].id as string;
      await c.query("update captures set status = 'convertie', document_id = $2 where id = $1", [row.id, doc]);
      return doc;
    });
    const doc = (await pool.query("select type, status, total_ttc_cents from documents where id = $1", [docId])).rows[0];
    assert.deepEqual({ ...doc, total_ttc_cents: Number(doc.total_ttc_cents) }, { type: "devis", status: "brouillon", total_ttc_cents: 64800 });
    // Le brouillon supprimé : la capture reste, sans lien
    await as(ADMIN, (c) => c.query("delete from documents where id = $1", [docId]));
    const cap = (await pool.query("select status, document_id from captures where id = $1", [row.id])).rows[0];
    assert.equal(cap.document_id, null);
  });
});
