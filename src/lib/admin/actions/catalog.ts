"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { TRADE_LABELS, type Trade } from "../documents.ts";
import { parseCents } from "../money.ts";
import { parseScaled } from "../decimal.ts";
import { dbMessage, field, isUuid, type FormState } from "./shared.ts";

export async function saveCatalogItem(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = field(fd, "id");
  const price = parseCents(field(fd, "unit_price", 30));
  const vat = parseScaled(field(fd, "vat_rate", 10) ?? "20", 2);
  const trade = field(fd, "trade");
  const values = {
    designation: field(fd, "designation", 500),
    description: field(fd, "description", 4000),
    unit: field(fd, "unit", 20) ?? "u",
    unit_price_cents: price ?? 0,
    vat_rate: vat === null ? 20 : Number(vat) / 100,
    trade: trade && trade in TRADE_LABELS ? (trade as Trade) : null,
    active: fd.get("active") !== "off",
  };
  const fields: Record<string, string> = {};
  if (!values.designation) fields.designation = "Désignation requise.";
  if (price === null || price < 0) fields.unit_price = "Prix invalide.";
  if (vat === null || vat < 0n || vat > 10000n) fields.vat_rate = "Taux invalide.";
  if (Object.keys(fields).length) return { error: "Vérifiez les champs signalés.", fields };

  const query = id && isUuid(id) ? supabase.from("catalog_items").update(values).eq("id", id) : supabase.from("catalog_items").insert(values);
  const { error } = await query;
  if (error) return { error: dbMessage(error) };
  revalidatePath("/lyrtechadmin", "layout");
  redirect("/lyrtechadmin/catalogue");
}

export async function setCatalogItemActive(id: string, active: boolean) {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return;
  await supabase.from("catalog_items").update({ active }).eq("id", id);
  revalidatePath("/lyrtechadmin", "layout");
}
