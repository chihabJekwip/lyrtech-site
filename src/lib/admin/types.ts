import type { DocumentStatus, DocumentType, PaymentMethod, PaymentStatus, ProjectStatus, Trade } from "./documents.ts";
import type { LineKind } from "./totals.ts";

/** Lignes des tables Supabase (voir supabase/migrations). Montants en centimes, numeric renvoyés en chaînes ou nombres. */

export interface AdminUserRow {
  email: string;
  full_name: string | null;
  role: "admin";
  active: boolean;
  created_at: string;
}

export interface CompanySettingsRow {
  legal_name: string;
  legal_form: string | null;
  share_capital_cents: number | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  ice: string | null;
  rc_number: string | null;
  rc_court: string | null;
  if_number: string | null;
  patente: string | null;
  cnss: string | null;
  bank_name: string | null;
  rib: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  quote_validity_days: number;
  invoice_due_days: number;
  default_quote_conditions: string | null;
  default_payment_terms: string | null;
  document_footer: string | null;
}

export type ClientKind = "particulier" | "societe";

export interface ClientRow {
  id: string;
  kind: ClientKind;
  name: string;
  contact_name: string | null;
  ice: string | null;
  rc: string | null;
  if_number: string | null;
  address: string | null;
  city: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  archived: boolean;
  created_at: string;
}

/** Coordonnées du client figées sur une pièce émise */
export type ClientSnapshot = Pick<ClientRow, "kind" | "name" | "contact_name" | "ice" | "rc" | "if_number" | "address" | "city" | "email" | "phone">;

export interface CatalogItemRow {
  id: string;
  designation: string;
  description: string | null;
  unit: string;
  unit_price_cents: number;
  vat_rate: number | string;
  trade: Trade | null;
  active: boolean;
}

export interface ProjectRow {
  id: string;
  client_id: string;
  name: string;
  site_address: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface DocumentRow {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
  number: string | null;
  fiscal_year: number | null;
  sequence: number | null;
  client_id: string;
  project_id: string | null;
  source_id: string | null;
  title: string | null;
  issue_date: string;
  valid_until: string | null;
  due_date: string | null;
  service_date: string | null;
  payment_method: PaymentMethod | null;
  client_reference: string | null;
  intro: string | null;
  conditions: string | null;
  payment_terms: string | null;
  notes: string | null;
  internal_note: string | null;
  total_ht_cents: number;
  total_vat_cents: number;
  total_ttc_cents: number;
  client_snapshot: ClientSnapshot | null;
  company_snapshot: CompanySettingsRow | null;
  issued_at: string | null;
  sent_at: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentLineRow {
  id: string;
  document_id: string;
  position: number;
  kind: LineKind;
  designation: string;
  description: string | null;
  quantity: string | number;
  unit: string | null;
  unit_price_cents: number;
  discount_pct: string | number;
  vat_rate: string | number;
  catalog_item_id: string | null;
}

export interface PaymentRow {
  id: string;
  document_id: string;
  paid_on: string;
  amount_cents: number;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  created_at: string;
}

export interface InvoiceBalanceRow {
  document_id: string;
  total_ttc_cents: number;
  paid_cents: number;
  credited_cents: number;
  balance_cents: number;
  payment_status: PaymentStatus;
  last_paid_on: string | null;
}
