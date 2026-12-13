/**
 * Outils communs aux tests de la base : base temporaire, stub Supabase, migrations, exécution sous l'identité
 * d'un utilisateur (rôle et jeton, comme PostgREST).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

export const ADMIN_URL = process.env.TEST_DATABASE_URL;
export const ROOT = join(import.meta.dirname, "..", "..");

export type Claims = { email: string; provider?: string; sub?: string };

export const ADMIN: Claims = { email: "chihab@ekwip.ma" };
export const ADMIN2: Claims = { email: "mohammed.loukili@lyrtech.ma" };

export function migrationFiles(filter: (name: string) => boolean = () => true): string[] {
  const dir = join(ROOT, "supabase/migrations");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".sql") && filter(f))
    .sort()
    .map((f) => join(dir, f));
}

/** Crée une base vide, y applique le stub Supabase, et renvoie son URL. */
export async function createDatabase(name: string): Promise<string> {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();
  const url = new URL(ADMIN_URL!);
  url.pathname = `/${name}`;
  await runSql(url.toString(), [join(ROOT, "tests/db/supabase-stub.sql")]);
  return url.toString();
}

export async function runSql(url: string, files: string[]): Promise<void> {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    for (const f of files) await c.query(readFileSync(f, "utf8"));
  } finally {
    await c.end();
  }
}

export async function dropDatabase(name: string): Promise<void> {
  if (!ADMIN_URL) return;
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.end();
}

/** Exécute fn dans une transaction avec le rôle et le jeton d'un utilisateur, comme PostgREST. */
export async function as<T>(p: pg.Pool, who: Claims | "anon" | "owner", fn: (c: pg.PoolClient) => Promise<T>, commit = true): Promise<T> {
  const c = await p.connect();
  try {
    await c.query("begin");
    if (who === "anon") {
      await c.query("set local role anon");
    } else if (who !== "owner") {
      await c.query("set local role authenticated");
      const claims = { email: who.email, sub: who.sub ?? null, role: "authenticated", app_metadata: { provider: who.provider ?? "google" } };
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    }
    const result = await fn(c);
    await c.query(commit ? "commit" : "rollback");
    return result;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export type Line = {
  kind?: string;
  designation?: string;
  quantity: string;
  unit_price_cents: number;
  discount_pct?: string;
  vat_rate: string;
  unit?: string;
};

export async function saveDocument(c: pg.PoolClient, doc: Record<string, unknown>, lines: Line[] | null) {
  const r = await c.query("select save_document($1::jsonb, $2::jsonb) as id", [JSON.stringify(doc), lines === null ? null : JSON.stringify(lines)]);
  return r.rows[0].id as string;
}

export async function getDoc(c: pg.PoolClient, id: string) {
  return (await c.query("select * from documents where id = $1", [id])).rows[0];
}

export async function rpc<T = string>(c: pg.PoolClient, sql: string, params: unknown[] = []): Promise<T> {
  return (await c.query(`select ${sql} as r`, params)).rows[0].r as T;
}
