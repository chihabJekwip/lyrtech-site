import { ContentArticle, contentMetadata, contentParams } from "@/components/content/ContentArticle";

/** Pages du dossier /courant-fort (contenu : src/content/pages) */
/** Rendu entièrement statique : une adresse inconnue reçoit un vrai 404 au lieu d'une page vide en 200 */
export const ensureStatic = "navigation";

const FOLDER = "/courant-fort";

export function generateStaticParams() {
  return contentParams(FOLDER);
}

export async function generateMetadata({ params }: PageProps<"/courant-fort/[slug]">) {
  const { slug } = await params;
  return contentMetadata(`${FOLDER}/${slug}`);
}

export default async function Page({ params }: PageProps<"/courant-fort/[slug]">) {
  const { slug } = await params;
  return <ContentArticle path={`${FOLDER}/${slug}`} />;
}
