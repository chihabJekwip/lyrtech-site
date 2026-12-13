import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { describe, it } from "node:test";
import { storageFileName } from "../src/lib/admin/attachments.ts";
import { revisionLetter, revisionNumber } from "../src/lib/admin/documents.ts";
import { paymentsSheet, paymentVat, salesSheet, type JournalDocument } from "../src/lib/admin/export/journal.ts";
import { excelSerial, money, text, toCsv, toXlsx } from "../src/lib/admin/export/spreadsheet.ts";
import { crc32, createZip } from "../src/lib/admin/export/zip.ts";
import { computeRetention } from "../src/lib/admin/retention.ts";
import { scheduleForModel, scheduleLineLabel, scheduleTotalBp, validateSchedule } from "../src/lib/admin/schedule.ts";
import { searchAmount } from "../src/lib/admin/search.ts";
import { computeSituation, type SituationSourceLine } from "../src/lib/admin/situation.ts";
import { computeTotals } from "../src/lib/admin/totals.ts";

/** Relit une archive ZIP produite par createZip */
function readZip(zip: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const files = new Map<string, Uint8Array>();
  let p = 0;
  while (view.getUint32(p, true) === 0x04034b50) {
    const size = view.getUint32(p + 18, true);
    const nameLen = view.getUint16(p + 26, true);
    const name = new TextDecoder().decode(zip.slice(p + 30, p + 30 + nameLen));
    const data = zip.slice(p + 30 + nameLen, p + 30 + nameLen + size);
    const raw = new Uint8Array(inflateRawSync(data));
    assert.equal(crc32(raw), view.getUint32(p + 14, true), `CRC de ${name}`);
    files.set(name, raw);
    p += 30 + nameLen + size;
  }
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50, "fin d'archive");
  assert.equal(view.getUint16(zip.length - 22 + 10, true), files.size, "répertoire central");
  return files;
}

describe("échéancier", () => {
  it("exige exactement 100 %", () => {
    assert.deepEqual(validateSchedule([]), [], "pas d'échéancier : autorisé");
    assert.deepEqual(validateSchedule(scheduleForModel("integral")), []);
    assert.deepEqual(validateSchedule(scheduleForModel("moitie")), []);
    const thirds = [
      { percent: "33,33", trigger: "commande" as const },
      { percent: "33,33", trigger: "livraison" as const },
      { percent: "33,33", trigger: "reception_provisoire" as const },
    ];
    assert.match(validateSchedule(thirds)[0].message, /exactement 100 % \(actuellement 99,99 %\)/);
    thirds[2].percent = "33,34";
    assert.deepEqual(validateSchedule(thirds), []);
    assert.equal(scheduleTotalBp(thirds), 10000);
    assert.match(validateSchedule([{ percent: "101", trigger: "commande" }])[0].message, /entre 0 et 100/);
  });

  it("contrôle les déclencheurs et produit les libellés imprimés", () => {
    assert.match(validateSchedule([{ percent: "100", trigger: "avancement" }])[0].message, /avancement/);
    assert.match(validateSchedule([{ percent: "100", trigger: "jours", trigger_days: "x" }])[0].message, /jours/);
    assert.match(validateSchedule([{ percent: "100", trigger: "libre", label: "" }])[0].message, /texte requis/);
    assert.equal(scheduleLineLabel({ percent: "30", trigger: "commande" }), "30 % à la commande");
    assert.equal(scheduleLineLabel({ percent: "40", trigger: "avancement", trigger_percent: "50" }), "40 % à 50 % d'avancement");
    assert.equal(scheduleLineLabel({ percent: "30", trigger: "jours", trigger_days: 60, label: "date de facture" }), "30 % à 60 jours (date de facture)");
  });
});

describe("révisions", () => {
  it("indices A, B… après le numéro d'origine", () => {
    assert.equal(revisionLetter(0), "");
    assert.equal(revisionNumber("DEV-2026-0012", 0), "DEV-2026-0012");
    assert.equal(revisionNumber("DEV-2026-0012", 1), "DEV-2026-0012-A");
    assert.equal(revisionNumber("DEV-2026-0012", 26), "DEV-2026-0012-Z");
  });
});

describe("lignes de déduction", () => {
  it("entrent négativement dans le HT de leur taux", () => {
    const t = computeTotals([
      { kind: "article", quantity: "1", unitPriceCents: 1000000, vatRate: "20" },
      { kind: "deduction", quantity: "1", unitPriceCents: -300000, vatRate: "20" },
      { kind: "section", quantity: "0", unitPriceCents: 0, vatRate: "20" },
      { kind: "deduction", quantity: "1", unitPriceCents: -1, vatRate: "10" },
    ]);
    assert.equal(t.htCents, 699999);
    assert.deepEqual(
      t.vat.map((v) => [v.rate, v.baseCents, v.vatCents]),
      [
        ["20", 700000, 140000],
        ["10", -1, 0],
      ],
    );
  });
});

describe("situation de travaux", () => {
  const source: SituationSourceLine[] = [
    { id: "a", designation: "Câblage", vatRate: "20", lineHtCents: 1000000, previousPct: "0", previousHtCents: 0 },
    { id: "b", designation: "Photovoltaïque", vatRate: "10", lineHtCents: 500000, previousPct: "0", previousHtCents: 0 },
  ];

  it("déduit l'acompte au prorata de l'avancement, taux par taux", () => {
    const r = computeSituation(source, { a: "50", b: "20" }, { "20.00": 300000, "10": 150000 }, {});
    assert.deepEqual(
      r.lines.map((l) => [l.cumulHtCents, l.periodHtCents]),
      [
        [500000, 500000],
        [100000, 100000],
      ],
    );
    assert.deepEqual(r.deductions, [
      { rate: "20", cents: 150000 },
      { rate: "10", cents: 30000 },
    ]);
    assert.equal(r.totals.htCents, 420000);
    assert.equal(r.totals.ttcCents, 497000);
    assert.equal(r.globalBp, 4000);
  });

  it("à 100 %, rembourse tout l'acompte restant et signale un recul", () => {
    const next = source.map((l, i) => ({ ...l, previousPct: i ? "20" : "50", previousHtCents: i ? 100000 : 500000 }));
    const r = computeSituation(next, { a: "100", b: "100" }, { "20": 300000, "10": 150000 }, { "20": 150000, "10": 30000 });
    assert.equal(r.totals.htCents, 630000);
    const back = computeSituation(next, { a: "40" }, {}, {});
    assert.equal(back.lines[0].backwards, true);
    assert.equal(back.lines[1].backwards, false, "ligne non saisie : avancement précédent conservé");
  });
});

describe("retenue de garantie", () => {
  it("désactivée sans taux, base TTC ou HT, plafond en % du marché", () => {
    assert.equal(computeRetention(null, { htCents: 1000, ttcCents: 1200 }), 0);
    assert.equal(computeRetention({ pct: "10", base: "ttc" }, { htCents: 420000, ttcCents: 497000 }), 49700);
    assert.equal(computeRetention({ pct: "10", base: "ht" }, { htCents: 420000, ttcCents: 497000 }), 42000);
    const contract = { htCents: 1500000, ttcCents: 1750000, otherRetentionCents: 49700 };
    assert.equal(computeRetention({ pct: "10", capPct: "5", base: "ttc" }, { htCents: 630000, ttcCents: 728000 }, contract), 37800);
    assert.equal(computeRetention({ pct: "10", capPct: "5", base: "ttc" }, { htCents: 1, ttcCents: 1 }, { ...contract, otherRetentionCents: 90000 }), 0);
  });
});

describe("export comptable", () => {
  const facture: JournalDocument = {
    id: "f1",
    type: "facture",
    invoice_kind: "situation",
    situation_index: 1,
    number: "FAC-2026-0001",
    issue_date: "2026-11-30",
    client_name: "Société; « Atlas »",
    client_ice: "001234567000089",
    source_number: "DEV-2026-0001",
    retention_cents: 49700,
    lines: [
      { kind: "article", quantity: "1", unit_price_cents: 500000, discount_pct: "0", vat_rate: "20" },
      { kind: "deduction", quantity: "1", unit_price_cents: -150000, discount_pct: "0", vat_rate: "20" },
      { kind: "article", quantity: "1", unit_price_cents: 100000, discount_pct: "0", vat_rate: "10" },
      { kind: "deduction", quantity: "1", unit_price_cents: -30000, discount_pct: "0", vat_rate: "10" },
    ],
  };
  const avoir: JournalDocument = {
    ...facture,
    id: "a1",
    type: "avoir",
    invoice_kind: null,
    number: "AV-2026-0001",
    source_number: "FAC-2026-0001",
    retention_cents: 0,
    lines: [{ kind: "article", quantity: "1", unit_price_cents: 10000, discount_pct: "0", vat_rate: "20" }],
  };

  it("récapitule les ventes : HT et TVA par taux, avoirs en négatif, payé et reste dû hors retenue", () => {
    const sheet = salesSheet([facture, avoir], new Map([["f1", { paidCents: 100000, creditedCents: 12000, releasedCents: 0 }]]), "2026-11-30");
    assert.deepEqual(sheet.header.slice(6, 10), ["HT 20 %", "HT 10 %", "TVA 20 %", "TVA 10 %"]);
    const [f, a] = sheet.rows;
    assert.deepEqual(f.slice(6, 13), [money(350000), money(70000), money(70000), money(7000), money(420000), money(77000), money(497000)]);
    assert.deepEqual(f[13], money(49700), "retenue");
    // 497 000 − 12 000 (avoir) − 100 000 (payé) − 49 700 (retenue) = 335 300
    assert.deepEqual(f[15], money(335300));
    assert.deepEqual(f[1], text("Facture de situation n° 1"));
    assert.deepEqual(a.slice(6, 8), [money(-10000), money(0)]);
    assert.deepEqual(a[12], money(-12000));
  });

  it("ventile la TVA des encaissements au prorata de la facture", () => {
    // 100 000 encaissés sur 497 000 TTC dont 70 000 de TVA à 20 % et 7 000 à 10 %
    assert.deepEqual(paymentVat(100000, facture), [
      { rate: "20", vatCents: 14085 },
      { rate: "10", vatCents: 1408 },
    ]);
    const sheet = paymentsSheet([{ paid_on: "2026-11-30", amount_cents: 100000, method: "virement", reference: "VIR 12", invoice: facture }]);
    assert.deepEqual(sheet.rows[0].slice(-4), [money(14085), money(1408), money(15493), money(84507)]);
  });

  it("écrit un CSV pour Excel en français : BOM, point-virgule, virgule décimale, guillemets", () => {
    const csv = toCsv({ name: "x", header: ["Numéro", "Client", "TTC", "Date"], rows: [[text("FAC-1"), text('Société; « Atlas » "SA"'), money(-123456), { kind: "date", iso: "2026-11-30" }]] });
    assert.deepEqual([...csv.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const body = new TextDecoder().decode(csv.slice(3));
    assert.equal(body, `Numéro;Client;TTC;Date\r\nFAC-1;"Société; « Atlas » ""SA""";-1234,56;30/11/2026\r\n`);
  });

  it("produit des archives ZIP et XLSX valides", () => {
    const zip = createZip([
      { name: "factures/FAC-2026-0001.pdf", data: new TextEncoder().encode("%PDF-1.4 essai") },
      { name: "ventes.csv", data: new Uint8Array(1000).fill(65) },
    ]);
    const files = readZip(zip);
    assert.equal(new TextDecoder().decode(files.get("factures/FAC-2026-0001.pdf")), "%PDF-1.4 essai");
    assert.equal(files.get("ventes.csv")!.length, 1000);
    const xlsx = readZip(toXlsx([salesSheet([facture], new Map(), "2026-11-30")]));
    assert.ok(xlsx.has("[Content_Types].xml") && xlsx.has("xl/workbook.xml") && xlsx.has("xl/worksheets/sheet1.xml") && xlsx.has("xl/styles.xml"));
    const sheet = new TextDecoder().decode(xlsx.get("xl/worksheets/sheet1.xml"));
    assert.match(sheet, /<v>4970\.00<\/v>/);
    assert.match(sheet, /Société; « Atlas »/);
    assert.equal(excelSerial("2026-11-30"), 46356);
  });
});

describe("recherche et stockage", () => {
  it("reconnaît un montant saisi à la française", () => {
    assert.equal(searchAmount("5 250,00"), 525000);
    assert.equal(searchAmount("5250"), 525000);
    assert.equal(searchAmount("1.234,5"), 123450);
    assert.equal(searchAmount("1,234.56"), 123456);
    assert.equal(searchAmount("FAC-2026"), null);
    assert.equal(searchAmount("Atlas"), null);
  });

  it("nettoie les noms de fichiers pour les clés de stockage", () => {
    assert.equal(storageFileName("PV réception (signé).pdf"), "PV-reception-signe-.pdf");
    assert.equal(storageFileName("../../etc/passwd"), "etc-passwd");
    assert.equal(storageFileName("éé"), "ee");
    assert.equal(storageFileName("///"), "fichier");
  });
});
