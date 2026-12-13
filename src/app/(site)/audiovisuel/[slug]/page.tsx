import { ContentArticle, contentMetadata, contentParams } from "@/components/content/ContentArticle";

/** Pages du dossier /audiovisuel (contenu : src/content/pages) */
/** Rendu entièrement statique : une adresse inconnue reçoit un vrai 404 au lieu d'une page vide en 200 */
export const ensureStatic = "navigation";

const FOLDER = "/audiovisuel";

export function generateStaticParams() {
  return contentParams(FOLDER);
}

export async function generateMetadata({ params }: PageProps<"/audiovisuel/[slug]">) {
  const { slug } = await params;
  return contentMetadata(`${FOLDER}/${slug}`);
}

export default async function Page({ params }: PageProps<"/audiovisuel/[slug]">) {
  const { slug } = await params;
  return <ContentArticle path={`${FOLDER}/${slug}`} />;
}
