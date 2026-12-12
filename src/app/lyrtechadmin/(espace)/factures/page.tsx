import type { Metadata } from "next";
import { DocumentListPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Factures" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/factures">) {
  return <DocumentListPage type="facture" searchParams={searchParams} />;
}
