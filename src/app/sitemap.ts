import type { MetadataRoute } from "next";
import { contentPages, pillarPath } from "@/content/pages";
import { metiers, projects, SITE_UPDATED } from "@/content/site";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Plan du site : pages fixes, piliers des métiers, pages filles et guides (ajoutés automatiquement depuis src/content/pages).
 * La page Réalisations n'y figure que lorsqu'elle contient de vrais chantiers.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const updated = new Date(SITE_UPDATED);
  const fixed: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    ...(projects.length > 0 ? [{ path: "/realisations", priority: 0.8 }] : []),
    { path: "/guides", priority: 0.6 },
    { path: "/a-propos", priority: 0.5 },
    { path: "/contact", priority: 0.6 },
    { path: "/mentions-legales", priority: 0.2 },
  ];
  return [
    ...fixed.map(({ path, priority }) => ({ url: `${base}${path}`, lastModified: updated, priority })),
    ...metiers.map((m) => ({ url: `${base}${pillarPath(m.slug)}`, lastModified: updated, priority: 0.9 })),
    ...contentPages.map((p) => ({
      url: `${base}${p.path}`,
      lastModified: new Date(p.updated),
      priority: p.kind === "guide-prix" ? 0.8 : 0.7,
    })),
  ];
}
