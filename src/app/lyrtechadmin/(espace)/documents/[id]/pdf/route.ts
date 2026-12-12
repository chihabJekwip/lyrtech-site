import { isUuid } from "@/lib/admin/actions/shared.ts";
import { checkAdmin } from "@/lib/admin/auth.ts";
import { getDocumentFull, getSettings } from "@/lib/admin/data.ts";
import { buildPdfData } from "@/pdf/data";
import { renderDocumentPdf } from "@/pdf/render";

/** PDF d'un devis, bon de commande, facture ou avoir (affiché dans le navigateur) */
export async function GET(_request: Request, { params }: RouteContext<"/lyrtechadmin/documents/[id]/pdf">) {
  const check = await checkAdmin();
  if (!check.ok) return new Response("Accès refusé", { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Introuvable", { status: 404 });
  const [full, settings] = await Promise.all([getDocumentFull(check.supabase, id), getSettings(check.supabase)]);
  if (!full || !settings) return new Response("Introuvable", { status: 404 });

  const pdf = await renderDocumentPdf(buildPdfData(full, settings));
  const name = full.doc.number ?? `${full.doc.type.toUpperCase()}-brouillon`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${name}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
