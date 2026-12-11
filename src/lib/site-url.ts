/** Adresse publique du site */
const PRODUCTION_URL = "https://www.lyrtech.ma";

/** URL publique du site : NEXT_PUBLIC_SITE_URL en priorité, le domaine officiel en production, sinon l'adresse du déploiement. */
export function getSiteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production") return PRODUCTION_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
