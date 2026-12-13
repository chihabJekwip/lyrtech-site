"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth.ts";
import { parseScaled, scaledToString } from "../decimal.ts";
import { PROJECT_STATUS_LABELS } from "../documents.ts";
import { dbMessage, field, isIsoDate, isUuid, type FormState } from "./shared.ts";

export async function saveProject(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = field(fd, "id");
  const status = field(fd, "status") ?? "en_cours";
  const start = field(fd, "start_date");
  const end = field(fd, "end_date");
  const values = {
    client_id: field(fd, "client_id"),
    name: field(fd, "name", 200),
    site_address: field(fd, "site_address", 500),
    status: status in PROJECT_STATUS_LABELS ? status : "en_cours",
    start_date: start && isIsoDate(start) ? start : null,
    end_date: end && isIsoDate(end) ? end : null,
    notes: field(fd, "notes", 4000),
    retention_pct: null as string | null,
    retention_cap_pct: null as string | null,
    retention_base: null as string | null,
  };
  const fields: Record<string, string> = {};
  const pct = (name: string) => {
    const raw = field(fd, name, 10);
    if (!raw) return null;
    const v = parseScaled(raw, 2);
    if (v === null || v <= 0n || v > 10000n) {
      fields[name] = "Entre 0,01 et 100 %.";
      return null;
    }
    return scaledToString(v, 2);
  };
  values.retention_pct = pct("retention_pct");
  values.retention_cap_pct = pct("retention_cap_pct");
  if (values.retention_cap_pct && !values.retention_pct) fields.retention_pct = "Fixez le taux avant le plafond.";
  values.retention_base = values.retention_pct ? (field(fd, "retention_base") === "ht" ? "ht" : "ttc") : null;
  if (!values.name) fields.name = "Nom du chantier requis.";
  if (!isUuid(values.client_id)) fields.client_id = "Choisissez un client.";
  if (Object.keys(fields).length) return { error: "Vérifiez les champs signalés.", fields };

  let savedId = id;
  if (id && isUuid(id)) {
    const { error } = await supabase.from("projects").update(values).eq("id", id);
    if (error) return { error: dbMessage(error) };
  } else {
    const { data, error } = await supabase.from("projects").insert(values).select("id").single();
    if (error) return { error: dbMessage(error) };
    savedId = data.id;
  }
  revalidatePath("/lyrtechadmin", "layout");
  redirect(`/lyrtechadmin/chantiers/${savedId}`);
}
