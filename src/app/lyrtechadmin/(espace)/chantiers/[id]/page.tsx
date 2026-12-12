import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentTable } from "@/components/admin/DocumentViews";
import { ProjectForm } from "@/components/admin/forms";
import { Card, Money, PageHeader, buttonClass } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getProject, listClients, listDocuments, todayInMorocco } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Chantier" };

export default async function ProjectPage({ params }: PageProps<"/lyrtechadmin/chantiers/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const [project, docs, clients] = await Promise.all([getProject(supabase, id), listDocuments(supabase, { projectId: id }), listClients(supabase, { includeArchived: true })]);
  if (!project) notFound();
  const sum = (type: string, statuses: string[]) =>
    docs.filter((d) => d.type === type && statuses.includes(d.status)).reduce((s, d) => s + Number(d.total_ht_cents), 0);
  const quoted = sum("devis", ["accepte"]);
  const invoiced = sum("facture", ["emis"]) - sum("avoir", ["emis"]);
  return (
    <>
      <PageHeader
        title={project.name}
        subtitle={project.client ? <Link href={`/lyrtechadmin/clients/${project.client.id}`}>{project.client.name}</Link> : null}
        back={{ href: "/lyrtechadmin/chantiers", label: "Chantiers" }}
        actions={
          <>
            <Link href={`/lyrtechadmin/devis/nouveau?chantier=${project.id}`} className={buttonClass.primary}>
              Nouveau devis
            </Link>
            <Link href={`/lyrtechadmin/factures/nouveau?chantier=${project.id}`} className={buttonClass.secondary}>
              Nouvelle facture
            </Link>
          </>
        }
      />
      <dl className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-[2px] border border-beton-3 p-3">
          <dt className="text-xs text-encre-2">Devis acceptés (HT)</dt>
          <dd className="text-lg font-semibold">
            <Money cents={quoted} />
          </dd>
        </div>
        <div className="rounded-[2px] border border-beton-3 p-3">
          <dt className="text-xs text-encre-2">Facturé, avoirs déduits (HT)</dt>
          <dd className="text-lg font-semibold">
            <Money cents={invoiced} />
          </dd>
        </div>
        <div className="rounded-[2px] border border-beton-3 p-3">
          <dt className="text-xs text-encre-2">Reste à facturer (HT)</dt>
          <dd className="text-lg font-semibold">
            <Money cents={Math.max(quoted - invoiced, 0)} />
          </dd>
        </div>
      </dl>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="Documents du chantier">
          <DocumentTable docs={docs} showType today={todayInMorocco()} />
        </Card>
        <Card title="Fiche">
          <ProjectForm project={project} clients={clients.map((c) => ({ id: c.id, name: c.name }))} />
        </Card>
      </div>
    </>
  );
}
