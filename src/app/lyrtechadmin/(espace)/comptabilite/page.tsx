import type { Metadata } from "next";
import { AuditTable } from "@/components/admin/ContractPanel";
import { ClosePeriodForm } from "@/components/admin/forms";
import { Card, PageHeader, buttonClass, inputClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { listAudit, listClosedPeriods, todayInMorocco } from "@/lib/admin/data.ts";
import { formatDateTime } from "@/lib/admin/format.ts";

export const metadata: Metadata = { title: "Comptabilité" };

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function monthLabel(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Export comptable d'une période, clôture des mois échus, journal d'audit */
export default async function AccountingPage({ searchParams }: PageProps<"/lyrtechadmin/comptabilite">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const table = typeof params.table === "string" ? params.table : undefined;
  const [closed, audit] = await Promise.all([listClosedPeriods(supabase), listAudit(supabase, { table, limit: 300 })]);
  const today = todayInMorocco();
  const [y, m] = today.split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 1));
  const prevMonth = prev.toISOString().slice(0, 7);
  const prevEnd = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Comptabilité" subtitle="Export pour le comptable, clôture des périodes, journal des modifications." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Export d'une période">
          <form action="/lyrtechadmin/comptabilite/export" method="get" className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1">
                <span className="text-xs font-medium text-encre-2">Du</span>
                <input type="date" name="du" required defaultValue={`${prevMonth}-01`} className={inputClass} />
              </label>
              <label className="grid gap-1">
                <span className="text-xs font-medium text-encre-2">Au</span>
                <input type="date" name="au" required defaultValue={prevEnd} className={inputClass} />
              </label>
            </div>
            <p className="text-xs text-encre-2">
              Archive ZIP : PDF de toutes les factures et de tous les avoirs émis sur la période, récapitulatif des ventes (CSV pour Excel et XLSX :
              HT et TVA par taux, TTC, retenue de garantie, payé et reste dû à la date de fin), paiements encaissés sur la période avec la TVA
              correspondante au prorata.
            </p>
            <div>
              <button type="submit" className={buttonClass.primary}>
                Télécharger l&apos;export
              </button>
            </div>
          </form>
        </Card>

        <Card title="Clôture de période">
          <ClosePeriodForm defaultMonth={prevMonth} />
          {closed.length ? (
            <ul className="mt-4 grid gap-1 border-t border-beton-3 pt-3">
              {closed.map((c) => (
                <li key={c.month} className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium capitalize">{monthLabel(c.month)}</span>
                  <span className="text-xs text-encre-2">
                    clôturé le {formatDateTime(c.closed_at)}
                    {c.closed_by ? ` par ${c.closed_by}` : ""}
                    {c.note ? ` · ${c.note}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-encre-2">Aucun mois clôturé.</p>
          )}
        </Card>
      </div>

      <Card
        title="Journal d'audit"
        className="mt-5"
        actions={
          <form className="flex items-center gap-2" action="/lyrtechadmin/comptabilite">
            <select name="table" defaultValue={table ?? ""} className={`${inputClass} w-52`} aria-label="Filtrer par nature">
              <option value="">Toutes les modifications</option>
              <option value="documents">Documents</option>
              <option value="document_lines">Lignes</option>
              <option value="payments">Paiements</option>
              <option value="attachments">Pièces jointes</option>
              <option value="payment_schedule_lines">Échéanciers</option>
              <option value="situation_lines">Avancements</option>
              <option value="retention_releases">Retenues libérées</option>
              <option value="closed_periods">Clôtures</option>
              <option value="projects">Chantiers</option>
            </select>
            <button type="submit" className={buttonClass.secondary}>
              Filtrer
            </button>
          </form>
        }
      >
        <AuditTable rows={audit} />
      </Card>
    </>
  );
}
