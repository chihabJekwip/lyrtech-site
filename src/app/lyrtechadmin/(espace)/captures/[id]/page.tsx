import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/ActionButton";
import { AutoRefresh } from "@/components/admin/capture/AutoRefresh";
import { CaptureReview, type ReviewLine } from "@/components/admin/capture/CaptureReview";
import { Alert, Badge, PageHeader, buttonClass } from "@/components/admin/ui";
import { deleteCapture, retryCaptureExtraction } from "@/lib/admin/actions/captures.ts";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { CAPTURE_STATUS_LABELS, CAPTURE_STATUS_TONES, captureKindLabel } from "@/lib/admin/capture/constants.ts";
import { getCapture } from "@/lib/admin/capture/data.ts";
import { readStoredExtraction } from "@/lib/admin/capture/extraction.ts";
import { matchCatalog, matchClient } from "@/lib/admin/capture/matching.ts";
import { estimateCostUsd, formatUsd } from "@/lib/admin/capture/pricing.ts";
import { isAiConfigured } from "@/lib/admin/capture/server.ts";
import { listCatalog, listClients } from "@/lib/admin/data.ts";
import { formatDateTime } from "@/lib/admin/format.ts";
import { centsToInput } from "@/lib/admin/money.ts";

export const metadata: Metadata = { title: "Relecture d'une capture" };

/** « Relancer la lecture » attend la réponse de l'IA */
export const maxDuration = 150;

const decimalInput = (v: string | number) => String(v).replace(".", ",");

export default async function CapturePage({ params }: PageProps<"/lyrtechadmin/captures/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const capture = await getCapture(supabase, id);
  if (!capture) notFound();

  const extraction = readStoredExtraction(capture.extraction);
  const ai = isAiConfigured();
  // Coût enregistré au moment de la lecture ; à défaut (captures antérieures), recalculé avec la table de prix
  const storedCost = capture.cost_usd === null || capture.cost_usd === undefined ? null : Number(capture.cost_usd);
  const cost = storedCost !== null && Number.isFinite(storedCost) ? storedCost : estimateCostUsd(capture.model, capture.input_tokens, capture.output_tokens);
  const providerLabel = capture.provider === "anthropic" ? "Anthropic" : capture.provider === "openai" ? (capture.api_host ?? "API compatible OpenAI") : null;
  const usageText =
    capture.model && capture.input_tokens !== null && capture.output_tokens !== null
      ? `· lecture : ${[providerLabel, capture.model].filter(Boolean).join(", ")}, ${capture.input_tokens} + ${capture.output_tokens} jetons, ${cost === null ? "coût inconnu" : `≈ ${formatUsd(cost)}`}`
      : capture.model && capture.status === "echec"
        ? `· ${[providerLabel, capture.model].filter(Boolean).join(", ")}`
        : null;
  const canReview = capture.status === "extraite" || capture.status === "echec" || capture.status === "recue";

  let review: React.ReactNode = null;
  if (canReview) {
    const [clients, catalogRows] = await Promise.all([listClients(supabase), listCatalog(supabase, { activeOnly: true })]);
    const catalog = catalogRows.map((c) => ({ id: c.id, designation: c.designation, unit: c.unit, unit_price_cents: Number(c.unit_price_cents), vat_rate: String(c.vat_rate) }));
    const supplier = capture.kind === "devis_fournisseur";

    // Rapprochement fait ici, sur le serveur : ni les clients ni le catalogue ne sont envoyés à l'IA
    const initialLines: ReviewLine[] = (extraction?.lines ?? []).map((l) => {
      const m = matchCatalog(l.designation, catalog);
      const item = m?.item;
      // Devis fournisseur : le prix lu est un prix d'achat, le prix du catalogue (prix de vente) est préféré
      const priceCents = item && (supplier || l.unitPriceCents === null) ? item.unit_price_cents : l.unitPriceCents;
      return {
        include: true,
        designation: item?.designation ?? l.designation,
        quantity: l.quantity ? decimalInput(l.quantity) : "",
        unit: l.unit ?? item?.unit ?? "u",
        price: priceCents === null ? "" : centsToInput(priceCents),
        vat: decimalInput(l.vatRate ?? item?.vat_rate ?? "20").replace(/,00$/, ""),
        catalogId: item?.id ?? "",
        read: { designation: l.designation, quantity: l.quantity, priceCents: l.unitPriceCents },
        score: m?.score ?? null,
      };
    });
    if (!initialLines.length) {
      initialLines.push({ include: true, designation: "", quantity: "1", unit: "u", price: "", vat: "20", catalogId: "", read: null, score: null });
    }
    const read = extraction?.client ?? { name: null, ice: null, phone: null, email: null, address: null, city: null };
    const match = matchClient(read, clients);
    const suggestion = match
      ? `Client reconnu (${match.by === "ice" ? "ICE identique" : `nom ressemblant à ${Math.round(match.score * 100)} %`}) : ${match.client.name}. Vérifiez.`
      : read.name
        ? `Client lu sur la photo : « ${read.name} », absent de vos clients.`
        : null;

    review = (
      <CaptureReview
        captureId={capture.id}
        initialLines={initialLines}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
        catalog={catalog}
        suggestedClientId={match?.client.id ?? null}
        suggestion={suggestion}
        newClient={{
          kind: "societe",
          name: read.name ?? "",
          ice: read.ice ?? "",
          phone: read.phone ?? "",
          email: read.email ?? "",
          address: read.address ?? "",
          city: read.city ?? "",
        }}
        initialTitle={extraction?.title ?? ""}
        initialReference={extraction?.reference ?? ""}
      />
    );
  }

  return (
    <>
      <AutoRefresh active={capture.status === "en_cours"} />
      <PageHeader
        title={captureKindLabel(capture.kind)}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={CAPTURE_STATUS_TONES[capture.status]}>{CAPTURE_STATUS_LABELS[capture.status]}</Badge>
            <span>Envoyée le {formatDateTime(capture.created_at)}</span>
            {usageText ? <span className="text-xs">{usageText}</span> : null}
          </span>
        }
        back={{ href: "/lyrtechadmin/captures", label: "Captures" }}
        actions={
          <>
            {ai && capture.status !== "convertie" && capture.status !== "en_cours" ? (
              <ActionButton action={retryCaptureExtraction.bind(null, capture.id)} confirm={capture.status === "extraite" ? "Relire la photo ? La lecture actuelle sera remplacée." : undefined}>
                Relancer la lecture
              </ActionButton>
            ) : null}
            <ActionButton action={deleteCapture.bind(null, capture.id)} variant="danger" confirm="Supprimer la capture et sa photo ? Un brouillon de devis déjà créé est conservé.">
              Supprimer
            </ActionButton>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <figure className="grid h-fit gap-2 lg:sticky lg:top-4">
          <a href={`/lyrtechadmin/captures/${capture.id}/photo`} target="_blank" rel="noopener" className="block overflow-hidden rounded-[2px] border border-beton-3 bg-beton-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- photo privée servie par une route protégée */}
            <img src={`/lyrtechadmin/captures/${capture.id}/photo`} alt="Photo du document" className="max-h-[50vh] w-full object-contain lg:max-h-[80vh]" />
          </a>
          <figcaption className="text-xs text-encre-2">
            Touchez la photo pour l&apos;agrandir.{capture.note ? ` Note : ${capture.note}` : ""}
          </figcaption>
        </figure>

        <div className="grid h-fit gap-4">
          {capture.status === "en_cours" ? <Alert tone="info">Lecture par l&apos;IA en cours… La page se met à jour toute seule.</Alert> : null}
          {capture.error ? <Alert tone={capture.status === "recue" ? "warning" : "danger"}>{capture.error}</Alert> : null}
          {capture.status === "convertie" ? (
            <Alert tone="success">
              Brouillon de devis créé.{" "}
              {capture.document_id ? (
                <Link href={`/lyrtechadmin/documents/${capture.document_id}`} className="font-semibold underline">
                  Ouvrir le devis
                </Link>
              ) : (
                "Le devis a depuis été supprimé."
              )}
            </Alert>
          ) : null}
          {extraction?.warnings.length ? (
            <Alert tone="warning">
              <p className="font-semibold">Points à vérifier</p>
              <ul className="mt-1 list-disc pl-5">
                {extraction.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </Alert>
          ) : null}
          {extraction?.notes ? <p className="text-encre-2">Remarques lues : {extraction.notes}</p> : null}
          {canReview && !extraction ? (
            <p className="text-encre-2">Aucune ligne lue : vous pouvez saisir les lignes vous-même ci-dessous, en vous aidant de la photo.</p>
          ) : null}
          {review}
          {capture.status === "convertie" && capture.document_id ? (
            <Link href={`/lyrtechadmin/documents/${capture.document_id}/modifier`} className={buttonClass.secondary}>
              Modifier le brouillon
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
