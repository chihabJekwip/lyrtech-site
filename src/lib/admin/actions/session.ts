"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../supabase/server.ts";

function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/lyrtechadmin") && !v.startsWith("//") ? v : "/lyrtechadmin";
}

/** Lance la connexion Google (Supabase Auth, flux PKCE) puis revient sur /lyrtechadmin/auth/callback */
export async function signInWithGoogle(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/lyrtechadmin/connexion?erreur=non_configure");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const callback = new URL(`${proto}://${host}/lyrtechadmin/auth/callback`);
  callback.searchParams.set("suite", safeNext(formData.get("suite")));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/lyrtechadmin/connexion?erreur=oauth");
  redirect(data.url);
}
