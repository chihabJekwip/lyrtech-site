import type { Metadata } from "next";
import { ClientForm } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";

export const metadata: Metadata = { title: "Nouveau client" };

export default async function NewClientPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Nouveau client" back={{ href: "/lyrtechadmin/clients", label: "Clients" }} />
      <ClientForm cancelHref="/lyrtechadmin/clients" />
    </>
  );
}
