import type { Metadata } from "next";
import { DocumentNewPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Nouveau devis" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/devis/nouveau">) {
  return <DocumentNewPage type="devis" searchParams={searchParams} />;
}
