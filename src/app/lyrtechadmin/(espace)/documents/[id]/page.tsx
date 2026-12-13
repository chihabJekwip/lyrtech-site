import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/ActionButton";
import { CaptureSource } from "@/components/admin/capture/CaptureSource";
import { InternalNoteForm, PaymentForm } from "@/components/admin/forms";
import { Alert, Badge, Card, Money, PageHeader, Table, buttonClass } from "@/components/admin/ui";
import { convertDocument, deleteDocument, deletePayment, setDocumentStatus } from "@/lib/admin/actions/documents.ts";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getDocumentFull, todayInMorocco } from "@/lib/admin/data.ts";
import {
  conversions,
  DOCUMENT_TYPES,
  nextStatuses,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  paymentTone,
  statusLabel,
  statusTone,
  transitionLabel,
} from "@/lib/admin/documents.ts";
import { formatDate, formatDateTime } from "@/lib/admin/format.ts";
import { formatDecimal, formatRate } from "@/lib/admin/money.ts";
import { amountInWords } from "@/lib/admin/amount-in-words.ts";
import { computeTotals } from "@/lib/admin/totals.ts";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: PageProps<"/lyrtechadmin/documents/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const full = await getDocumentFull(supabase, id);
  if (!full) notFound();
  const { doc, lines, client, project, source, derived, payments, balance } = full;
  const config = DOCUMENT_TYPES[doc.type];
  const totals = computeTotals(lines.map((l) => ({ kind: l.kind, quantity: l.quantity, unitPriceCents: l.unit_price_cents, discountPct: l.discount_pct, vatRate: l.vat_rate })));
  const today = todayInMorocco();
  const draft = doc.status === "brouillon";
  const transitions = nextStatuses(doc.type, doc.status);
  const convertTo = conversions(doc.type, doc.status);
  const deletable = draft && derived.length === 0;
  const clientInfo = doc.client_snapshot ?? client;
  const emitWarning =
    (doc.type === "facture" || doc.type === "avoir") && draft
      ? "L'émission attribue le numéro définitif et fige la pièce : elle ne pourra plus être modifiée ni supprimée. Continuer ?"
      : undefined;

  return (
    <>
      <PageHeader
        back={{ href: `/lyrtechadmin/${config.path}`, label: config.plural }}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {config.label} {doc.number ?? <span className="text-encre-2">brouillon</span>}
            <Badge tone={statusTone(doc.status)}>{statusLabel(doc.type, doc.status)}</Badge>
            {balance ? <Badge tone={paymentTone(balance.payment_status)}>{PAYMENT_STATUS_LABELS[balance.payment_status]}</Badge> : null}
          </span>
        }
        subtitle={[client?.name, doc.title].filter(Boolean).join(" · ")}
        actions={
          <>
            <a href={`/lyrtechadmin/documents/${doc.id}/pdf`} target="_blank" rel="noopener" className={buttonClass.secondary}>
              PDF
            </a>
            {draft ? (
              <Link href={`/lyrtechadmin/documents/${doc.id}/modifier`} className={buttonClass.secondary}>
                Modifier
              </Link>
            ) : null}
            {transitions.map((to) => (
              <ActionButton
                key={to}
                action={setDocumentStatus.bind(null, doc.id, to)}
                variant={to === "emis" || to === "accepte" || to === "valide" ? "primary" : to === "annule" || to === "refuse" ? "danger" : "secondary"}
                confirm={to === "emis" ? emitWarning : to === "annule" ? "Annuler ce bon de commande ?" : undefined}
              >
                {transitionLabel(doc.type, to)}
              </ActionButton>
            ))}
            {convertTo.map((t) => (
              <ActionButton key={t} action={convertDocument.bind(null, doc.id, t)} variant="primary">
                {t === "avoir" ? "Établir un avoir" : `Créer ${t === "facture" ? "la facture" : "le bon de commande"}`}
              </ActionButton>
            ))}
            {deletable ? (
              <ActionButton action={deleteDocument.bind(null, doc.id, doc.type)} variant="danger" confirm="Supprimer définitivement ce brouillon ?">
                Supprimer
              </ActionButton>
            ) : null}
          </>
        }
      />

      {doc.type === "devis" && doc.status === "envoye" && doc.valid_until && doc.valid_until < today ? (
        <div className="mb-4">
          <Alert tone="warning">La date de validité est dépassée : relancez le client ou marquez le devis comme expiré.</Alert>
        </div>
      ) : null}
      {(doc.type === "facture" || doc.type === "avoir") && draft ? (
        <div className="mb-4">
          <Alert tone="info">
            Brouillon sans numéro. Le numéro {config.prefix}-{doc.issue_date.slice(0, 4)}-xxxx est attribué à l&apos;émission, dans l&apos;ordre
            chronologique.
          </Alert>
        </div>
      ) : null}

      <CaptureSource db={supabase} documentId={doc.id} />
      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="grid min-w-0 gap-5">
          <Table>
            <thead>
              <tr>
                <th>Désignation</th>
                <th className="text-right">Qté</th>
                <th>Unité</th>
                <th className="text-right">PU HT</th>
                <th className="text-right">Remise</th>
                <th className="text-right">TVA</th>
                <th className="text-right">Total HT</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) =>
                l.kind === "section" ? (
                  <tr key={l.id} className="bg-beton-2/80">
                    <td colSpan={6} className="font-semibold">
                      {l.designation}
                    </td>
                    <td className="text-right font-semibold">
                      <Money cents={totals.sectionSubtotals[i] ?? 0} />
                    </td>
                  </tr>
                ) : l.kind === "texte" ? (
                  <tr key={l.id}>
                    <td colSpan={7} className="whitespace-pre-line text-encre-2">
                      {[l.designation, l.description].filter(Boolean).join("\n")}
                    </td>
                  </tr>
                ) : (
                  <tr key={l.id}>
                    <td>
                      {l.designation}
                      {l.description ? <p className="whitespace-pre-line text-xs text-encre-2">{l.description}</p> : null}
                    </td>
                    <td className="text-right tabular-nums">{formatDecimal(l.quantity)}</td>
                    <td>{l.unit}</td>
                    <td className="text-right">
                      <Money cents={l.unit_price_cents} />
                    </td>
                    <td className="text-right tabular-nums">{Number(l.discount_pct) ? formatRate(l.discount_pct) : ""}</td>
                    <td className="text-right tabular-nums">{formatRate(l.vat_rate)}</td>
                    <td className="text-right">
                      <Money cents={totals.lineHtCents[i]} />
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </Table>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="text-encre-2">
              <p>Arrêté à la somme de :</p>
              <p className="font-medium text-encre">{amountInWords(doc.total_ttc_cents)} TTC</p>
            </div>
            <dl className="grid gap-1.5 rounded-[2px] border border-beton-3 bg-beton-2/60 p-4 tabular-nums">
              <div className="flex justify-between">
                <dt>Total HT</dt>
                <dd>
                  <Money cents={doc.total_ht_cents} />
                </dd>
              </div>
              {totals.vat.map((b) => (
                <div key={b.rate} className="flex justify-between text-encre-2">
                  <dt>
                    TVA {formatRate(b.rate)} sur <Money cents={b.baseCents} />
                  </dt>
                  <dd>
                    <Money cents={b.vatCents} />
                  </dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-beton-3 pt-2 text-base font-semibold">
                <dt>Total TTC</dt>
                <dd>
                  <Money cents={doc.total_ttc_cents} /> MAD
                </dd>
              </div>
            </dl>
          </div>

          {[
            ["Introduction", doc.intro],
            ["Conditions", doc.conditions],
            ["Conditions de paiement", doc.payment_terms],
            ["Remarques", doc.notes],
          ]
            .filter(([, v]) => v)
            .map(([title, v]) => (
              <div key={title}>
                <h2 className="text-xs font-medium text-encre-2">{title}</h2>
                <p className="mt-1 whitespace-pre-line">{v}</p>
              </div>
            ))}

          {doc.type === "facture" && doc.status === "emis" && balance ? (
            <Card title="Paiements">
              <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Total TTC" cents={balance.total_ttc_cents} />
                <Stat label="Avoirs" cents={balance.credited_cents} />
                <Stat label="Encaissé" cents={balance.paid_cents} />
                <Stat label="Reste dû" cents={balance.balance_cents} strong />
              </dl>
              {payments.length ? (
                <div className="mb-4">
                  <Table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Mode</th>
                        <th>Référence</th>
                        <th className="text-right">Montant</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="tabular-nums">{formatDate(p.paid_on)}</td>
                          <td>{PAYMENT_METHOD_LABELS[p.method]}</td>
                          <td className="text-encre-2">{[p.reference, p.note].filter(Boolean).join(" · ")}</td>
                          <td className="text-right">
                            <Money cents={p.amount_cents} />
                          </td>
                          <td className="text-right">
                            <ActionButton action={deletePayment.bind(null, p.id)} variant="ghost" confirm="Supprimer ce paiement ?">
                              Supprimer
                            </ActionButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              ) : null}
              {balance.balance_cents > 0 ? <PaymentForm documentId={doc.id} balanceCents={balance.balance_cents} today={today} /> : <Alert tone="success">Facture soldée.</Alert>}
            </Card>
          ) : null}
        </div>

        <div className="grid h-fit gap-5">
          <Card title="Client">
            {clientInfo ? (
              <div className="grid gap-0.5">
                <Link href={`/lyrtechadmin/clients/${doc.client_id}`} className="font-medium hover:text-lime">
                  {clientInfo.name}
                </Link>
                {clientInfo.contact_name ? <span className="text-encre-2">{clientInfo.contact_name}</span> : null}
                {clientInfo.address || clientInfo.city ? <span className="text-encre-2">{[clientInfo.address, clientInfo.city].filter(Boolean).join(", ")}</span> : null}
                {clientInfo.ice ? <span className="text-encre-2">ICE {clientInfo.ice}</span> : null}
                {clientInfo.kind === "societe" && !clientInfo.ice ? <span className="text-ambre">ICE du client non renseigné</span> : null}
                {doc.client_snapshot ? <span className="mt-1 text-xs text-encre-2">Coordonnées figées sur la pièce.</span> : null}
              </div>
            ) : null}
          </Card>
          <Card title="Informations">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-encre-2">Date</dt>
              <dd className="tabular-nums">{formatDate(doc.issue_date)}</dd>
              {doc.valid_until ? (
                <>
                  <dt className="text-encre-2">Validité</dt>
                  <dd className="tabular-nums">{formatDate(doc.valid_until)}</dd>
                </>
              ) : null}
              {doc.due_date ? (
                <>
                  <dt className="text-encre-2">Échéance</dt>
                  <dd className="tabular-nums">{formatDate(doc.due_date)}</dd>
                </>
              ) : null}
              {doc.service_date ? (
                <>
                  <dt className="text-encre-2">Réalisation</dt>
                  <dd className="tabular-nums">{formatDate(doc.service_date)}</dd>
                </>
              ) : null}
              {doc.payment_method ? (
                <>
                  <dt className="text-encre-2">Paiement</dt>
                  <dd>{PAYMENT_METHOD_LABELS[doc.payment_method]}</dd>
                </>
              ) : null}
              {doc.client_reference ? (
                <>
                  <dt className="text-encre-2">Réf. client</dt>
                  <dd>{doc.client_reference}</dd>
                </>
              ) : null}
              {project ? (
                <>
                  <dt className="text-encre-2">Chantier</dt>
                  <dd>
                    <Link href={`/lyrtechadmin/chantiers/${project.id}`} className="hover:text-lime">
                      {project.name}
                    </Link>
                  </dd>
                </>
              ) : null}
              {doc.issued_at ? (
                <>
                  <dt className="text-encre-2">Émis le</dt>
                  <dd>{formatDateTime(doc.issued_at)}</dd>
                </>
              ) : null}
              {doc.sent_at ? (
                <>
                  <dt className="text-encre-2">Envoyé le</dt>
                  <dd>{formatDateTime(doc.sent_at)}</dd>
                </>
              ) : null}
            </dl>
          </Card>
          {source || derived.length ? (
            <Card title="Documents liés">
              <ul className="grid gap-1">
                {source ? (
                  <li>
                    <span className="text-encre-2">Origine : </span>
                    <Link href={`/lyrtechadmin/documents/${source.id}`} className="hover:text-lime">
                      {DOCUMENT_TYPES[source.type].label} {source.number ?? "brouillon"}
                    </Link>
                  </li>
                ) : null}
                {derived.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2">
                    <Link href={`/lyrtechadmin/documents/${d.id}`} className="hover:text-lime">
                      {DOCUMENT_TYPES[d.type].label} {d.number ?? "brouillon"}
                    </Link>
                    <Badge tone={statusTone(d.status)}>{statusLabel(d.type, d.status)}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          {!draft ? (
            <Card title="Note interne">
              <InternalNoteForm documentId={doc.id} note={doc.internal_note} />
            </Card>
          ) : doc.internal_note ? (
            <Card title="Note interne">
              <p className="whitespace-pre-line">{doc.internal_note}</p>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Stat({ label, cents, strong = false }: { label: string; cents: number; strong?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-encre-2">{label}</dt>
      <dd className={strong ? "text-base font-semibold" : ""}>
        <Money cents={cents} />
      </dd>
    </div>
  );
}
