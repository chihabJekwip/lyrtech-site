import Link from "next/link";
import { createAmendment, createClosingInvoice, createDepositInvoice } from "@/lib/admin/actions/documents.ts";
import type { DocumentFull } from "@/lib/admin/data.ts";
import { statusLabel, statusTone } from "@/lib/admin/documents.ts";
import { formatRate, percentOf } from "@/lib/admin/money.ts";
import { scheduleLineLabel } from "@/lib/admin/schedule.ts";
import type { AuditLogRow } from "@/lib/admin/types.ts";
import { formatDateTime } from "@/lib/admin/format.ts";
import { ActionButton } from "./ActionButton";
import { documentKindLabel } from "./DocumentViews";
import { Badge, Card, Money, Table, buttonClass } from "./ui";

/**
 * Marché d'un devis accepté : montants (devis + avenants acceptés), facturé, reste à facturer, retenue,
 * échéancier avec ses factures d'acompte, situations, solde, avenants.
 */
export function ContractPanel({ full, isContractPage }: { full: DocumentFull; isContractPage: boolean }) {
  const { contract, contractStatus: st, contractDocs, contractSchedule } = full;
  if (!contract || !st) return null;
  const draftSituation = contractDocs.find((d) => d.invoice_kind === "situation" && d.status === "brouillon");
  const remaining = st.remaining_ht;
  const amendments = contractDocs.filter((d) => d.type === "devis" && d.status !== "remplace");

  return (
    <Card
      title={
        <span>
          Marché{" "}
          <Link href={`/lyrtechadmin/documents/${contract.id}`} className="hover:text-lime">
            {contract.number}
          </Link>
        </span>
      }
      actions={
        isContractPage ? (
          <div className="flex flex-wrap gap-2">
            {draftSituation ? (
              <Link href={`/lyrtechadmin/documents/${contract.id}/situation?facture=${draftSituation.id}`} className={buttonClass.secondary}>
                Reprendre la situation en brouillon
              </Link>
            ) : remaining > 0 ? (
              <Link href={`/lyrtechadmin/documents/${contract.id}/situation`} className={buttonClass.secondary}>
                Nouvelle situation
              </Link>
            ) : null}
            {remaining > 0 ? (
              <ActionButton action={createClosingInvoice.bind(null, contract.id)} variant="secondary">
                Facture de solde
              </ActionButton>
            ) : null}
            <ActionButton action={createAmendment.bind(null, contract.id)} variant="secondary">
              Créer un avenant
            </ActionButton>
          </div>
        ) : null
      }
    >
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Marché HT (avenants acceptés compris)" cents={st.contract_ht} />
        <Stat label="Facturé HT (avoirs déduits)" cents={st.invoiced_ht} />
        <Stat label="Reste à facturer HT" cents={remaining} strong />
        <Stat label="Reste à facturer TTC" cents={st.remaining_ttc} />
        {st.amendments_ht ? <Stat label="Dont avenants HT" cents={st.amendments_ht} /> : null}
        {st.deposits_ht ? <Stat label="Acomptes facturés HT" cents={st.deposits_ht} /> : null}
        {st.progress_pct !== null ? (
          <div>
            <dt className="text-xs text-encre-2">Avancement facturé</dt>
            <dd>{formatRate(st.progress_pct)}</dd>
          </div>
        ) : null}
        {st.retention_cents ? (
          <>
            <Stat label="Retenue de garantie" cents={st.retention_cents} />
            <Stat label="Retenue libérée" cents={st.retention_released_cents} />
          </>
        ) : null}
        <Stat label="Encaissé" cents={st.paid_cents} />
        <Stat label="Reste dû sur factures émises" cents={st.balance_cents} />
      </dl>
      {contract.retention_pct !== null ? (
        <p className="mt-3 text-xs text-encre-2">
          Retenue de garantie : {formatRate(contract.retention_pct)} (base {contract.retention_base === "ht" ? "HT" : "TTC"})
          {contract.retention_cap_pct !== null ? `, plafond ${formatRate(contract.retention_cap_pct)} du marché` : ""}.
        </p>
      ) : null}

      {contractSchedule.length ? (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-medium text-encre-2">Échéancier et factures d&apos;acompte</h3>
          <Table>
            <thead>
              <tr>
                <th>Devis</th>
                <th>Échéance</th>
                <th className="text-right">Montant TTC indicatif</th>
                <th>Facture</th>
              </tr>
            </thead>
            <tbody>
              {contractSchedule.map((l) => {
                const source = l.document_id === contract.id ? contract : contractDocs.find((d) => d.id === l.document_id);
                return (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap">{l.documentNumber}</td>
                    <td>
                      {scheduleLineLabel({
                        percent: String(l.percent),
                        trigger: l.trigger,
                        trigger_percent: l.trigger_percent === null ? null : String(l.trigger_percent),
                        trigger_days: l.trigger_days,
                        label: l.label,
                      })}
                    </td>
                    <td className="text-right">{source ? <Money cents={percentOf(source.total_ttc_cents, l.percent)} /> : null}</td>
                    <td>
                      {l.invoice ? (
                        <Link href={`/lyrtechadmin/documents/${l.invoice.id}`} className="hover:text-lime">
                          {l.invoice.number ?? "Brouillon"} <Badge tone={statusTone(l.invoice.status)}>{statusLabel("facture", l.invoice.status)}</Badge>
                        </Link>
                      ) : isContractPage && remaining > 0 ? (
                        <ActionButton action={createDepositInvoice.bind(null, l.id)} variant="ghost">
                          Facturer l&apos;acompte
                        </ActionButton>
                      ) : (
                        <span className="text-encre-2">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      ) : null}

      {contractDocs.length || amendments.length ? (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-medium text-encre-2">Documents du marché</h3>
          <Table>
            <thead>
              <tr>
                <th>Document</th>
                <th>Numéro</th>
                <th>Date</th>
                <th className="text-right">HT</th>
                <th className="text-right">TTC</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {contractDocs
                .filter((d) => d.status !== "remplace")
                .map((d) => (
                  <tr key={d.id}>
                    <td className="whitespace-nowrap">{documentKindLabel(d)}</td>
                    <td className="whitespace-nowrap">
                      <Link href={`/lyrtechadmin/documents/${d.id}`} className="hover:text-lime">
                        {d.number ?? "Brouillon"}
                      </Link>
                    </td>
                    <td className="tabular-nums">{d.issue_date.split("-").reverse().join("/")}</td>
                    <td className="text-right">
                      <Money cents={d.type === "avoir" ? -d.total_ht_cents : d.total_ht_cents} />
                    </td>
                    <td className="text-right">
                      <Money cents={d.type === "avoir" ? -d.total_ttc_cents : d.total_ttc_cents} />
                    </td>
                    <td>
                      <Badge tone={statusTone(d.status)}>{statusLabel(d.type, d.status)}</Badge>
                    </td>
                  </tr>
                ))}
            </tbody>
          </Table>
        </div>
      ) : null}
    </Card>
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

const TABLE_LABELS: Record<string, string> = {
  documents: "Document",
  document_lines: "Ligne",
  payments: "Paiement",
  payment_schedule_lines: "Échéance",
  situation_lines: "Avancement",
  attachments: "Pièce jointe",
  retention_releases: "Retenue libérée",
  closed_periods: "Clôture",
  projects: "Chantier",
};

const ACTION_LABELS = { insert: "ajout", update: "modification", delete: "suppression" } as const;

function summarize(row: AuditLogRow): string {
  if (!row.changes) return "";
  if (row.action === "update") {
    return Object.entries(row.changes as Record<string, { avant: unknown; apres: unknown }>)
      .map(([k, v]) => `${k} : ${short(v?.avant)} → ${short(v?.apres)}`)
      .join(" ; ");
  }
  const c = row.changes as Record<string, unknown>;
  return [c.number, c.designation, c.file_name, c.amount_cents !== undefined ? `${Number(c.amount_cents) / 100} MAD` : null, c.status, c.month]
    .filter((x) => x !== null && x !== undefined && x !== "")
    .map(String)
    .join(" · ");
}

function short(v: unknown): string {
  if (v === null || v === undefined) return "∅";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}

/** Journal d'audit : qui, quoi, quand */
export function AuditTable({ rows }: { rows: AuditLogRow[] }) {
  if (!rows.length) return <p className="text-encre-2">Aucune entrée.</p>;
  return (
    <Table>
      <thead>
        <tr>
          <th>Quand</th>
          <th>Qui</th>
          <th>Quoi</th>
          <th>Détail</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="whitespace-nowrap tabular-nums">{formatDateTime(r.at)}</td>
            <td className="whitespace-nowrap text-encre-2">{r.actor_email ?? "système"}</td>
            <td className="whitespace-nowrap">
              {TABLE_LABELS[r.table_name] ?? r.table_name} : {ACTION_LABELS[r.action]}
            </td>
            <td className="break-all text-xs text-encre-2">{summarize(r)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
