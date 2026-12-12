import type { Metadata } from "next";
import { DocumentListPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Bons de commande" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/bons-de-commande">) {
  return <DocumentListPage type="bon_commande" searchParams={searchParams} />;
}
