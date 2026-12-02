import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lyrtech",
    short_name: "Lyrtech",
    description: "Électricité, réseaux, audiovisuel, solaire et domotique à Casablanca.",
    start_url: "/",
    display: "standalone",
    background_color: "#072e23",
    theme_color: "#0b4f3a",
    lang: "fr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
