import type { Metadata } from "next";
import { DocumentNewPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Nouvelle facture" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/factures/nouveau">) {
  return <DocumentNewPage type="facture" searchParams={searchParams} />;
}
