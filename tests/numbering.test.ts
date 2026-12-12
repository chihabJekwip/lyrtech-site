import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDocumentNumber, nextStatuses, conversions } from "../src/lib/admin/documents.ts";
import { isAllowedAdminEmail } from "../src/lib/admin/auth-domains.ts";

describe("numérotation", () => {
  it("formate les numéros par type", () => {
    assert.equal(formatDocumentNumber("devis", 2026, 1), "DEV-2026-0001");
    assert.equal(formatDocumentNumber("bon_commande", 2026, 42), "BC-2026-0042");
    assert.equal(formatDocumentNumber("facture", 2026, 9999), "FAC-2026-9999");
    assert.equal(formatDocumentNumber("avoir", 2027, 3), "AV-2027-0003");
  });

  it("ne tronque pas au-delà de 9 999", () => {
    assert.equal(formatDocumentNumber("facture", 2026, 10000), "FAC-2026-10000");
  });
});

describe("cycle de vie", () => {
  it("une facture émise est définitive", () => {
    assert.deepEqual(nextStatuses("facture", "brouillon"), ["emis"]);
    assert.deepEqual(nextStatuses("facture", "emis"), []);
  });

  it("devis accepté -> BC ou facture ; BC validé -> facture ; facture émise -> avoir", () => {
    assert.deepEqual(conversions("devis", "accepte"), ["bon_commande", "facture"]);
    assert.deepEqual(conversions("devis", "envoye"), []);
    assert.deepEqual(conversions("bon_commande", "valide"), ["facture"]);
    assert.deepEqual(conversions("facture", "emis"), ["avoir"]);
    assert.deepEqual(conversions("facture", "brouillon"), []);
  });
});

describe("domaines autorisés", () => {
  it("accepte @lyrtech.ma et @ekwip.ma", () => {
    assert.ok(isAllowedAdminEmail("mohammed.loukili@lyrtech.ma"));
    assert.ok(isAllowedAdminEmail("Chihab@Ekwip.ma"));
  });

  it("refuse les autres domaines et les imitations", () => {
    assert.ok(!isAllowedAdminEmail("someone@gmail.com"));
    assert.ok(!isAllowedAdminEmail("x@lyrtech.ma.evil.com"));
    assert.ok(!isAllowedAdminEmail("x@notlyrtech.ma"));
    assert.ok(!isAllowedAdminEmail("x@sub.lyrtech.ma"));
    assert.ok(!isAllowedAdminEmail("a@b@lyrtech.ma"));
    assert.ok(!isAllowedAdminEmail(""));
    assert.ok(!isAllowedAdminEmail(null));
  });
});
