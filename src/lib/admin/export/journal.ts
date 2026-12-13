import { divRound } from "../decimal.ts";
import { INVOICE_KIND_LABELS, PAYMENT_METHOD_LABELS, type InvoiceKind, type PaymentMethod } from "../documents.ts";
import { formatRate } from "../money.ts";
import { computeTotals, type LineKind } from "../totals.ts";
import { date, money, text, type Cell, type Sheet } from "./spreadsheet.ts";

/**
 * Récapitulatifs de l'export comptable d'une période :
 * - ventes : chaque facture et avoir émis de la période (avoirs en négatif), HT et TVA par taux, TTC, retenue de
 *   garantie, payé et reste dû à la date de fin de période ;
 * - paiements : chaque encaissement de la période, avec la TVA correspondante ventilée au prorata de la facture
 *   (régime de droit commun au Maroc : TVA exigible à l'encaissement ; régime de Lyrtech à confirmer par le comptable).
 */

export interface JournalLine {
  kind: LineKind;
  quantity: string | number;
  unit_price_cents: number;
  discount_pct: string | number;
  vat_rate: string | number;
}

export interface JournalDocument {
  id: string;
  type: "facture" | "avoir";
  invoice_kind: InvoiceKind | null;
  situation_index: number | null;
  number: string;
  issue_date: string;
  client_name: string;
  client_ice: string | null;
  source_number: string | null;
  retention_cents: number;
  lines: JournalLine[];
}

/** Situation d'une facture à la date de fin de période */
export interface JournalBalance {
  paidCents: number;
  creditedCents: number;
  releasedCents: number;
}

export interface JournalPayment {
  paid_on: string;
  amount_cents: number;
  method: PaymentMethod;
  reference: string | null;
  invoice: JournalDocument;
}

function vatOf(doc: JournalDocument) {
  return computeTotals(
    doc.lines.map((l) => ({ kind: l.kind, quantity: l.quantity, unitPriceCents: l.unit_price_cents, discountPct: l.discount_pct, vatRate: l.vat_rate })),
  );
}

/** « 20 % » avec une espace ordinaire (en-têtes de tableur) */
function rateHeader(rate: string): string {
  return formatRate(rate).replace(/\u00a0/g, " ");
}

function rateOrder(rates: Iterable<string>): string[] {
  return [...new Set(rates)].sort((a, b) => Number(b) - Number(a));
}

export function documentLabel(doc: Pick<JournalDocument, "type" | "invoice_kind" | "situation_index">): string {
  if (doc.type === "avoir") return "Avoir";
  const label = INVOICE_KIND_LABELS[doc.invoice_kind ?? "standard"];
  return doc.invoice_kind === "situation" && doc.situation_index ? `${label} n° ${doc.situation_index}` : label;
}

export function salesSheet(docs: JournalDocument[], balances: Map<string, JournalBalance>, endDate: string): Sheet {
  const totals = new Map(docs.map((d) => [d.id, vatOf(d)]));
  const rates = rateOrder([...totals.values()].flatMap((t) => t.vat.map((v) => v.rate)));
  const end = endDate.split("-").reverse().join("/");
  const header = [
    "Numéro",
    "Type",
    "Date",
    "Client",
    "ICE client",
    "Pièce d'origine",
    ...rates.map((r) => `HT ${rateHeader(r)}`),
    ...rates.map((r) => `TVA ${rateHeader(r)}`),
    "Total HT",
    "Total TVA",
    "Total TTC",
    "Retenue de garantie",
    `Payé au ${end}`,
    `Reste dû au ${end}`,
    "Statut",
  ];
  const rows = docs.map<Cell[]>((d) => {
    const t = totals.get(d.id)!;
    // Avoirs en négatif (+ 0 évite un « -0 »)
    const signed = (v: number) => (d.type === "avoir" ? -v : v) + 0;
    const byRate = new Map(t.vat.map((v) => [v.rate, v]));
    const b = balances.get(d.id) ?? { paidCents: 0, creditedCents: 0, releasedCents: 0 };
    let paid: Cell = text("");
    let due: Cell = text("");
    let status = "";
    if (d.type === "facture") {
      const held = d.retention_cents - b.releasedCents;
      const rest = Math.max(t.ttcCents - b.creditedCents - b.paidCents - held, 0);
      paid = money(b.paidCents);
      due = money(rest);
      status =
        rest === 0
          ? held > 0
            ? "Payée (retenue de garantie en attente)"
            : "Payée"
          : b.paidCents > 0
            ? "Partiellement payée"
            : "Non payée";
      if (b.creditedCents > 0) status += " · avoir";
    } else {
      status = d.source_number ? `Avoir sur ${d.source_number}` : "Avoir";
    }
    return [
      text(d.number),
      text(documentLabel(d)),
      date(d.issue_date),
      text(d.client_name),
      text(d.client_ice),
      text(d.source_number),
      ...rates.map((r) => money(signed(byRate.get(r)?.baseCents ?? 0))),
      ...rates.map((r) => money(signed(byRate.get(r)?.vatCents ?? 0))),
      money(signed(t.htCents)),
      money(signed(t.vatCents)),
      money(signed(t.ttcCents)),
      money(d.type === "facture" ? d.retention_cents : 0),
      paid,
      due,
      text(status),
    ];
  });
  return { name: "Ventes", header, rows };
}

/** TVA comprise dans un encaissement, par taux, au prorata de la TVA de la facture */
export function paymentVat(amountCents: number, invoice: JournalDocument): { rate: string; vatCents: number }[] {
  const t = vatOf(invoice);
  if (t.ttcCents <= 0) return [];
  return t.vat.map((v) => ({ rate: v.rate, vatCents: Number(divRound(BigInt(amountCents) * BigInt(v.vatCents), BigInt(t.ttcCents))) }));
}

export function paymentsSheet(payments: JournalPayment[]): Sheet {
  const split = payments.map((p) => paymentVat(p.amount_cents, p.invoice));
  const rates = rateOrder(split.flatMap((s) => s.map((x) => x.rate)));
  const header = ["Date", "Facture", "Client", "ICE client", "Montant encaissé", "Mode", "Référence", ...rates.map((r) => `TVA ${rateHeader(r)}`), "Total TVA", "HT correspondant"];
  const rows = payments.map<Cell[]>((p, i) => {
    const byRate = new Map(split[i].map((x) => [x.rate, x.vatCents]));
    const vat = split[i].reduce((s, x) => s + x.vatCents, 0);
    return [
      date(p.paid_on),
      text(p.invoice.number),
      text(p.invoice.client_name),
      text(p.invoice.client_ice),
      money(p.amount_cents),
      text(PAYMENT_METHOD_LABELS[p.method] ?? p.method),
      text(p.reference),
      ...rates.map((r) => money(byRate.get(r) ?? 0)),
      money(vat),
      money(p.amount_cents - vat),
    ];
  });
  return { name: "Paiements", header, rows };
}
