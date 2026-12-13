import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/admin/capture/AutoRefresh";
import { LocalQueue } from "@/components/admin/capture/LocalQueue";
import { Alert, Badge, Empty, PageHeader, buttonClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { CAPTURE_STATUS_LABELS, CAPTURE_STATUS_TONES, captureKindLabel } from "@/lib/admin/capture/constants.ts";
import { listCaptures } from "@/lib/admin/capture/data.ts";
import { aiNotConfiguredMessage, isAiConfigured } from "@/lib/admin/capture/server.ts";
import { formatDateTime } from "@/lib/admin/format.ts";

export const metadata: Metadata = { title: "Captures" };

export default async function CapturesPage() {
  const { supabase } = await requireAdmin();
  const captures = await listCaptures(supabase);
  const ai = isAiConfigured();
  return (
    <>
      <AutoRefresh active={captures.some((c) => c.status === "en_cours")} />
      <PageHeader
        title="Captures"
        subtitle="Photos de documents lues par l'IA, à relire avant de devenir des brouillons de devis."
        actions={
          <a href="/lyrtechadmin/capture" className={buttonClass.primary}>
            Capturer un document
          </a>
        }
      />
      <div className="grid gap-4">
        {!ai ? <Alert tone="warning">{aiNotConfiguredMessage()}</Alert> : null}
        <LocalQueue />
        {captures.length ? (
          <ul className="grid gap-2">
            {captures.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/lyrtechadmin/captures/${c.id}`}
                  className="flex items-center gap-3 rounded-[2px] border border-beton-3 bg-beton-2/60 p-3 transition-colors hover:border-encre-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- photo privée servie par une route protégée, sans optimisation */}
                  <img src={`/lyrtechadmin/captures/${c.id}/photo`} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-[2px] bg-beton-3 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{captureKindLabel(c.kind)}</p>
                    <p className="text-xs text-encre-2">
                      {formatDateTime(c.created_at)}
                      {c.line_count !== null ? ` · ${c.line_count} ligne${c.line_count > 1 ? "s" : ""} lue${c.line_count > 1 ? "s" : ""}` : ""}
                      {c.document?.number ? ` · ${c.document.number}` : ""}
                    </p>
                    {c.note ? <p className="truncate text-xs text-encre-2">{c.note}</p> : null}
                  </div>
                  <Badge tone={CAPTURE_STATUS_TONES[c.status]}>{CAPTURE_STATUS_LABELS[c.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune capture pour l&apos;instant.</Empty>
        )}
      </div>
    </>
  );
}
