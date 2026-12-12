import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amountInWords, integerInWords } from "../src/lib/admin/amount-in-words.ts";

describe("nombres en lettres", () => {
  const cases: [number, string][] = [
    [0, "zéro"],
    [1, "un"],
    [16, "seize"],
    [17, "dix-sept"],
    [21, "vingt et un"],
    [22, "vingt-deux"],
    [70, "soixante-dix"],
    [71, "soixante et onze"],
    [77, "soixante-dix-sept"],
    [80, "quatre-vingts"],
    [81, "quatre-vingt-un"],
    [91, "quatre-vingt-onze"],
    [99, "quatre-vingt-dix-neuf"],
    [100, "cent"],
    [101, "cent un"],
    [200, "deux cents"],
    [201, "deux cent un"],
    [280, "deux cent quatre-vingts"],
    [1000, "mille"],
    [1001, "mille un"],
    [2000, "deux mille"],
    [80000, "quatre-vingt mille"],
    [200000, "deux cent mille"],
    [1000000, "un million"],
    [2000000, "deux millions"],
    [200000000, "deux cents millions"],
    [80000000, "quatre-vingts millions"],
    [1234567, "un million deux cent trente-quatre mille cinq cent soixante-sept"],
    [3000000000, "trois milliards"],
  ];
  for (const [n, words] of cases) {
    it(`${n}`, () => assert.equal(integerInWords(n), words));
  }
});

describe("montants en dirhams", () => {
  it("accorde dirham et centime", () => {
    assert.equal(amountInWords(0), "Zéro dirham");
    assert.equal(amountInWords(100), "Un dirham");
    assert.equal(amountInWords(101), "Un dirham et un centime");
    assert.equal(amountInWords(250), "Deux dirhams et cinquante centimes");
    assert.equal(amountInWords(5), "Zéro dirham et cinq centimes");
  });

  it("écrit un montant de facture courant", () => {
    assert.equal(amountInWords(1234556), "Douze mille trois cent quarante-cinq dirhams et cinquante-six centimes");
    assert.equal(amountInWords(12000000), "Cent vingt mille dirhams");
  });

  it("met « de » après un nombre rond de millions", () => {
    assert.equal(amountInWords(200000000), "Deux millions de dirhams");
    assert.equal(amountInWords(200000050), "Deux millions de dirhams et cinquante centimes");
    assert.equal(amountInWords(210000000), "Deux millions cent mille dirhams");
  });
});
