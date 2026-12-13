import { ContentArticle, contentMetadata, contentParams } from "@/components/content/ContentArticle";

/** Pages du dossier /courant-faible (contenu : src/content/pages) */
/** Rendu entièrement statique : une adresse inconnue reçoit un vrai 404 au lieu d'une page vide en 200 */
export const ensureStatic = "navigation";

const FOLDER = "/courant-faible";

export function generateStaticParams() {
  return contentParams(FOLDER);
}

export async function generateMetadata({ params }: PageProps<"/courant-faible/[slug]">) {
  const { slug } = await params;
  return contentMetadata(`${FOLDER}/${slug}`);
}

export default async function Page({ params }: PageProps<"/courant-faible/[slug]">) {
  const { slug } = await params;
  return <ContentArticle path={`${FOLDER}/${slug}`} />;
}
