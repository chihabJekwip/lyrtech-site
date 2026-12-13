/**
 * Tests des migrations sur un vrai Postgres (16 ou plus) : numérotation, concurrence, RLS, règles de gestion,
 * et concordance des totaux calculés par la base avec src/lib/admin/totals.ts.
 *
 * TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:db
 * Une base temporaire est créée puis supprimée. Sans TEST_DATABASE_URL, ces tests sont ignorés.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import { computeTotals, type LineAmountsInput } from "../../src/lib/admin/totals.ts";

const ADMIN_URL = process.env.TEST_DATABASE_URL;
const ROOT = join(import.meta.dirname, "..", "..");
const DB_NAME = `lyrtech_test_${process.pid}`;
const YEAR = new Date().getFullYear();

let dbUrl = "";
const pools: pg.Pool[] = [];

function pool() {
  const p = new pg.Pool({ connectionString: dbUrl, max: 12 });
  p.on("error", () => {});
  pools.push(p);
  return p;
}

type Claims = { email: string; provider?: string; sub?: string };

/** Exécute fn dans une transaction avec le rôle et le jeton d'un utilisateur, comme PostgREST. */
async function as<T>(p: pg.Pool, who: Claims | "anon", fn: (c: pg.PoolClient) => Promise<T>, commit = true): Promise<T> {
  const c = await p.connect();
  try {
    await c.query("begin");
    if (who === "anon") {
      await c.query("set local role anon");
    } else {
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

const ADMIN: Claims = { email: "chihab@ekwip.ma" };
const ADMIN2: Claims = { email: "mohammed.loukili@lyrtech.ma" };

async function newClient(p: pg.Pool) {
  return as(p, ADMIN, async (c) => (await c.query("insert into clients (kind, name, ice) values ('societe', 'Client test', '001234567000089') returning id")).rows[0].id as string);
}

type Line = { kind?: string; designation?: string; quantity: string; unit_price_cents: number; discount_pct?: string; vat_rate: string };

async function saveDocument(c: pg.PoolClient, doc: Record<string, unknown>, lines: Line[]) {
  const r = await c.query("select save_document($1::jsonb, $2::jsonb) as id", [JSON.stringify(doc), JSON.stringify(lines)]);
  return r.rows[0].id as string;
}

async function getDoc(c: pg.PoolClient, id: string) {
  return (await c.query("select * from documents where id = $1", [id])).rows[0];
}

const LINE: Line = { designation: "Tableau électrique", quantity: "1", unit_price_cents: 1250000, vat_rate: "20" };

describe("base de données", { skip: !ADMIN_URL && "TEST_DATABASE_URL non défini" }, () => {
  let p: pg.Pool;
  let clientId: string;

  before(async () => {
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB_NAME}`);
    await admin.query(`create database ${DB_NAME}`);
    await admin.end();
    const url = new URL(ADMIN_URL!);
    url.pathname = `/${DB_NAME}`;
    dbUrl = url.toString();

    const setup = new pg.Client({ connectionString: dbUrl });
    await setup.connect();
    await setup.query(readFileSync(join(ROOT, "tests/db/supabase-stub.sql"), "utf8"));
    await setup.query(readFileSync(join(ROOT, "tests/db/supabase-stub-storage.sql"), "utf8"));
    const dir = join(ROOT, "supabase/migrations");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      await setup.query(readFileSync(join(dir, file), "utf8"));
    }
    await setup.end();
    p = pool();
    clientId = await newClient(p);
  });

  after(async () => {
    await Promise.all(pools.map((x) => x.end()));
    if (!ADMIN_URL) return;
    const admin = new pg.Client({ connectionString: ADMIN_URL });
    await admin.connect();
    await admin.query(`drop database if exists ${DB_NAME} with (force)`);
    await admin.end();
  });

  describe("accès", () => {
    it("refuse tout au visiteur non connecté", async () => {
      await assert.rejects(as(p, "anon", (c) => c.query("select * from clients")), /permission denied/);
      await assert.rejects(as(p, "anon", (c) => c.query("select * from company_settings")), /permission denied/);
      await assert.rejects(as(p, "anon", (c) => c.query("select save_document('{}', '[]')")), /permission denied/);
    });

    it("ne montre rien à un compte du bon domaine absent de la liste blanche", async () => {
      const rows = await as(p, { email: "stagiaire@lyrtech.ma" }, async (c) => (await c.query("select * from clients")).rows);
      assert.equal(rows.length, 0);
      await assert.rejects(
        as(p, { email: "stagiaire@lyrtech.ma" }, (c) => c.query("insert into clients (name) values ('x')")),
        /row-level security/,
      );
      await assert.rejects(
        as(p, { email: "stagiaire@lyrtech.ma" }, (c) => saveDocument(c, { type: "devis", client_id: clientId }, [LINE])),
        /Accès refusé/,
      );
    });

    it("refuse un autre domaine et une connexion qui n'est pas Google", async () => {
      const gmail = await as(p, { email: "chihab@gmail.com" }, async (c) => (await c.query("select * from clients")).rows);
      assert.equal(gmail.length, 0);
      const password = await as(p, { email: ADMIN.email, provider: "email" }, async (c) => (await c.query("select * from clients")).rows);
      assert.equal(password.length, 0);
    });

    it("donne accès aux administrateurs de la liste blanche", async () => {
      const rows = await as(p, ADMIN2, async (c) => (await c.query("select * from clients")).rows);
      assert.ok(rows.length >= 1);
      const settings = await as(p, ADMIN2, async (c) => (await c.query("select legal_name, ice, if_number, rib from company_settings")).rows[0]);
      assert.deepEqual(settings, { legal_name: "LYRTECH", ice: "002899604000071", if_number: null, rib: null });
    });

    it("n'accepte que les domaines autorisés dans la liste blanche", async () => {
      await assert.rejects(
        as(p, ADMIN, (c) => c.query("insert into admin_users (email) values ('quelquun@gmail.com')")),
        /admin_users_email_check/,
      );
    });

    it("garde au moins un administrateur actif", async () => {
      await assert.rejects(as(p, ADMIN, (c) => c.query("update admin_users set active = false")), /au moins un administrateur/);
      await as(p, ADMIN, (c) => c.query("update admin_users set active = false where email = $1", [ADMIN2.email]));
      const rows = await as(p, ADMIN2, async (c) => (await c.query("select * from clients")).rows);
      assert.equal(rows.length, 0, "un administrateur désactivé perd l'accès");
      await as(p, ADMIN, (c) => c.query("update admin_users set active = true where email = $1", [ADMIN2.email]));
    });

    it("cache le compteur de numérotation", async () => {
      await assert.rejects(as(p, ADMIN, (c) => c.query("select * from document_counters")), /permission denied/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("update document_counters set last_value = 0")), /permission denied/);
    });

    it("hook de création de compte : liste blanche uniquement", async () => {
      const setup = new pg.Client({ connectionString: dbUrl });
      await setup.connect();
      try {
        await setup.query("set role supabase_auth_admin");
        const hook = async (email: string) =>
          (await setup.query("select public.hook_before_user_created($1::jsonb) as r", [JSON.stringify({ user: { email } })])).rows[0].r;
        assert.deepEqual(await hook("chihab@ekwip.ma"), {});
        assert.equal((await hook("inconnu@lyrtech.ma")).error.http_code, 403);
        assert.equal((await hook("chihab@gmail.com")).error.http_code, 403);
      } finally {
        await setup.end();
      }
    });
  });

  describe("numérotation", () => {
    it("numérote les devis à la création, sans trou", async () => {
      const numbers = await as(p, ADMIN, async (c) => {
        const a = await saveDocument(c, { type: "devis", client_id: clientId }, [LINE]);
        const b = await saveDocument(c, { type: "devis", client_id: clientId }, [LINE]);
        return [(await getDoc(c, a)).number, (await getDoc(c, b)).number];
      });
      assert.deepEqual(numbers, [`DEV-${YEAR}-0001`, `DEV-${YEAR}-0002`]);
    });

    it("ne perd pas de numéro quand une transaction est annulée", async () => {
      await as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId }, [LINE]), false);
      const n = await as(p, ADMIN, async (c) => (await getDoc(c, await saveDocument(c, { type: "devis", client_id: clientId }, [LINE]))).number);
      assert.equal(n, `DEV-${YEAR}-0003`);
    });

    it("attribue des numéros uniques et contigus en concurrence", async () => {
      const concurrent = pool();
      const results = await Promise.all(
        Array.from({ length: 12 }, (_, i) =>
          as(
            concurrent,
            ADMIN,
            async (c) => {
              const id = await saveDocument(c, { type: "bon_commande", client_id: clientId }, [LINE]);
              await new Promise((r) => setTimeout(r, 5 + (i % 4) * 5));
              return (await getDoc(c, id)).sequence as number;
            },
            i % 4 !== 3, // une transaction sur quatre est annulée
          ).then((seq) => ({ seq, committed: i % 4 !== 3 })),
        ),
      );
      const committed = await as(p, ADMIN, async (c) =>
        (await c.query("select sequence from documents where type = 'bon_commande' order by sequence")).rows.map((r) => r.sequence as number),
      );
      assert.equal(results.filter((r) => r.committed).length, 9);
      assert.deepEqual(committed, Array.from({ length: 9 }, (_, i) => i + 1), "numéros contigus de 1 à 9");
    });

    it("ne supprime que le dernier devis numéroté, et libère son numéro", async () => {
      const { first, last } = await as(p, ADMIN, async (c) => {
        const ids = (await c.query("select id from documents where type = 'devis' order by sequence")).rows.map((r) => r.id);
        return { first: ids[0], last: ids[ids.length - 1] };
      });
      await assert.rejects(as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [first])), /Seul le dernier/);
      await as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [last]));
      const n = await as(p, ADMIN, async (c) => (await getDoc(c, await saveDocument(c, { type: "devis", client_id: clientId }, [LINE]))).number);
      assert.equal(n, `DEV-${YEAR}-0003`);
    });

    it("ignore un numéro fourni par l'appelant", async () => {
      const doc = await as(p, ADMIN, async (c) => {
        const r = await c.query("insert into documents (type, client_id, number, status) values ('facture', $1, 'FAC-1999-0001', 'emis') returning *", [clientId]);
        return r.rows[0];
      });
      assert.equal(doc.number, null);
      assert.equal(doc.status, "brouillon");
      await as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [doc.id]));
    });
  });

  describe("totaux", () => {
    it("la base calcule les mêmes totaux que l'application", async () => {
      let seed = 42;
      const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
      const rates = ["20", "14", "10", "7", "0", "5.5"];
      for (let doc = 0; doc < 40; doc++) {
        const lines: Line[] = Array.from({ length: 1 + Math.floor(rnd() * 12) }, () => {
          const kind = rnd() < 0.1 ? "section" : rnd() < 0.05 ? "texte" : "article";
          return {
            kind,
            designation: "x",
            quantity: (Math.floor(rnd() * 100000) / 1000).toFixed(3),
            unit_price_cents: Math.floor(rnd() * 5_000_000),
            discount_pct: rnd() < 0.3 ? (Math.floor(rnd() * 10000) / 100).toFixed(2) : "0",
            vat_rate: rates[Math.floor(rnd() * rates.length)],
          };
        });
        const db = await as(p, ADMIN, async (c) => {
          const id = await saveDocument(c, { type: "facture", client_id: clientId }, lines);
          const d = await getDoc(c, id);
          await c.query("delete from documents where id = $1", [id]);
          return { ht: Number(d.total_ht_cents), vat: Number(d.total_vat_cents), ttc: Number(d.total_ttc_cents) };
        });
        const ts = computeTotals(
          lines.map<LineAmountsInput>((l) => ({
            kind: l.kind as LineAmountsInput["kind"],
            quantity: l.quantity,
            unitPriceCents: l.unit_price_cents,
            discountPct: l.discount_pct,
            vatRate: l.vat_rate,
          })),
        );
        assert.deepEqual(db, { ht: ts.htCents, vat: ts.vatCents, ttc: ts.ttcCents }, `document ${doc}`);
      }
    });
  });

  describe("cycle devis -> BC -> facture -> avoir", () => {
    let devis: string;
    let bc: string;
    let facture: string;

    it("refuse de transformer un devis non accepté", async () => {
      devis = await as(p, ADMIN, (c) =>
        saveDocument(c, { type: "devis", client_id: clientId, title: "Villa" }, [
          { kind: "section", designation: "Lot 1", quantity: "0", unit_price_cents: 0, vat_rate: "20" },
          { designation: "Câblage", quantity: "10", unit_price_cents: 15000, vat_rate: "20" },
          { designation: "Caméra", quantity: "2", unit_price_cents: 120000, discount_pct: "10", vat_rate: "20" },
        ]),
      );
      await assert.rejects(as(p, ADMIN, (c) => c.query("select create_document_from($1, 'bon_commande')", [devis])), /Transformation impossible/);
    });

    it("suit les statuts autorisés et fige l'en-tête hors brouillon", async () => {
      await as(p, ADMIN, (c) => c.query("update documents set status = 'envoye' where id = $1", [devis]));
      await assert.rejects(as(p, ADMIN, (c) => c.query("update documents set title = 'autre' where id = $1", [devis])), /Repassez le document en brouillon/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("insert into document_lines (document_id, position, designation) values ($1, 99, 'x')", [devis])), /plus modifiable/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("update documents set status = 'emis' where id = $1", [devis])), /documents_status_check|Changement de statut/);
      await as(p, ADMIN, (c) => c.query("update documents set status = 'accepte' where id = $1", [devis]));
      const d = await as(p, ADMIN, (c) => getDoc(c, devis));
      assert.equal(d.client_snapshot.name, "Client test");
      assert.equal(d.company_snapshot.ice, "002899604000071");
      assert.ok(d.sent_at && d.decided_at);
    });

    it("crée le BC puis la facture en copiant les lignes", async () => {
      bc = await as(p, ADMIN, async (c) => (await c.query("select create_document_from($1, 'bon_commande') as id", [devis])).rows[0].id);
      await as(p, ADMIN, (c) => c.query("update documents set status = 'valide' where id = $1", [bc]));
      facture = await as(p, ADMIN, async (c) => (await c.query("select create_document_from($1, 'facture') as id", [bc])).rows[0].id);
      const { d, lines } = await as(p, ADMIN, async (c) => ({
        d: await getDoc(c, facture),
        lines: (await c.query("select kind, designation from document_lines where document_id = $1 order by position", [facture])).rows,
      }));
      assert.equal(d.number, null, "une facture brouillon n'a pas de numéro");
      assert.equal(d.source_id, bc);
      assert.equal(lines.length, 3);
      // 10 × 150 + 2 × 1 200 × 0,9 = 3 660 HT, TVA 732, TTC 4 392
      assert.equal(Number(d.total_ttc_cents), 439200);
    });

    it("numérote la facture à l'émission et la fige", async () => {
      await as(p, ADMIN, (c) => c.query("update documents set status = 'emis' where id = $1", [facture]));
      const d = await as(p, ADMIN, (c) => getDoc(c, facture));
      assert.equal(d.number, `FAC-${YEAR}-0001`);
      assert.ok(d.issued_at);
      await assert.rejects(as(p, ADMIN, (c) => c.query("update documents set title = 'modifiée' where id = $1", [facture])), /ne peut plus être modifiée/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("update document_lines set unit_price_cents = 1 where document_id = $1", [facture])), /plus modifiable/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("delete from document_lines where document_id = $1", [facture])), /plus modifiable/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [facture])), /Seul un brouillon/);
      await assert.rejects(as(p, ADMIN, (c) => saveDocument(c, { id: facture, type: "facture", client_id: clientId }, [LINE])), /Seul un brouillon/);
      await as(p, ADMIN, (c) => c.query("update documents set internal_note = 'relancer' where id = $1", [facture]));
    });

    it("refuse une facture antidatée par rapport à la dernière émise", async () => {
      const id = await as(p, ADMIN, (c) => saveDocument(c, { type: "facture", client_id: clientId, issue_date: `${YEAR}-01-01` }, [LINE]));
      if (new Date().toISOString().slice(0, 10) !== `${YEAR}-01-01`) {
        await assert.rejects(as(p, ADMIN, (c) => c.query("update documents set status = 'emis' where id = $1", [id])), /antérieure/);
      }
      await as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [id]));
    });

    it("enregistre les paiements et calcule le statut", async () => {
      const status = async () => as(p, ADMIN, async (c) => (await c.query("select * from invoice_balances where document_id = $1", [facture])).rows[0]);
      assert.equal((await status()).payment_status, "non_payee");
      await as(p, ADMIN, (c) => c.query("insert into payments (document_id, amount_cents, method) values ($1, 100000, 'virement')", [facture]));
      assert.equal((await status()).payment_status, "partielle");
      await assert.rejects(as(p, ADMIN, (c) => c.query("insert into payments (document_id, amount_cents, method) values ($1, 400000, 'cheque')", [facture])), /restant dû/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("insert into payments (document_id, amount_cents, method) values ($1, 1, 'cheque')", [bc])), /facture émise/);
      const s = await status();
      assert.equal(Number(s.balance_cents), 339200);
    });

    it("corrige par avoir", async () => {
      const avoir = await as(p, ADMIN, async (c) => (await c.query("select create_document_from($1, 'avoir') as id", [facture])).rows[0].id);
      await as(p, ADMIN, (c) =>
        saveDocument(c, { id: avoir, type: "avoir", client_id: clientId }, [{ designation: "Remise commerciale", quantity: "1", unit_price_cents: 50000, vat_rate: "20" }]),
      );
      await as(p, ADMIN, (c) => c.query("update documents set status = 'emis' where id = $1", [avoir]));
      const { d, bal } = await as(p, ADMIN, async (c) => ({
        d: await getDoc(c, avoir),
        bal: (await c.query("select * from invoice_balances where document_id = $1", [facture])).rows[0],
      }));
      assert.equal(d.number, `AV-${YEAR}-0001`);
      assert.equal(Number(bal.credited_cents), 60000);
      assert.equal(Number(bal.balance_cents), 279200);
      await as(p, ADMIN, (c) => c.query("insert into payments (document_id, amount_cents, method) values ($1, 279200, 'virement')", [facture]));
      const final = await as(p, ADMIN, async (c) => (await c.query("select payment_status from invoice_balances where document_id = $1", [facture])).rows[0]);
      assert.equal(final.payment_status, "payee");
    });

    it("refuse un avoir supérieur au restant de la facture", async () => {
      const avoir = await as(p, ADMIN, async (c) => (await c.query("select create_document_from($1, 'avoir') as id", [facture])).rows[0].id);
      await assert.rejects(as(p, ADMIN, (c) => c.query("update documents set status = 'emis' where id = $1", [avoir])), /dépasse/);
      await as(p, ADMIN, (c) => c.query("delete from documents where id = $1", [avoir]));
    });

    it("protège les pièces d'origine", async () => {
      await assert.rejects(as(p, ADMIN, (c) => c.query("delete from clients where id = $1", [clientId])), /foreign key|violates/);
    });
  });
});
