"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth.ts";
import { isAllowedAdminEmail } from "../auth-domains.ts";
import { parseCents } from "../money.ts";
import { dbMessage, field, type FormState } from "./shared.ts";

export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, session } = await requireAdmin();
  if (session.role !== "admin") return { error: "Réservé aux administrateurs." };
  const capitalInput = field(fd, "share_capital", 30);
  const capital = capitalInput ? parseCents(capitalInput) : null;
  const validity = Number(field(fd, "quote_validity_days") ?? 30);
  const due = Number(field(fd, "invoice_due_days") ?? 30);
  const ice = field(fd, "ice", 30)?.replace(/\s/g, "") ?? null;
  const fields: Record<string, string> = {};
  const legalName = field(fd, "legal_name", 200);
  if (!legalName) fields.legal_name = "Raison sociale requise.";
  if (capitalInput && capital === null) fields.share_capital = "Montant invalide.";
  if (ice && !/^\d{15}$/.test(ice)) fields.ice = "L'ICE comporte 15 chiffres.";
  if (!Number.isInteger(validity) || validity < 1 || validity > 365) fields.quote_validity_days = "Entre 1 et 365 jours.";
  if (!Number.isInteger(due) || due < 0 || due > 120) fields.invoice_due_days = "Entre 0 et 120 jours.";
  if (Object.keys(fields).length) return { error: "Vérifiez les champs signalés.", fields };

  const { error } = await supabase
    .from("company_settings")
    .update({
      legal_name: legalName,
      legal_form: field(fd, "legal_form", 200),
      share_capital_cents: capital,
      address_line1: field(fd, "address_line1", 300),
      address_line2: field(fd, "address_line2", 300),
      city: field(fd, "city", 120),
      postal_code: field(fd, "postal_code", 20),
      country: field(fd, "country", 80),
      ice,
      rc_number: field(fd, "rc_number", 60),
      rc_court: field(fd, "rc_court", 200),
      if_number: field(fd, "if_number", 60),
      patente: field(fd, "patente", 60),
      cnss: field(fd, "cnss", 60),
      bank_name: field(fd, "bank_name", 200),
      rib: field(fd, "rib", 60),
      email: field(fd, "email", 200),
      phone: field(fd, "phone", 60),
      website: field(fd, "website", 200),
      quote_validity_days: validity,
      invoice_due_days: due,
      default_quote_conditions: field(fd, "default_quote_conditions", 8000),
      default_payment_terms: field(fd, "default_payment_terms", 4000),
      document_footer: field(fd, "document_footer", 2000),
    })
    .eq("id", true);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: "Paramètres enregistrés." };
}

export async function addAdminUser(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, session } = await requireAdmin();
  if (session.role !== "admin") return { error: "Réservé aux administrateurs." };
  const email = field(fd, "email", 200)?.toLowerCase() ?? "";
  if (!isAllowedAdminEmail(email)) return { error: "Adresse @lyrtech.ma ou @ekwip.ma requise.", fields: { email: "Domaine non autorisé." } };
  const { error } = await supabase.from("admin_users").upsert({ email, full_name: field(fd, "full_name", 200), role: "admin", active: true });
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: `${email} peut maintenant se connecter.` };
}

export async function setAdminActive(email: string, active: boolean): Promise<FormState> {
  const { supabase, session } = await requireAdmin();
  if (session.role !== "admin") return { error: "Réservé aux administrateurs." };
  if (email === session.email && !active) return { error: "Vous ne pouvez pas désactiver votre propre accès." };
  const { error } = await supabase.from("admin_users").update({ active }).eq("email", email);
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true };
}
