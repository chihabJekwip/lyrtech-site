import type { Metadata } from "next";
import { ProjectForm } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { listClients } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Nouveau chantier" };

export default async function NewProjectPage({ searchParams }: PageProps<"/lyrtechadmin/chantiers/nouveau">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const clients = await listClients(supabase);
  const clientId = typeof params.client === "string" && isUuid(params.client) ? params.client : undefined;
  return (
    <>
      <PageHeader title="Nouveau chantier" back={{ href: "/lyrtechadmin/chantiers", label: "Chantiers" }} />
      <ProjectForm clients={clients.map((c) => ({ id: c.id, name: c.name }))} defaultClientId={clientId} />
    </>
  );
}
