import type { Metadata } from "next";
import { DocumentEditPage } from "@/components/admin/DocumentViews";

export const metadata: Metadata = { title: "Modifier" };

export default async function EditDocument({ params }: PageProps<"/lyrtechadmin/documents/[id]/modifier">) {
  const { id } = await params;
  return <DocumentEditPage id={id} />;
}
