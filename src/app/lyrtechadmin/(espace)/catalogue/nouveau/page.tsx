import type { Metadata } from "next";
import { CatalogItemForm } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth.ts";

export const metadata: Metadata = { title: "Nouvel article" };

export default async function NewCatalogItemPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Nouvel article" back={{ href: "/lyrtechadmin/catalogue", label: "Catalogue" }} />
      <CatalogItemForm />
    </>
  );
}
