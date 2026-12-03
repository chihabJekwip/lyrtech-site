import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = {
  title: "Studio de rendu",
  robots: { index: false, follow: false },
};

/** Outil interne : produit les rendus 3D de /public/renders (serveur de développement uniquement) */
export default function StudioPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Studio />;
}
