import type { Metadata } from "next";
import { DocumentListPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Avoirs" };

export default function Page({ searchParams }: PageProps<"/lyrtechadmin/avoirs">) {
  return <DocumentListPage type="avoir" searchParams={searchParams} />;
}
