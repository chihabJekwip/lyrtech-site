import type { Metadata } from "next";
import { DocumentListPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Devis" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/devis">) {
  return <DocumentListPage type="devis" searchParams={searchParams} />;
}
