import type { Metadata } from "next";
import Link from "next/link";
import { DocumentTable } from "@/components/admin/DocumentViews";
import { Card, Money, PageHeader, buttonClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getDashboard, todayInMorocco } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const stats = await getDashboard(supabase);
  const today = todayInMorocco();
  return (
    <>
      <PageHeader
        title="Tableau de bord"
        actions={
          <>
            <Link href="/lyrtechadmin/devis/nouveau" className={buttonClass.primary}>
              Nouveau devis
            </Link>
            <Link href="/lyrtechadmin/factures/nouveau" className={buttonClass.secondary}>
              Nouvelle facture
            </Link>
            <a href="/lyrtechadmin/capture" className={buttonClass.secondary}>
              Capturer un document
            </a>
          </>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Kpi
          href="/lyrtechadmin/devis?statut=envoye"
          label="Devis en attente de réponse"
          value={stats.pendingQuotes.count}
          detail={
            <>
              <Money cents={stats.pendingQuotes.ttcCents} /> MAD TTC
              {stats.pendingQuotes.overdue ? <span className="text-ambre"> · {stats.pendingQuotes.overdue} à relancer</span> : null}
            </>
          }
        />
        <Kpi
          href="/lyrtechadmin/factures?statut=emis"
          label="Factures impayées"
          value={stats.unpaidInvoices.count}
          detail={
            <>
              Reste dû <Money cents={stats.unpaidInvoices.balanceCents} /> MAD
              {stats.unpaidInvoices.overdue ? <span className="text-ambre"> · {stats.unpaidInvoices.overdue} en retard</span> : null}
            </>
          }
        />
        <Kpi
          href="/lyrtechadmin/factures"
          label={`Facturé en ${stats.month.label}`}
          value={
            <>
              <Money cents={stats.month.htCents} /> <span className="text-base font-normal text-encre-2">MAD HT</span>
            </>
          }
          detail={
            <>
              <Money cents={stats.month.ttcCents} /> MAD TTC · {stats.month.invoices} facture{stats.month.invoices > 1 ? "s" : ""}, avoirs déduits
            </>
          }
        />
      </div>

      {stats.overdueInvoices.length ? (
        <Card title="Factures échues non soldées" className="mt-5">
          <DocumentTable docs={stats.overdueInvoices} today={today} />
        </Card>
      ) : null}
      {stats.toFollowUp.length ? (
        <Card title="Devis à relancer (validité dépassée)" className="mt-5">
          <DocumentTable docs={stats.toFollowUp} today={today} />
        </Card>
      ) : null}
      <Card title="Derniers documents" className="mt-5">
        <DocumentTable docs={stats.recent} showType today={today} />
      </Card>
    </>
  );
}

function Kpi({ href, label, value, detail }: { href: string; label: string; value: React.ReactNode; detail: React.ReactNode }) {
  return (
    <Link href={href} className="block rounded-[2px] border border-beton-3 bg-beton-2/60 p-4 transition-colors hover:border-encre-2">
      <p className="text-encre-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-encre-2">{detail}</p>
    </Link>
  );
}
