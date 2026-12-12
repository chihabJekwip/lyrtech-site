import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env.ts";

/**
 * Client « service_role » : contourne la Row Level Security. Serveur uniquement.
 * La V1 n'en a pas besoin (tout passe par la session de l'utilisateur) ; il est prévu pour de futurs
 * scripts d'administration (imports, migrations de données). Ne jamais l'utiliser pour servir une page.
 */
export function createSupabaseServiceClient() {
  const env = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return null;
  return createClient(env.url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
