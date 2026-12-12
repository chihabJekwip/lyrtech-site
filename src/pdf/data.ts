import { amountInWords } from "@/lib/admin/amount-in-words.ts";
import { DOCUMENT_TYPES, PAYMENT_METHOD_LABELS, type DocumentType } from "@/lib/admin/documents.ts";
import { formatDate } from "@/lib/admin/format.ts";
import { formatCents, formatDecimal, formatRate } from "@/lib/admin/money.ts";
import { computeTotals } from "@/lib/admin/totals.ts";
import type { DocumentFull } from "@/lib/admin/data.ts";
import type { ClientSnapshot, CompanySettingsRow } from "@/lib/admin/types.ts";

/**
 * Données prêtes à imprimer, indépendantes du gabarit : tout est déjà calculé et formaté.
 * Pour changer de modèle de PDF, il suffit d'écrire un nouveau gabarit qui lit PdfData
 * (voir DocumentTemplate.tsx) ; ce fichier et le calcul ne changent pas.
 */

export interface PdfLabelValue {
  label: string;
  value: string;
}

export interface PdfLine {
  kind: "article" | "section" | "texte" | "sous-total";
  designation: string;
  description: string | null;
  quantity: string;
  unit: string;
  unitPrice: string;
  discount: string;
  vat: string;
  total: string;
}

export interface PdfData {
  type: DocumentType;
  /** « DEVIS », « FACTURE »… */
  heading: string;
  number: string | null;
  /** Brouillon ou pièce non émise : le gabarit affiche un bandeau */
  draftNotice: string | null;
  meta: PdfLabelValue[];
  subject: string | null;
  intro: string | null;
  company: {
    name: string;
    tagline: string | null;
    address: string[];
    contacts: string[];
    ids: PdfLabelValue[];
    legalLine: string;
    bank: PdfLabelValue[];
  };
  client: {
    name: string;
    contact: string | null;
    address: string[];
    contacts: string[];
    ids: PdfLabelValue[];
  };
  lines: PdfLine[];
  showDiscount: boolean;
  totals: { ht: string; vat: PdfLabelValue[]; ttc: string; ttcLabel: string };
  amountSentence: string;
  amountWords: string;
  blocks: { title: string; text: string }[];
  footerNote: string | null;
}

const AMOUNT_SENTENCE: Record<DocumentType, string> = {
  devis: "Arrêté le présent devis à la somme de",
  bon_commande: "Arrêté le présent bon de commande à la somme de",
  facture: "Arrêtée la présente facture à la somme de",
  avoir: "Arrêté le présent avoir à la somme de",
};

function clean(values: (string | null | undefined)[]): string[] {
  return values.map((v) => (v ?? "").trim()).filter(Boolean);
}

function ids(pairs: [string, string | null | undefined][]): PdfLabelValue[] {
  return pairs.filter(([, v]) => v && v.trim()).map(([label, value]) => ({ label, value: value!.trim() }));
}

export function buildPdfData(full: DocumentFull, liveSettings: CompanySettingsRow): PdfData {
  const { doc, lines, project, source } = full;
  // Pièce sortie du brouillon : coordonnées figées au moment de l'envoi ou de l'émission
  const company: CompanySettingsRow = doc.company_snapshot ?? liveSettings;
  const client: ClientSnapshot | null = doc.client_snapshot ?? full.client;
  const config = DOCUMENT_TYPES[doc.type];
  const totals = computeTotals(
    lines.map((l) => ({ kind: l.kind, quantity: l.quantity, unitPriceCents: l.unit_price_cents, discountPct: l.discount_pct, vatRate: l.vat_rate })),
  );

  const pdfLines: PdfLine[] = [];
  let openSection: { index: number; name: string } | null = null;
  const closeSection = () => {
    if (openSection) {
      pdfLines.push({
        kind: "sous-total",
        designation: `Sous-total ${openSection.name}`,
        description: null,
        quantity: "",
        unit: "",
        unitPrice: "",
        discount: "",
        vat: "",
        total: formatCents(totals.sectionSubtotals[openSection.index] ?? 0),
      });
      openSection = null;
    }
  };
  lines.forEach((l, i) => {
    if (l.kind === "section") {
      closeSection();
      openSection = { index: i, name: l.designation };
    }
    const isArticle = l.kind === "article";
    const discount = Number(l.discount_pct) > 0 ? formatRate(l.discount_pct) : "";
    pdfLines.push({
      kind: l.kind,
      designation: l.designation,
      description: l.description,
      quantity: isArticle ? formatDecimal(l.quantity) : "",
      unit: isArticle ? (l.unit ?? "") : "",
      unitPrice: isArticle ? formatCents(l.unit_price_cents) : "",
      discount: isArticle ? discount : "",
      vat: isArticle ? formatRate(l.vat_rate) : "",
      total: isArticle ? formatCents(totals.lineHtCents[i]) : "",
    });
  });
  closeSection();

  const capital = company.share_capital_cents ? `au capital de ${formatCents(company.share_capital_cents)} MAD` : null;
  const rc = company.rc_number ? `${company.rc_number}${company.rc_court ? ` (${company.rc_court})` : ""}` : null;
  const companyIds = ids([
    ["ICE", company.ice],
    ["RC", rc],
    ["IF", company.if_number],
    ["Patente", company.patente],
    ["CNSS", company.cnss],
  ]);
  const address = clean([company.address_line1, company.address_line2, clean([company.postal_code, company.city]).join(" "), company.country]);

  const meta: PdfLabelValue[] = [{ label: "Date", value: formatDate(doc.issue_date) }];
  if (doc.type === "devis" && doc.valid_until) meta.push({ label: "Valable jusqu'au", value: formatDate(doc.valid_until) });
  if (doc.type === "facture" && doc.service_date) meta.push({ label: "Date de réalisation", value: formatDate(doc.service_date) });
  if (doc.type === "facture" && doc.due_date) meta.push({ label: "Échéance", value: formatDate(doc.due_date) });
  if (doc.payment_method && (doc.type === "facture" || doc.type === "bon_commande"))
    meta.push({ label: "Mode de paiement", value: PAYMENT_METHOD_LABELS[doc.payment_method] });
  if (doc.client_reference) meta.push({ label: "Votre référence", value: doc.client_reference });
  if (source?.number) meta.push({ label: doc.type === "avoir" ? "Facture d'origine" : `Selon ${DOCUMENT_TYPES[source.type].label.toLowerCase()}`, value: source.number });
  if (project) meta.push({ label: "Chantier", value: clean([project.name, project.site_address]).join(", ") });

  let draftNotice: string | null = null;
  if (!doc.number) draftNotice = `Brouillon : ${config.feminine ? "cette" : "ce"} ${config.label.toLowerCase()} n'est pas encore ${config.feminine ? "émise" : "émis"} et n'a pas de valeur comptable.`;
  else if (doc.status === "brouillon") draftNotice = "Brouillon";

  const blocks: { title: string; text: string }[] = [];
  if (doc.conditions) blocks.push({ title: "Conditions", text: doc.conditions });
  if (doc.payment_terms) blocks.push({ title: "Conditions de paiement", text: doc.payment_terms });
  if (doc.notes) blocks.push({ title: "Remarques", text: doc.notes });

  return {
    type: doc.type,
    heading: config.label.toUpperCase(),
    number: doc.number,
    draftNotice,
    meta,
    subject: doc.title,
    intro: doc.intro,
    company: {
      name: company.legal_name,
      tagline: clean([company.legal_form, capital]).join(" ") || null,
      address,
      contacts: clean([company.phone, company.email, company.website]),
      ids: companyIds,
      legalLine: clean([
        clean([company.legal_name, company.legal_form, capital]).join(", "),
        address.join(", "),
        ...companyIds.map((x) => `${x.label} ${x.value}`),
      ]).join(" · "),
      bank: ids([
        ["Banque", company.bank_name],
        ["RIB", company.rib],
      ]),
    },
    client: {
      name: client?.name ?? "",
      contact: client?.kind === "societe" && client.contact_name ? `À l'attention de ${client.contact_name}` : null,
      address: clean([client?.address, client?.city]),
      contacts: clean([client?.phone, client?.email]),
      ids: ids([
        ["ICE", client?.ice],
        ["RC", client?.rc],
        ["IF", client?.if_number],
      ]),
    },
    lines: pdfLines,
    showDiscount: lines.some((l) => l.kind === "article" && Number(l.discount_pct) > 0),
    totals: {
      ht: formatCents(totals.htCents),
      vat: totals.vat.map((b) => ({ label: `TVA ${formatRate(b.rate)} sur ${formatCents(b.baseCents)}`, value: formatCents(b.vatCents) })),
      ttc: formatCents(totals.ttcCents),
      ttcLabel: "Total TTC (MAD)",
    },
    amountSentence: AMOUNT_SENTENCE[doc.type],
    amountWords: `${amountInWords(totals.ttcCents)} TTC.`,
    blocks,
    footerNote: company.document_footer,
  };
}
