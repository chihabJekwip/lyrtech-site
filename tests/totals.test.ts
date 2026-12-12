import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeTotals, lineHtCents, type LineAmountsInput } from "../src/lib/admin/totals.ts";
import { formatCents, formatDecimal, parseCents, percentOf } from "../src/lib/admin/money.ts";
import { divRound, parseScaled } from "../src/lib/admin/decimal.ts";

const art = (quantity: string | number, unitPriceCents: number, vatRate: string | number = 20, discountPct: string | number = 0): LineAmountsInput => ({
  kind: "article",
  quantity,
  unitPriceCents,
  vatRate,
  discountPct,
});

describe("décimaux exacts", () => {
  it("lit les saisies françaises et anglaises", () => {
    assert.equal(parseScaled("1 234,5", 2), 123450n);
    assert.equal(parseScaled("1234.56", 2), 123456n);
    assert.equal(parseScaled("0,005", 2), 1n);
    assert.equal(parseScaled("0,004", 2), 0n);
    assert.equal(parseScaled(12.5, 3), 12500n);
    assert.equal(parseScaled("abc", 2), null);
    assert.equal(parseScaled("", 2), null);
    assert.equal(parseScaled("-2,345", 2), -235n);
  });

  it("arrondit les demis en s'éloignant de zéro", () => {
    assert.equal(divRound(5n, 10n), 1n);
    assert.equal(divRound(4n, 10n), 0n);
    assert.equal(divRound(15n, 10n), 2n);
    assert.equal(divRound(-15n, 10n), -2n);
    assert.equal(divRound(25n, 10n), 3n);
  });

  it("formate les montants et quantités", () => {
    assert.equal(formatCents(123456789), "1 234 567,89");
    assert.equal(formatCents(5), "0,05");
    assert.equal(formatCents(-150), "-1,50");
    assert.equal(formatDecimal("1.500"), "1,5");
    assert.equal(formatDecimal("12000"), "12 000");
    assert.equal(parseCents("2 500,00"), 250000);
    assert.equal(percentOf(10005, 20), 2001);
  });
});

describe("HT de ligne", () => {
  it("multiplie quantité et prix", () => {
    assert.equal(lineHtCents(art(3, 12550)), 37650);
  });

  it("gère les quantités décimales au millième", () => {
    // 2,125 m × 33,33 = 70,82625 -> 70,83
    assert.equal(lineHtCents(art("2,125", 3333)), 7083);
  });

  it("applique la remise puis arrondit au centime", () => {
    // 1 × 99,99 × (1 − 12,5 %) = 87,49125 -> 87,49
    assert.equal(lineHtCents(art(1, 9999, 20, "12.5")), 8749);
    // 3 × 0,15 × (1 − 50 %) = 0,225 -> 0,23 (demi vers le haut)
    assert.equal(lineHtCents(art(3, 15, 20, 50)), 23);
    assert.equal(lineHtCents(art(2, 10000, 20, 100)), 0);
  });

  it("ignore sections et textes", () => {
    assert.equal(lineHtCents({ kind: "section", quantity: 5, unitPriceCents: 100, vatRate: 20 }), 0);
    assert.equal(lineHtCents({ kind: "texte", quantity: 5, unitPriceCents: 100, vatRate: 20 }), 0);
  });
});

describe("totaux du document", () => {
  it("ventile la TVA par taux et arrondit par taux, pas par ligne", () => {
    // Trois lignes à 0,05 HT à 20 % : TVA par ligne 0,01 chacune (0,03 en tout si on arrondissait ligne à ligne),
    // TVA par taux = arrondi(0,15 × 20 %) = 0,03 ; avec 0,07 : arrondi(0,21 × 20 %) = 0,04 (et non 3 × 0,01)
    const t = computeTotals([art(1, 7), art(1, 7), art(1, 7)]);
    assert.equal(t.htCents, 21);
    assert.equal(t.vatCents, 4);
    assert.equal(t.ttcCents, 25);
  });

  it("additionne plusieurs taux, du plus élevé au plus bas", () => {
    const t = computeTotals([art(2, 150000, 20), art(1, 80000, 10), art(4, 2500, 20), art(1, 120000, 0)]);
    assert.deepEqual(t.vat, [
      { rate: "20", baseCents: 310000, vatCents: 62000 },
      { rate: "10", baseCents: 80000, vatCents: 8000 },
      { rate: "0", baseCents: 120000, vatCents: 0 },
    ]);
    assert.equal(t.htCents, 510000);
    assert.equal(t.vatCents, 70000);
    assert.equal(t.ttcCents, 580000);
  });

  it("regroupe « 20 », « 20.00 » et « 20,0 » sous le même taux", () => {
    const t = computeTotals([art(1, 1000, "20"), art(1, 1000, "20.00"), art(1, 1000, "20,0")]);
    assert.equal(t.vat.length, 1);
    assert.equal(t.vat[0].baseCents, 3000);
  });

  it("calcule les sous-totaux de lot", () => {
    const t = computeTotals([
      { kind: "section", quantity: 0, unitPriceCents: 0, vatRate: 20 },
      art(2, 1000),
      art(1, 500),
      { kind: "texte", quantity: 0, unitPriceCents: 0, vatRate: 20 },
      { kind: "section", quantity: 0, unitPriceCents: 0, vatRate: 20 },
      art(1, 300),
    ]);
    assert.deepEqual(t.sectionSubtotals, { 0: 2500, 4: 300 });
    assert.deepEqual(t.lineHtCents, [0, 2000, 500, 0, 0, 300]);
    assert.equal(t.htCents, 2800);
  });

  it("renvoie zéro pour un document vide", () => {
    const t = computeTotals([]);
    assert.equal(t.ttcCents, 0);
    assert.deepEqual(t.vat, []);
  });

  it("reste exact sur de gros montants", () => {
    // 1 250,5 × 999 999,99
    const t = computeTotals([art("1250.5", 99999999, 20)]);
    assert.equal(t.htCents, 125049998750);
    assert.equal(t.vatCents, 25009999750);
  });
});
