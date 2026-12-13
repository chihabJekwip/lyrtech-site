import { isIsoDate } from "@/lib/admin/actions/shared.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";
import { buildPeriodExport } from "@/lib/admin/export/load.ts";

// Rendu de tous les PDF de la période : laisser le temps nécessaire
export const maxDuration = 300;

/** Export comptable d'une période : ZIP (PDF des factures et avoirs émis, ventes et paiements en CSV et XLSX) */
export async function GET(request: Request) {
  const check = await checkAdmin();
  if (!check.ok) return new Response("Accès refusé", { status: 401 });
  const url = new URL(request.url);
  const from = url.searchParams.get("du");
  const to = url.searchParams.get("au");
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return new Response("Période invalide", { status: 400 });
  if (Date.parse(to) - Date.parse(from) > 400 * 86400000) return new Response("Période limitée à un an", { status: 400 });
  const result = await buildPeriodExport(check.supabase, from, to);
  return new Response(new Uint8Array(result.zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="lyrtech-export_${from}_${to}.zip"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
