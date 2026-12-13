/**
 * Types de documents, statuts et libellés. Module sans dépendance serveur : utilisable partout.
 * Les valeurs doivent rester alignées avec les contraintes de la migration 20261212000200.
 */

export type DocumentType = "devis" | "bon_commande" | "facture" | "avoir";

export type DocumentStatus =
  | "brouillon"
  | "envoye"
  | "accepte"
  | "refuse"
  | "expire"
  | "valide"
  | "annule"
  | "emis"
  | "remplace";

export type PaymentStatus = "non_payee" | "partielle" | "payee";

export type PaymentMethod = "virement" | "cheque" | "especes" | "effet" | "carte" | "autre";

export type Trade = "courant_fort" | "courant_faible" | "audiovisuel" | "solaire" | "domotique" | "autre";

export interface DocumentTypeConfig {
  type: DocumentType;
  prefix: string;
  /** « Devis », « Bon de commande »… */
  label: string;
  /** Titre de liste */
  plural: string;
  /** Segment d'URL de la liste */
  path: string;
  /** Accord des adjectifs : « émis » / « émise » */
  feminine: boolean;
  statuses: DocumentStatus[];
}

export const DOCUMENT_TYPES: Record<DocumentType, DocumentTypeConfig> = {
  devis: {
    type: "devis",
    prefix: "DEV",
    label: "Devis",
    plural: "Devis",
    path: "devis",
    feminine: false,
    statuses: ["brouillon", "envoye", "accepte", "refuse", "expire", "remplace"],
  },
  bon_commande: {
    type: "bon_commande",
    prefix: "BC",
    label: "Bon de commande",
    plural: "Bons de commande",
    path: "bons-de-commande",
    feminine: false,
    statuses: ["brouillon", "valide", "annule"],
  },
  facture: {
    type: "facture",
    prefix: "FAC",
    label: "Facture",
    plural: "Factures",
    path: "factures",
    feminine: true,
    statuses: ["brouillon", "emis"],
  },
  avoir: {
    type: "avoir",
    prefix: "AV",
    label: "Avoir",
    plural: "Avoirs",
    path: "avoirs",
    feminine: false,
    statuses: ["brouillon", "emis"],
  },
};

export const DOCUMENT_TYPE_LIST = Object.values(DOCUMENT_TYPES);

export function isDocumentType(value: unknown): value is DocumentType {
  return typeof value === "string" && value in DOCUMENT_TYPES;
}

/** Même format que private.format_document_number : DEV-2026-0001, puis DEV-2026-10000 au-delà de 9 999. */
export function formatDocumentNumber(type: DocumentType, year: number, sequence: number): string {
  const seq = sequence < 10000 ? String(sequence).padStart(4, "0") : String(sequence);
  return `${DOCUMENT_TYPES[type].prefix}-${year}-${seq}`;
}

export function statusLabel(type: DocumentType, status: DocumentStatus): string {
  const fem = DOCUMENT_TYPES[type].feminine;
  switch (status) {
    case "brouillon":
      return "Brouillon";
    case "envoye":
      return "Envoyé";
    case "accepte":
      return "Accepté";
    case "refuse":
      return "Refusé";
    case "expire":
      return "Expiré";
    case "valide":
      return "Validé";
    case "annule":
      return "Annulé";
    case "emis":
      return fem ? "Émise" : "Émis";
    case "remplace":
      return fem ? "Remplacée" : "Remplacé";
  }
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export function statusTone(status: DocumentStatus): Tone {
  switch (status) {
    case "brouillon":
      return "neutral";
    case "envoye":
    case "emis":
      return "info";
    case "accepte":
    case "valide":
      return "success";
    case "expire":
      return "warning";
    case "refuse":
    case "annule":
      return "danger";
    case "remplace":
      return "neutral";
  }
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  non_payee: "Non payée",
  partielle: "Partiellement payée",
  payee: "Payée",
};

export function paymentTone(status: PaymentStatus): Tone {
  return status === "payee" ? "success" : status === "partielle" ? "warning" : "danger";
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  virement: "Virement",
  cheque: "Chèque",
  especes: "Espèces",
  effet: "Effet de commerce",
  carte: "Carte bancaire",
  autre: "Autre",
};

export const TRADE_LABELS: Record<Trade, string> = {
  courant_fort: "Courant fort",
  courant_faible: "Courant faible",
  audiovisuel: "Audiovisuel",
  solaire: "Solaire",
  domotique: "Domotique",
  autre: "Autre",
};

export const PROJECT_STATUS_LABELS = {
  prospection: "Prospection",
  en_cours: "En cours",
  receptionne: "Réceptionné",
  termine: "Terminé",
  annule: "Annulé",
} as const;

export type ProjectStatus = keyof typeof PROJECT_STATUS_LABELS;

/** Taux de TVA proposés dans les listes (le taux reste libre ligne par ligne). */
export const VAT_RATES = ["20", "14", "10", "7", "0"] as const;

export const UNITS = ["u", "ens", "forfait", "m", "m²", "ml", "h", "j", "lot"] as const;

/** Transitions de statut proposées dans l'interface (la base les vérifie aussi). */
export function nextStatuses(type: DocumentType, status: DocumentStatus): DocumentStatus[] {
  if (type === "devis") {
    switch (status) {
      case "brouillon":
        return ["envoye", "accepte", "refuse"];
      case "envoye":
        return ["accepte", "refuse", "expire", "brouillon"];
      case "refuse":
        return ["brouillon"];
      case "expire":
        return ["envoye", "brouillon"];
      default:
        return [];
    }
  }
  if (type === "bon_commande") {
    if (status === "brouillon") return ["valide", "annule"];
    if (status === "valide") return ["annule"];
    return [];
  }
  return status === "brouillon" ? ["emis"] : [];
}

/** Libellé du bouton qui fait passer un document à ce statut */
export function transitionLabel(type: DocumentType, to: DocumentStatus): string {
  switch (to) {
    case "envoye":
      return "Marquer comme envoyé";
    case "accepte":
      return "Marquer comme accepté";
    case "refuse":
      return "Marquer comme refusé";
    case "expire":
      return "Marquer comme expiré";
    case "brouillon":
      return "Repasser en brouillon";
    case "valide":
      return "Valider le bon de commande";
    case "annule":
      return "Annuler";
    case "emis":
      return type === "facture" ? "Émettre la facture" : "Émettre l'avoir";
    default:
      return to;
  }
}

/** Transformations possibles depuis un document (la facture d'un devis accepté est la facture de solde du marché) */
export function conversions(type: DocumentType, status: DocumentStatus): DocumentType[] {
  if (type === "devis" && status === "accepte") return ["bon_commande", "facture"];
  if (type === "bon_commande" && status === "valide") return ["facture"];
  if (type === "facture" && status === "emis") return ["avoir"];
  return [];
}

// ---------------------------------------------------------------------
// V2 : natures de facture, révisions, pièces jointes
// Valeurs alignées avec la migration 20261214000500.
// ---------------------------------------------------------------------

export type InvoiceKind = "standard" | "acompte" | "situation" | "solde";

export const INVOICE_KIND_LABELS: Record<InvoiceKind, string> = {
  standard: "Facture",
  acompte: "Facture d'acompte",
  situation: "Facture de situation",
  solde: "Facture de solde",
};

/** Factures calculées par la base : leurs lignes ne se saisissent pas */
export function isComputedInvoice(kind: InvoiceKind | null | undefined): boolean {
  return kind === "acompte" || kind === "situation" || kind === "solde";
}

/** Indice de révision : 0 -> « », 1 -> « A », 2 -> « B »… (même règle que la base) */
export function revisionLetter(revision: number): string {
  return revision > 0 ? String.fromCharCode(64 + revision) : "";
}

/** Numéro d'une révision : DEV-2026-0012 + 1 -> DEV-2026-0012-A */
export function revisionNumber(baseNumber: string, revision: number): string {
  return revision > 0 ? `${baseNumber}-${revisionLetter(revision)}` : baseNumber;
}

export type AttachmentCategory =
  | "bc_signe"
  | "devis_signe"
  | "pv_reception_provisoire"
  | "pv_reception_definitive"
  | "photo"
  | "plan"
  | "courrier"
  | "autre";

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  bc_signe: "Bon de commande signé",
  devis_signe: "Devis signé",
  pv_reception_provisoire: "PV de réception provisoire",
  pv_reception_definitive: "PV de réception définitive",
  photo: "Photo",
  plan: "Plan",
  courrier: "Courrier",
  autre: "Autre document",
};

/** Catégories proposées selon le support de la pièce */
export function attachmentCategoriesFor(target: { documentType?: DocumentType | null; project?: boolean }): AttachmentCategory[] {
  if (target.documentType === "bon_commande") return ["bc_signe", "courrier", "autre"];
  if (target.documentType === "devis") return ["devis_signe", "bc_signe", "plan", "courrier", "autre"];
  if (target.documentType) return ["courrier", "photo", "autre"];
  return ["pv_reception_provisoire", "pv_reception_definitive", "photo", "plan", "courrier", "autre"];
}

/** Types de fichiers acceptés par le compartiment « documents » (migration 20261214000520) */
export const ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

export const ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024;
