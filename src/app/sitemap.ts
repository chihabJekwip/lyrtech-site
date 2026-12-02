import type { MetadataRoute } from "next";
import { metiers } from "@/content/site";
import { getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const pages = ["", "/realisations", "/a-propos", "/contact", "/mentions-legales"];
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, priority: path === "" ? 1 : 0.6 })),
    ...metiers.map((m) => ({ url: `${base}/metiers/${m.slug}`, priority: 0.9 })),
  ];
}
