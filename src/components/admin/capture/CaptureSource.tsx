import Link from "next/link";
import { captureKindLabel } from "@/lib/admin/capture/constants.ts";
import { getCaptureForDocument } from "@/lib/admin/capture/data.ts";
import { formatDateTime } from "@/lib/admin/format.ts";
import type { SupabaseServerClient } from "@/lib/admin/supabase/server.ts";

/** Sur la fiche d'un document : la photo dont il a été tiré (capture), pour la relecture. */
export async function CaptureSource({ db, documentId }: { db: SupabaseServerClient; documentId: string }) {
  const capture = await getCaptureForDocument(db, documentId);
  if (!capture) return null;
  return (
    <Link
      href={`/lyrtechadmin/captures/${capture.id}`}
      className="mb-4 flex items-center gap-3 rounded-[2px] border border-beton-3 bg-beton-2/60 p-2 pr-3 transition-colors hover:border-encre-2"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- photo privée servie par une route protégée */}
      <img src={`/lyrtechadmin/captures/${capture.id}/photo`} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-[2px] bg-beton-3 object-cover" />
      <span className="min-w-0">
        <span className="block font-medium">Photo source : {captureKindLabel(capture.kind).toLowerCase()}</span>
        <span className="block text-xs text-encre-2">Capturée le {formatDateTime(capture.created_at)} · brouillon préparé par l&apos;IA, à relire</span>
      </span>
    </Link>
  );
}
