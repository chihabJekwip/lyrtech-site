"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth.ts";
import { dbMessage, field, type FormState } from "./shared.ts";

/** Clôture d'un mois échu : plus aucune émission ni aucun paiement daté de ce mois (règle appliquée par la base) */
export async function closePeriod(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, session } = await requireAdmin();
  if (session.role !== "admin") return { error: "Réservé aux administrateurs." };
  const month = field(fd, "month", 7);
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return { error: "Mois invalide.", fields: { month: "Format AAAA-MM." } };
  if (field(fd, "confirm") !== "on") return { error: "Cochez la case de confirmation : une clôture est définitive.", fields: { confirm: "Confirmation requise." } };
  const { error } = await supabase.from("closed_periods").insert({ month: `${month}-01`, note: field(fd, "note", 500) });
  if (error) return { error: error.code === "23505" ? "Ce mois est déjà clôturé." : dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  return { ok: true, message: `Mois ${month.slice(5)}/${month.slice(0, 4)} clôturé.` };
}
