"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { dbMessage, field, isUuid, type FormState } from "./shared.ts";

export async function saveClient(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = field(fd, "id");
  const kind = field(fd, "kind") === "particulier" ? "particulier" : "societe";
  const ice = field(fd, "ice", 30)?.replace(/\s/g, "") ?? null;
  const values = {
    kind,
    name: field(fd, "name", 200),
    contact_name: field(fd, "contact_name", 200),
    ice,
    rc: field(fd, "rc", 60),
    if_number: field(fd, "if_number", 60),
    address: field(fd, "address", 500),
    city: field(fd, "city", 120),
    email: field(fd, "email", 200),
    phone: field(fd, "phone", 60),
    notes: field(fd, "notes", 4000),
  };
  const fields: Record<string, string> = {};
  if (!values.name) fields.name = kind === "societe" ? "Raison sociale requise." : "Nom requis.";
  if (ice && !/^\d{15}$/.test(ice)) fields.ice = "L'ICE comporte 15 chiffres.";
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) fields.email = "Adresse e-mail invalide.";
  if (Object.keys(fields).length) return { error: "Vérifiez les champs signalés.", fields };

  let savedId = id;
  if (id && isUuid(id)) {
    const { error } = await supabase.from("clients").update(values).eq("id", id);
    if (error) return { error: dbMessage(error) };
  } else {
    const { data, error } = await supabase.from("clients").insert(values).select("id").single();
    if (error) return { error: dbMessage(error) };
    savedId = data.id;
  }
  revalidatePath("/lyrtechadmin", "layout");
  redirect(`/lyrtechadmin/clients/${savedId}`);
}

export async function setClientArchived(id: string, archived: boolean) {
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) return;
  await supabase.from("clients").update({ archived }).eq("id", id);
  revalidatePath("/lyrtechadmin", "layout");
}
