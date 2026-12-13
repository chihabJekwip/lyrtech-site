/**
 * Tests de la V2 sur un vrai Postgres (16 ou plus) avec la simulation Supabase : échéancier (100 %), révisions,
 * avenants, BC client, factures d'acompte / de situation / de solde, plafond facturé, avancement non décroissant,
 * retenue de garantie, clôture de période, pièces jointes et stockage, journal d'audit, recherche,
 * et reprise des données de la V1.
 *
 * TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:db
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import pg from "pg";
import { computeSituation } from "../../src/lib/admin/situation.ts";
import { scheduleTriggerLabel, type ScheduleTrigger } from "../../src/lib/admin/schedule.ts";
import { ADMIN, ADMIN_URL, as, createDatabase, dropDatabase, getDoc, migrationFiles, rpc, runSql, saveDocument, type Line } from "./helpers.ts";

const DB = `lyrtech_v2_${process.pid}`;
const DB_MIGRATION = `lyrtech_v2m_${process.pid}`;

const L20: Line = { designation: "Câblage courant fort", quantity: "10", unit_price_cents: 100000, vat_rate: "20", unit: "u" };
const L10: Line = { designation: "Installation photovoltaïque", quantity: "1", unit_price_cents: 500000, vat_rate: "10", unit: "forfait" };
const SCHEDULE = [
  { percent: "30", trigger: "commande" },
  { percent: "40", trigger: "avancement", trigger_percent: "50" },
  { percent: "30", trigger: "reception_provisoire" },
];

describe("V2", { skip: !ADMIN_URL && "TEST_DATABASE_URL non défini" }, () => {
  let p: pg.Pool;
  let clientId: string;
  let projectId: string;

  const q = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
    as(p, ADMIN, async (c) => (await c.query(sql, params)).rows as T[]);
  const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await q<T>(sql, params))[0];
  const doc = (id: string) => as(p, ADMIN, (c) => getDoc(c, id));
  const setStatus = (id: string, status: string) => q("update documents set status = $2 where id = $1", [id, status]);
  const upload = async (name: string) => q("insert into storage.objects (bucket_id, name) values ('documents', $1)", [name]);

  /** Devis accepté (le « marché ») avec ses lignes, son échéancier et une retenue de 10 % TTC plafonnée à 5 %. */
  async function acceptedQuote(extra: Record<string, unknown> = {}, lines: Line[] = [{ kind: "section", designation: "Lot 1", quantity: "0", unit_price_cents: 0, vat_rate: "20" }, L20, L10]) {
    const id = await as(p, ADMIN, (c) =>
      saveDocument(c, { type: "devis", client_id: clientId, project_id: projectId, title: "Villa", schedule_model: "personnalise", schedule: SCHEDULE, ...extra }, lines),
    );
    await setStatus(id, "envoye");
    await setStatus(id, "accepte");
    return id;
  }

  before(async () => {
    const url = await createDatabase(DB);
    await runSql(url, migrationFiles());
    p = new pg.Pool({ connectionString: url, max: 6 });
    p.on("error", () => {});
    clientId = (await one<{ id: string }>("insert into clients (kind, name, ice) values ('societe', 'Société Atlas', '001234567000089') returning id")).id;
    projectId = (await one<{ id: string }>("insert into projects (client_id, name) values ($1, 'Villa Anfa') returning id", [clientId])).id;
  });

  after(async () => {
    await p?.end();
    await dropDatabase(DB);
    await dropDatabase(DB_MIGRATION);
  });

  describe("accès", () => {
    it("refuse tout au visiteur non connecté sur les nouvelles tables et fonctions", async () => {
      for (const table of ["attachments", "audit_log", "closed_periods", "payment_schedule_lines", "situation_lines", "retention_releases", "tax_rates", "units"]) {
        await assert.rejects(as(p, "anon", (c) => c.query(`select * from ${table}`)), /permission denied/, table);
      }
      for (const fn of ["create_revision(gen_random_uuid())", "create_deposit_invoice(gen_random_uuid())", "search_admin('x', null)", "contract_status(gen_random_uuid())"]) {
        await assert.rejects(as(p, "anon", (c) => c.query(`select ${fn}`)), /permission denied/, fn);
      }
      const objects = await as(p, "anon", async (c) => (await c.query("select * from storage.objects where bucket_id = 'documents'")).rows);
      assert.equal(objects.length, 0);
      await assert.rejects(as(p, "anon", (c) => c.query("insert into storage.objects (bucket_id, name) values ('documents', 'x')")), /row-level security/);
    });

    it("ne montre rien à un compte absent de la liste blanche", async () => {
      const intrus = { email: "stagiaire@lyrtech.ma" };
      assert.equal((await as(p, intrus, async (c) => (await c.query("select * from audit_log")).rows)).length, 0);
      await assert.rejects(as(p, intrus, (c) => c.query("insert into storage.objects (bucket_id, name) values ('documents', 'y')")), /row-level security/);
      await assert.rejects(as(p, intrus, (c) => c.query("select create_amendment(gen_random_uuid())")), /Accès refusé/);
    });

    it("le compartiment « documents » est privé", async () => {
      const bucket = await as(p, "owner", async (c) => (await c.query("select public from storage.buckets where id = 'documents'")).rows[0]);
      assert.equal(bucket.public, false);
    });
  });

  describe("échéancier", () => {
    it("refuse un total différent de 100 %", async () => {
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule: [{ percent: "30", trigger: "commande" }, { percent: "60", trigger: "livraison" }] }, [L20])),
        /exactement 100 % \(actuellement 90 %\)/,
      );
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule: [{ percent: "50", trigger: "commande" }, { percent: "50.01", trigger: "livraison" }] }, [L20])),
        /exactement 100 %/,
      );
    });

    it("accepte les trois modèles et contrôle chaque déclencheur", async () => {
      for (const schedule of [[{ percent: "100", trigger: "commande" }], [{ percent: "50", trigger: "commande" }, { percent: "50", trigger: "livraison" }], SCHEDULE]) {
        await as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule }, [L20]), false);
      }
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule: [{ percent: "100", trigger: "avancement" }] }, [L20])),
        /payment_schedule_lines_avancement/,
      );
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule: [{ percent: "100", trigger: "libre", label: " " }] }, [L20])),
        /payment_schedule_lines_libre/,
      );
    });

    it("refuse aussi une modification directe qui casse le total", async () => {
      const id = await as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, schedule: SCHEDULE }, [L20]));
      await assert.rejects(q("delete from payment_schedule_lines where document_id = $1 and position = 3", [id]), /exactement 100 %/);
      await assert.rejects(q("update payment_schedule_lines set percent = 35 where document_id = $1 and position = 1", [id]), /exactement 100 %/);
      await setStatus(id, "envoye");
      await assert.rejects(q("update payment_schedule_lines set label = 'x' where document_id = $1", [id]), /plus modifiable/);
      await q("update documents set status = 'refuse' where id = $1", [id]);
    });
  });

  describe("révisions, duplication, avenants", () => {
    let original: string;
    let revA: string;
    let revB: string;

    it("révise un devis : même numéro avec l'indice A, l'original devient « remplacé » et figé", async () => {
      original = await as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId, project_id: projectId, schedule: SCHEDULE }, [L20]));
      await setStatus(original, "envoye");
      revA = await as(p, ADMIN, (c) => rpc(c, "create_revision($1)", [original]));
      const [o, a] = [await doc(original), await doc(revA)];
      assert.equal(a.number, `${o.number}-A`);
      assert.equal(a.revision, 1);
      assert.equal(a.status, "brouillon");
      assert.equal(o.status, "remplace");
      assert.equal(Number(a.total_ttc_cents), Number(o.total_ttc_cents));
      assert.equal((await q("select * from payment_schedule_lines where document_id = $1", [revA])).length, 3);
      await assert.rejects(setStatus(original, "accepte"), /remplacée par une révision/);
      await assert.rejects(q("update documents set title = 'x' where id = $1", [original]), /remplacée par une révision/);
    });

    it("seule la dernière révision peut être acceptée", async () => {
      revB = await as(p, ADMIN, (c) => rpc(c, "create_revision($1)", [revA]));
      assert.match((await doc(revB)).number, /-B$/);
      assert.equal((await doc(revA)).status, "remplace");
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_revision($1)", [revA])), /dernière version/);
      await setStatus(revB, "accepte");
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_revision($1)", [revB])), /dernière version d'un devis non accepté/);
      await assert.rejects(as(p, ADMIN, (c) => c.query("insert into documents (type, client_id, revision_root_id) values ('devis', $1, $2)", [clientId, original])), /accepté est figé/);
      await assert.rejects(q("update documents set notes = 'x' where id = $1", [revB]), /accepté est figé/);
      await assert.rejects(q("delete from documents where id = $1", [revA]), /brouillon|révision/);
    });

    it("refuse de supprimer une révision", async () => {
      const d = await as(p, ADMIN, (c) => saveDocument(c, { type: "devis", client_id: clientId }, [L20]));
      const r = await as(p, ADMIN, (c) => rpc(c, "create_revision($1)", [d]));
      await assert.rejects(q("delete from documents where id = $1", [r]), /révision ne se supprime pas/);
    });

    it("duplique un devis sous un nouveau numéro, sans lien", async () => {
      const copy = await as(p, ADMIN, (c) => rpc(c, "duplicate_document($1)", [revB]));
      const [src, d] = [await doc(revB), await doc(copy)];
      assert.notEqual(d.number.slice(0, 13), src.number.slice(0, 13));
      assert.equal(d.revision, 0);
      assert.equal(d.source_id, null);
      assert.equal(d.project_id, null);
      assert.equal(Number(d.total_ttc_cents), Number(src.total_ttc_cents));
    });

    it("crée un avenant rattaché au devis d'origine et à son chantier", async () => {
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_amendment($1)", [revA])), /devis d'origine accepté/);
      const av = await as(p, ADMIN, (c) => rpc(c, "create_amendment($1)", [revB]));
      const d = await doc(av);
      assert.equal(d.contract_id, revB);
      assert.equal(d.amendment_index, 1);
      assert.equal(d.project_id, projectId);
      assert.match(d.number, /^DEV-\d{4}-\d{4}$/);
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { id: av, type: "devis", client_id: clientId, project_id: null }, [L20])),
        /chantier doit être celui du devis d'origine/,
      );
      const other = (await one<{ id: string }>("insert into clients (name) values ('Autre client') returning id")).id;
      await assert.rejects(
        as(p, ADMIN, (c) => saveDocument(c, { id: av, type: "devis", client_id: other, project_id: projectId }, [L20])),
        /client doit être celui du devis d'origine/,
      );
    });
  });

  describe("marché : BC, acompte, situations, solde, plafond, retenue", () => {
    let m: string;
    let bc: string;
    let acompte: string;
    let sit1: string;

    it("le BC du devis accepté porte la référence du BC client, modifiable après validation", async () => {
      m = await acceptedQuote({ retention_pct: "10", retention_cap_pct: "5" });
      const d = await doc(m);
      assert.equal(Number(d.total_ht_cents), 1500000);
      assert.equal(Number(d.total_ttc_cents), 1750000);
      assert.equal(d.retention_base, "ttc", "base TTC par défaut");
      bc = await as(p, ADMIN, (c) => rpc(c, "create_document_from($1, 'bon_commande')", [m]));
      assert.equal((await doc(bc)).contract_id, m);
      assert.equal((await q("select * from payment_schedule_lines where document_id = $1", [bc])).length, 3, "échéancier recopié");
      await setStatus(bc, "valide");
      await q("update documents set client_order_number = 'BC-CLIENT-42', client_order_date = '2026-01-15' where id = $1", [bc]);
      await assert.rejects(q("update documents set title = 'x' where id = $1", [bc]), /Repassez le document en brouillon/);
    });

    it("génère la facture d'acompte depuis l'échéancier, au prorata de chaque taux", async () => {
      const line = await one<{ id: string }>("select id from payment_schedule_lines where document_id = $1 and position = 1", [m]);
      acompte = await as(p, ADMIN, (c) => rpc(c, "create_deposit_invoice($1)", [line.id]));
      const d = await doc(acompte);
      assert.equal(d.invoice_kind, "acompte");
      assert.equal(d.client_order_number, "BC-CLIENT-42", "BC client recopié");
      assert.equal(Number(d.total_ht_cents), 450000);
      assert.equal(Number(d.total_ttc_cents), 525000);
      assert.equal(Number(d.retention_cents), 0, "pas de retenue sur un acompte");
      assert.equal((await q("select * from payment_schedule_lines where document_id = $1", [acompte])).length, 3, "échéancier recopié");
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_deposit_invoice($1)", [line.id])), /déjà facturée/);
      await setStatus(acompte, "emis");
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_deposit_invoice($1)", [line.id])), /déjà facturée/);
    });

    it("calcule la situation n° 1 : période, remboursement de l'acompte au prorata, retenue", async () => {
      const lines = await q<{ line_id: string; designation: string }>("select line_id, designation from private.contract_lines($1)", [m]);
      const progress = { mode: "ligne", lines: lines.map((l) => ({ line_id: l.line_id, pct: l.designation.startsWith("Câblage") ? "50" : "20" })) };
      sit1 = await as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, null, $2)", [m, JSON.stringify(progress)]));
      const d = await doc(sit1);
      assert.equal(d.situation_index, 1);
      // 20 % : 500 000 − 300 000 × 50 % = 350 000 ; 10 % : 100 000 − 150 000 × 20 % = 70 000
      assert.equal(Number(d.total_ht_cents), 420000);
      assert.equal(Number(d.total_ttc_cents), 497000);
      assert.equal(Number(d.retention_cents), 49700, "10 % du TTC");
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, null, $2)", [m, JSON.stringify({ mode: "global", pct: "60" })])), /déjà en brouillon/);

      // L'aperçu de l'écran de saisie (src/lib/admin/situation.ts) donne les mêmes montants que la base
      const ctx = await as(p, ADMIN, (c) =>
        rpc<{ lines: { id: string; designation: string; vat_rate: number; line_ht: number; previous_pct: number; previous_ht: number }[]; deposits: Record<string, number>; previous_deductions: Record<string, number> }>(
          c,
          "situation_context($1)",
          [m],
        ),
      );
      const preview = computeSituation(
        ctx.lines.map((l) => ({ id: l.id, designation: l.designation, vatRate: String(l.vat_rate), lineHtCents: Number(l.line_ht), previousPct: String(l.previous_pct), previousHtCents: Number(l.previous_ht) })),
        Object.fromEntries(progress.lines.map((l) => [l.line_id, l.pct])),
        ctx.deposits,
        ctx.previous_deductions,
      );
      assert.deepEqual(
        { ht: preview.totals.htCents, vat: preview.totals.vatCents, ttc: preview.totals.ttcCents },
        { ht: Number(d.total_ht_cents), vat: Number(d.total_vat_cents), ttc: Number(d.total_ttc_cents) },
      );
      await setStatus(sit1, "emis");
    });

    it("refuse de faire reculer l'avancement", async () => {
      await assert.rejects(
        as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, null, $2)", [m, JSON.stringify({ mode: "global", pct: "30" })])),
        /ne peut pas reculer : 50 % déjà facturé, 30 % demandé/,
      );
      const line = await one<{ id: string }>("select source_line_id as id from situation_lines where document_id = $1 and position = 1", [sit1]);
      await assert.rejects(
        as(p, ADMIN, async (c) => {
          const id = await rpc(c, "save_progress_invoice($1, null, $2)", [m, JSON.stringify({ mode: "global", pct: "60" })]);
          await c.query("update situation_lines set progress_pct = 10 where document_id = $1 and source_line_id = $2", [id, line.id]);
        }),
        /ne peut pas reculer/,
      );
    });

    it("la facture de solde déduit l'acompte et la situation, la retenue respecte le plafond", async () => {
      const solde = await as(p, ADMIN, (c) => rpc(c, "create_closing_invoice($1, null)", [m]));
      const d = await doc(solde);
      assert.equal(d.invoice_kind, "solde");
      assert.equal(Number(d.total_ht_cents), 630000);
      assert.equal(Number(d.total_ttc_cents), 728000);
      // Plafond : 5 % × 1 750 000 = 87 500, dont 49 700 déjà retenus
      assert.equal(Number(d.retention_cents), 37800);
      const deductions = await q("select designation, unit_price_cents from document_lines where document_id = $1 and kind = 'deduction' order by position", [solde]);
      assert.equal(deductions.length, 4);
      await as(p, ADMIN, (c) => saveDocument(c, { id: solde, type: "facture", client_id: clientId, project_id: projectId, retention_enabled: true }, [L20]));
      assert.equal(Number((await doc(solde)).total_ht_cents), 630000, "les lignes d'une facture calculée ne se remplacent pas");
      await as(p, ADMIN, (c) => saveDocument(c, { id: solde, type: "facture", client_id: clientId, project_id: projectId, retention_enabled: false }, null));
      assert.equal(Number((await doc(solde)).retention_cents), 0, "retenue désactivée sur cette facture");
      await q("delete from documents where id = $1", [solde]);
    });

    it("refuse de facturer au-delà du marché (devis + avenants acceptés)", async () => {
      const sit2 = await as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, null, $2)", [m, JSON.stringify({ mode: "global", pct: "100" })]));
      assert.equal(Number((await doc(sit2)).total_ht_cents), 630000);
      await setStatus(sit2, "emis");
      const status = await as(p, ADMIN, (c) => rpc<Record<string, number>>(c, "contract_status($1)", [m]));
      assert.equal(status.remaining_ht, 0);
      assert.equal(Number(status.progress_pct), 100);
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "create_closing_invoice($1, null)", [m])), /entièrement facturé/);
      // Facture saisie à la main sur le marché : bloquée à l'émission
      const extra = await as(p, ADMIN, async (c) => {
        const r = await c.query("insert into documents (type, invoice_kind, contract_id, client_id) values ('facture', 'standard', $1, $2) returning id", [m, clientId]);
        await c.query("insert into document_lines (document_id, position, designation, quantity, unit_price_cents, vat_rate) values ($1, 1, 'Travaux', 1, 100, 20)", [r.rows[0].id]);
        return r.rows[0].id as string;
      });
      await assert.rejects(setStatus(extra, "emis"), /dépasserait le montant du marché/);
      await q("delete from documents where id = $1", [extra]);
    });

    it("un avenant accepté augmente le marché : la facture de solde le facture", async () => {
      const av = await as(p, ADMIN, (c) => rpc(c, "create_amendment($1)", [m]));
      await as(p, ADMIN, (c) => saveDocument(c, { id: av, type: "devis", client_id: clientId, project_id: projectId }, [{ designation: "Prises supplémentaires", quantity: "4", unit_price_cents: 50000, vat_rate: "20" }]));
      await setStatus(av, "accepte");
      const solde = await as(p, ADMIN, (c) => rpc(c, "create_closing_invoice($1, null)", [m]));
      const d = await doc(solde);
      assert.equal(Number(d.total_ht_cents), 200000);
      const sections = await q<{ designation: string }>("select designation from document_lines where document_id = $1 and kind = 'section' order by position", [solde]);
      assert.ok(sections.some((s) => s.designation.startsWith("Avenant n° 1")));
      await setStatus(solde, "emis");
      assert.equal((await as(p, ADMIN, (c) => rpc<Record<string, number>>(c, "contract_status($1)", [m]))).remaining_ht, 0);
    });

    it("plafonne le paiement au net hors retenue, puis libère la retenue après réception définitive", async () => {
      const bal = await one<Record<string, string>>("select * from invoice_balances where document_id = $1", [sit1]);
      assert.equal(Number(bal.retention_held_cents), 49700);
      assert.equal(Number(bal.balance_cents), 447300);
      await assert.rejects(q("insert into payments (document_id, amount_cents, method) values ($1, 447301, 'virement')", [sit1]), /restant dû/);
      await q("insert into payments (document_id, amount_cents, method) values ($1, 447300, 'virement')", [sit1]);
      assert.equal((await one<Record<string, string>>("select payment_status from invoice_balances where document_id = $1", [sit1])).payment_status, "payee");

      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "release_project_retention($1, null, null)", [projectId])), /PV de réception définitive/);
      // Le PV provisoire ne suffit pas, mais fait passer le chantier en « réceptionné »
      await upload(`projects/${projectId}/pv-provisoire.pdf`);
      await q("insert into attachments (project_id, category, storage_path, file_name, document_date) values ($1, 'pv_reception_provisoire', $2, 'pv-provisoire.pdf', '2026-06-30')", [projectId, `projects/${projectId}/pv-provisoire.pdf`]);
      const project = await one<Record<string, string>>("select status, provisional_acceptance_on::text as d from projects where id = $1", [projectId]);
      assert.deepEqual(project, { status: "receptionne", d: "2026-06-30" });
      await assert.rejects(as(p, ADMIN, (c) => rpc(c, "release_project_retention($1, null, null)", [projectId])), /PV de réception définitive/);

      await upload(`projects/${projectId}/pv-definitif.pdf`);
      const pv = await one<{ id: string }>(
        "insert into attachments (project_id, category, storage_path, file_name) values ($1, 'pv_reception_definitive', $2, 'pv-definitif.pdf') returning id",
        [projectId, `projects/${projectId}/pv-definitif.pdf`],
      );
      await assert.rejects(q("insert into retention_releases (invoice_id, amount_cents, attachment_id) values ($1, 49701, $2)", [sit1, pv.id]), /dépasse la retenue restante/);
      const count = await as(p, ADMIN, (c) => rpc<number>(c, "release_project_retention($1, null, null)", [projectId]));
      assert.equal(count, 3, "situations 1 et 2, solde");
      await q("insert into payments (document_id, amount_cents, method) values ($1, 49700, 'virement')", [sit1]);
      await assert.rejects(q("delete from retention_releases where invoice_id = $1", [sit1]), /portent déjà sur la retenue/);
      await assert.rejects(q("delete from attachments where id = $1", [pv.id]), /foreign key|violates/);
    });
  });

  describe("situation recalculée et avoir sur acompte", () => {
    let m2: string;
    let ac1: string;
    let sit: string;

    it("refuse d'émettre une situation calculée avant un nouvel acompte", async () => {
      m2 = await acceptedQuote({ schedule_model: "moitie", schedule: [{ percent: "50", trigger: "commande" }, { percent: "50", trigger: "livraison" }] }, [
        { designation: "Vidéosurveillance", quantity: "1", unit_price_cents: 100000, vat_rate: "20" },
      ]);
      const lines = await q<{ id: string }>("select id from payment_schedule_lines where document_id = $1 order by position", [m2]);
      ac1 = await as(p, ADMIN, (c) => rpc(c, "create_deposit_invoice($1)", [lines[0].id]));
      await setStatus(ac1, "emis");
      sit = await as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, null, $2)", [m2, JSON.stringify({ mode: "global", pct: "50" })]));
      assert.equal(Number((await doc(sit)).total_ht_cents), 25000, "50 000 de travaux − 25 000 d'acompte remboursé");
      const ac2 = await as(p, ADMIN, (c) => rpc(c, "create_deposit_invoice($1)", [lines[1].id]));
      await setStatus(ac2, "emis");
      await assert.rejects(setStatus(sit, "emis"), /recalculez-la/);
      await as(p, ADMIN, (c) => rpc(c, "save_progress_invoice($1, $2, $3)", [m2, sit, JSON.stringify({ mode: "global", pct: "50" })]));
      assert.equal(Number((await doc(sit)).total_ht_cents), 0);
      await assert.rejects(setStatus(sit, "emis"), /doit être positif/);
      await q("delete from documents where id = $1", [sit]);
    });

    it("refuse un avoir supérieur au reste de la facture d'origine", async () => {
      const av = await as(p, ADMIN, (c) => rpc(c, "create_document_from($1, 'avoir')", [ac1]));
      assert.equal((await doc(av)).contract_id, m2);
      await as(p, ADMIN, (c) => saveDocument(c, { id: av, type: "avoir", client_id: clientId }, [{ designation: "Annulation partielle", quantity: "1", unit_price_cents: 20000, vat_rate: "20" }]));
      await setStatus(av, "emis");
      const av2 = await as(p, ADMIN, (c) => rpc(c, "create_document_from($1, 'avoir')", [ac1]));
      await as(p, ADMIN, (c) => saveDocument(c, { id: av2, type: "avoir", client_id: clientId }, [{ designation: "Solde", quantity: "1", unit_price_cents: 30001, vat_rate: "20" }]));
      await assert.rejects(setStatus(av2, "emis"), /dépasse le montant restant/);
      await q("delete from documents where id = $1", [av2]);
      const status = await as(p, ADMIN, (c) => rpc<Record<string, number>>(c, "contract_status($1)", [m2]));
      assert.equal(status.invoiced_ht, 80000);
      assert.equal(status.remaining_ht, 20000, "reste à facturer après avoir");
    });
  });

  describe("clôture de période", () => {
    let inv: string;

    it("ne clôture qu'un mois échu, et jamais ne rouvre", async () => {
      await assert.rejects(q("insert into closed_periods (month) values (date_trunc('month', current_date))"), /mois échu/);
      await q("insert into closed_periods (month) values ('2025-01-01')");
      await assert.rejects(q("delete from closed_periods where month = '2025-01-01'"), /permission denied/);
      await assert.rejects(q("update closed_periods set note = 'x'"), /permission denied/);
      await assert.rejects(as(p, "owner", (c) => c.query("delete from closed_periods where month = '2025-01-01'")), /ne se rouvre pas/);
      const row = await one<Record<string, string>>("select closed_by from closed_periods");
      assert.equal(row.closed_by, ADMIN.email);
    });

    it("refuse toute émission et tout paiement datés d'un mois clôturé", async () => {
      const draft = await as(p, ADMIN, (c) => saveDocument(c, { type: "facture", client_id: clientId, issue_date: "2025-01-15" }, [L20]));
      await assert.rejects(setStatus(draft, "emis"), /période 01\/2025 est clôturée/);
      await q("delete from documents where id = $1", [draft]);

      inv = await as(p, ADMIN, (c) => saveDocument(c, { type: "facture", client_id: clientId }, [L20]));
      await setStatus(inv, "emis");
      await assert.rejects(q("insert into payments (document_id, amount_cents, method, paid_on) values ($1, 100, 'virement', '2025-01-10')", [inv]), /clôturée/);
      const pay = await one<{ id: string }>("insert into payments (document_id, amount_cents, method, paid_on) values ($1, 100, 'virement', '2025-02-10') returning id", [inv]);
      await q("insert into closed_periods (month) values ('2025-02-01')");
      await assert.rejects(q("delete from payments where id = $1", [pay.id]), /période clôturée/);
      await assert.rejects(q("update payments set paid_on = current_date where id = $1", [pay.id]), /période clôturée/);
    });
  });

  describe("pièces jointes", () => {
    it("exige le fichier dans le stockage", async () => {
      await assert.rejects(
        q("insert into attachments (project_id, category, storage_path, file_name) values ($1, 'photo', 'projects/absent.jpg', 'absent.jpg')", [projectId]),
        /introuvable dans le stockage/,
      );
    });

    it("interdit de supprimer une pièce liée à une facture émise, et son fichier", async () => {
      const inv = await as(p, ADMIN, (c) => saveDocument(c, { type: "facture", client_id: clientId, project_id: projectId }, [L20]));
      await upload(`documents/${inv}/bon-livraison.pdf`);
      const att = await one<{ id: string; project_id: string }>(
        "insert into attachments (document_id, category, storage_path, file_name) values ($1, 'autre', $2, 'bon-livraison.pdf') returning id, project_id",
        [inv, `documents/${inv}/bon-livraison.pdf`],
      );
      assert.equal(att.project_id, projectId, "chantier repris du document");
      await setStatus(inv, "emis");
      await assert.rejects(q("delete from attachments where id = $1", [att.id]), /ne peut plus être supprimée/);
      await assert.rejects(q("update attachments set file_name = 'autre.pdf' where id = $1", [att.id]), /seule la note/);
      await q("update attachments set note = 'Signé par le client' where id = $1", [att.id]);
      const deleted = await as(p, ADMIN, async (c) => (await c.query("delete from storage.objects where name = $1", [`documents/${inv}/bon-livraison.pdf`])).rowCount);
      assert.equal(deleted, 0, "le fichier d'une pièce enregistrée reste");
    });

    it("supprime une pièce libre et son fichier ; le retrait du PV provisoire rouvre le chantier", async () => {
      const pid = (await one<{ id: string }>("insert into projects (client_id, name) values ($1, 'Bureaux') returning id", [clientId])).id;
      await upload(`projects/${pid}/pv.pdf`);
      const att = await one<{ id: string }>("insert into attachments (project_id, category, storage_path, file_name) values ($1, 'pv_reception_provisoire', $2, 'pv.pdf') returning id", [pid, `projects/${pid}/pv.pdf`]);
      assert.equal((await one<{ status: string }>("select status from projects where id = $1", [pid])).status, "receptionne");
      await q("delete from attachments where id = $1", [att.id]);
      assert.equal((await one<{ status: string }>("select status from projects where id = $1", [pid])).status, "en_cours");
      const deleted = await as(p, ADMIN, async (c) => (await c.query("delete from storage.objects where name = $1", [`projects/${pid}/pv.pdf`])).rowCount);
      assert.equal(deleted, 1);
    });

    it("refuse un BC signé hors document", async () => {
      await upload("projects/bc.pdf");
      await assert.rejects(q("insert into attachments (project_id, category, storage_path, file_name) values ($1, 'bc_signe', 'projects/bc.pdf', 'bc.pdf')", [projectId]), /se joint à un document/);
    });
  });

  describe("libellés communs à la base et à l'application", () => {
    it("libellé des échéances identique en SQL et en TypeScript", async () => {
      const cases: [ScheduleTrigger, string | null, number | null, string | null][] = [
        ["commande", null, null, null],
        ["demarrage", null, null, "lot 1"],
        ["avancement", "33.5", null, null],
        ["livraison", null, null, null],
        ["reception_provisoire", null, null, null],
        ["jours", null, 60, "date de facture"],
        ["libre", null, null, "À la mise en service"],
      ];
      for (const [trigger, pct, days, label] of cases) {
        const sql = await as(p, ADMIN, (c) => rpc<string>(c, "private.schedule_trigger_label($1, $2::numeric, $3::integer, $4)", [trigger, pct, days, label]));
        assert.equal(scheduleTriggerLabel({ trigger, trigger_percent: pct, trigger_days: days, label }), sql, trigger);
      }
    });
  });

  describe("journal d'audit et recherche", () => {
    it("trace qui a fait quoi, sans écriture directe possible", async () => {
      const rows = await q<{ table_name: string; action: string; actor_email: string }>("select distinct table_name, action, actor_email from audit_log");
      for (const [table, action] of [["documents", "insert"], ["documents", "update"], ["document_lines", "insert"], ["payments", "insert"], ["attachments", "insert"], ["attachments", "delete"], ["closed_periods", "insert"], ["retention_releases", "insert"]]) {
        assert.ok(rows.some((r) => r.table_name === table && r.action === action && r.actor_email === ADMIN.email), `${table} ${action}`);
      }
      const statusChange = await one<{ changes: Record<string, { avant: unknown; apres: unknown }> }>(
        "select changes from audit_log where table_name = 'documents' and action = 'update' and changes ? 'status' order by id limit 1",
      );
      assert.ok(statusChange.changes.status.avant && statusChange.changes.status.apres);
      await assert.rejects(q("insert into audit_log (table_name, action) values ('x', 'insert')"), /permission denied/);
      await assert.rejects(q("delete from audit_log"), /permission denied/);
      await assert.rejects(q("update audit_log set actor_email = 'x'"), /permission denied/);
    });

    it("cherche par client, numéro, BC client et montant", async () => {
      const search = (text: string, amount: number | null = null) =>
        q<{ kind: string; label: string }>("select * from search_admin($1, $2)", [text, amount]);
      assert.ok((await search("atlas")).some((r) => r.kind === "client"));
      assert.ok((await search("BC-CLIENT-42")).some((r) => r.kind === "document"));
      assert.ok((await search("DEV-")).length > 0);
      assert.ok((await search("", 525000)).some((r) => r.kind === "document"), "facture d'acompte de 5 250,00");
      assert.ok((await search("", 447300)).some((r) => r.kind === "paiement"));
      assert.equal((await search("%")).length, 0, "les jokers sont échappés");
    });
  });

  describe("reprise des données de la V1", () => {
    it("rattache les BC, factures et avoirs existants à leur devis, sans toucher aux pièces émises", async () => {
      const url = await createDatabase(DB_MIGRATION);
      await runSql(url, migrationFiles((f) => f < "20261214"));
      const pool = new pg.Pool({ connectionString: url, max: 2 });
      try {
        const ids = await as(pool, ADMIN, async (c) => {
          const client = (await c.query("insert into clients (name) values ('Client V1') returning id")).rows[0].id;
          const devis = await saveDocument(c, { type: "devis", client_id: client }, [L20]);
          await c.query("update documents set status = 'accepte' where id = $1", [devis]);
          const bc = (await c.query("select create_document_from($1, 'bon_commande') as id", [devis])).rows[0].id;
          await c.query("update documents set status = 'valide' where id = $1", [bc]);
          const fac = (await c.query("select create_document_from($1, 'facture') as id", [bc])).rows[0].id;
          await c.query("update documents set status = 'emis' where id = $1", [fac]);
          await c.query("insert into payments (document_id, amount_cents, method) values ($1, 1000, 'virement')", [fac]);
          const avoir = (await c.query("select create_document_from($1, 'avoir') as id", [fac])).rows[0].id;
          await saveDocument(c, { id: avoir, type: "avoir", client_id: client }, [{ designation: "Remise", quantity: "1", unit_price_cents: 5000, vat_rate: "20" }]);
          await c.query("update documents set status = 'emis' where id = $1", [avoir]);
          return { devis, bc, fac, avoir };
        });
        const before = await as(pool, ADMIN, async (c) => (await c.query("select id, number, total_ttc_cents, updated_at from documents order by id")).rows);
        await runSql(url, migrationFiles((f) => f >= "20261214"));
        const after = await as(pool, ADMIN, async (c) => (await c.query("select id, number, total_ttc_cents, updated_at from documents order by id")).rows);
        assert.deepEqual(after, before, "numéros, montants et dates de modification inchangés");
        const docs = await as(pool, ADMIN, async (c) => (await c.query("select id, type, contract_id, invoice_kind from documents")).rows);
        const byId = Object.fromEntries(docs.map((d) => [d.id, d]));
        assert.equal(byId[ids.bc].contract_id, ids.devis);
        assert.equal(byId[ids.fac].contract_id, ids.devis);
        assert.equal(byId[ids.fac].invoice_kind, "standard");
        assert.equal(byId[ids.avoir].contract_id, ids.devis);
        await assert.rejects(as(pool, ADMIN, (c) => c.query("update documents set title = 'x' where id = $1", [ids.fac])), /ne peut plus être modifiée/);
        const bal = await as(pool, ADMIN, async (c) => (await c.query("select payment_status, retention_held_cents from invoice_balances where document_id = $1", [ids.fac])).rows[0]);
        assert.equal(bal.payment_status, "partielle");
        assert.equal(Number(bal.retention_held_cents), 0);
      } finally {
        await pool.end();
      }
    });
  });
});
