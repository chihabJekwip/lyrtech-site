import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { company } from "@/content/site";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/Archivo-var-latin.woff2",
  variable: "--font-archivo",
  weight: "300 700",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Lyrtech : électricité, courant faible, audiovisuel, solaire et domotique",
    template: "%s | Lyrtech",
  },
  description: company.description,
  applicationName: "Lyrtech",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Lyrtech",
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#06110d",
};

/**
 * Layout racine commun au site public (groupe (site), avec la scène 3D, l'en-tête et le pied de page)
 * et à l'administration (/lyrtechadmin, sans habillage public).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={archivo.variable}>
      <body className="flex min-h-svh flex-col">{children}</body>
    </html>
  );
}
