import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogItemForm } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { isUuid } from "@/lib/admin/actions/shared.ts";
import { requireAdmin } from "@/lib/admin/auth.ts";
import { getCatalogItem } from "@/lib/admin/data.ts";

export const metadata: Metadata = { title: "Article" };

export default async function CatalogItemPage({ params }: PageProps<"/lyrtechadmin/catalogue/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  if (!isUuid(id)) notFound();
  const item = await getCatalogItem(supabase, id);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={item.designation} back={{ href: "/lyrtechadmin/catalogue", label: "Catalogue" }} />
      <CatalogItemForm item={item} />
    </>
  );
}
