import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/ActionButton";
import { DocumentTable } from "@/components/admin/DocumentViews";
import { ClientForm } from "@/components/admin/forms";
import { Badge, Card, Empty, PageHeader, buttonClass } from "@/components/admin/ui";
import { setClientArchived } from "@/lib/admin/actions/clients.ts";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getClient, listDocuments, listProjects, todayInMorocco } from "@/lib/admin/data.ts";
import { PROJECT_STATUS_LABELS } from "@/lib/admin/documents.ts";

export const metadata: Metadata = { title: "Client" };

export default async function ClientPage({ params }: PageProps<"/lyrtechadmin/clients/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const [client, docs, projects] = await Promise.all([getClient(supabase, id), listDocuments(supabase, { clientId: id }), listProjects(supabase, { clientId: id })]);
  if (!client) notFound();
  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            {client.name} {client.archived ? <Badge>Archivé</Badge> : null}
          </span>
        }
        subtitle={client.kind === "societe" ? "Société" : "Particulier"}
        back={{ href: "/lyrtechadmin/clients", label: "Clients" }}
        actions={
          <>
            <Link href={`/lyrtechadmin/devis/nouveau?client=${client.id}`} className={buttonClass.primary}>
              Nouveau devis
            </Link>
            <Link href={`/lyrtechadmin/factures/nouveau?client=${client.id}`} className={buttonClass.secondary}>
              Nouvelle facture
            </Link>
            <ActionButton action={setClientArchived.bind(null, client.id, !client.archived)} variant="ghost">
              {client.archived ? "Désarchiver" : "Archiver"}
            </ActionButton>
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="Fiche">
          <ClientForm client={client} cancelHref="/lyrtechadmin/clients" />
        </Card>
        <div className="grid h-fit gap-5">
          <Card
            title="Chantiers"
            actions={
              <Link href={`/lyrtechadmin/chantiers/nouveau?client=${client.id}`} className="text-xs text-encre-2 underline hover:text-encre">
                Nouveau chantier
              </Link>
            }
          >
            {projects.length ? (
              <ul className="grid gap-1">
                {projects.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <Link href={`/lyrtechadmin/chantiers/${p.id}`} className="hover:text-lime">
                      {p.name}
                    </Link>
                    <span className="text-encre-2">{PROJECT_STATUS_LABELS[p.status]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-encre-2">Aucun chantier.</p>
            )}
          </Card>
          <Card title="Documents">{docs.length ? <DocumentTable docs={docs} showType today={todayInMorocco()} /> : <Empty>Aucun document.</Empty>}</Card>
        </div>
      </div>
    </>
  );
}
