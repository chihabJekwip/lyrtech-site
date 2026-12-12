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
    ];
  },
};

export default nextConfig;
