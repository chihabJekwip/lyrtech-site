import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Identifiant de version : un onglet resté ouvert sur une ancienne version se recharge entièrement
  // au lieu de mélanger l'ancienne feuille de style et les nouvelles pages
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Génération des PDF (devis, BC, factures) dans les fonctions serveur : paquet chargé tel quel par Node
  serverExternalPackages: ["@react-pdf/renderer"],
  devIndicators: false,
  images: {
    qualities: [75, 90],
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Redirections permanentes (308) : ancienne URL du métier « Solaire et domotique », scindé en deux piliers,
  // et dossiers des cocons sans page propre, qui renvoient vers leur page pilier /metiers/<métier>
  async redirects() {
    return [
      { source: "/metiers/solaire-domotique", destination: "/metiers/solaire", permanent: true },
      ...["courant-fort", "courant-faible", "audiovisuel", "solaire", "domotique"].map((slug) => ({
        source: `/${slug}`,
        destination: `/metiers/${slug}`,
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Administration : jamais indexée
        source: "/lyrtechadmin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        // Capture photo : appareil photo autorisé pour cette seule page (le reste du site le refuse)
        source: "/lyrtechadmin/capture",
        headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }],
      },
      {
        // Service worker de l'application installable : portée limitée à /lyrtechadmin, toujours revalidé
        source: "/lyrtechadmin/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/lyrtechadmin" },
          { key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/lyrtechadmin/manifest.webmanifest",
        headers: [
          { key: "Content-Type", value: "application/manifest+json; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
