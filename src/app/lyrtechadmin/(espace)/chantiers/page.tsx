import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Empty, PageHeader, Table, buttonClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { listProjects } from "@/lib/admin/data.ts";
import { PROJECT_STATUS_LABELS } from "@/lib/admin/documents.ts";
import { formatDate } from "@/lib/admin/format.ts";

export const metadata: Metadata = { title: "Chantiers" };

export default async function ProjectsPage() {
  const { supabase } = await requireAdmin();
  const projects = await listProjects(supabase);
  return (
    <>
      <PageHeader
        title="Chantiers"
        subtitle="Chaque chantier regroupe ses devis, bons de commande et factures."
        actions={
          <Link href="/lyrtechadmin/chantiers/nouveau" className={buttonClass.primary}>
            Nouveau chantier
          </Link>
        }
      />
      {projects.length ? (
        <Table>
          <thead>
            <tr>
              <th>Chantier</th>
              <th>Client</th>
              <th>Adresse</th>
              <th>Début</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td className="font-medium">
                  <Link href={`/lyrtechadmin/chantiers/${p.id}`} className="hover:text-lime">
                    {p.name}
                  </Link>
                </td>
                <td>{p.client?.name}</td>
                <td className="text-encre-2">{p.site_address}</td>
                <td className="tabular-nums">{formatDate(p.start_date)}</td>
                <td>
                  <Badge tone={p.status === "en_cours" ? "info" : p.status === "termine" ? "success" : p.status === "annule" ? "danger" : "neutral"}>
                    {PROJECT_STATUS_LABELS[p.status]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Empty>Aucun chantier pour l&apos;instant.</Empty>
      )}
    </>
  );
}
