import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { PwaRegister } from "@/components/admin/PwaRegister";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration Lyrtech" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  // Application installable limitée à /lyrtechadmin (manifeste et service worker propres à l'administration)
  manifest: "/lyrtechadmin/manifest.webmanifest",
  applicationName: "Lyrtech Admin",
  appleWebApp: { capable: true, title: "Lyrtech Admin", statusBarStyle: "black-translucent" },
  icons: { apple: [{ url: "/lyrtechadmin/icons/apple-touch-icon.png", sizes: "180x180" }] },
};

export const viewport: Viewport = {
  themeColor: "#06110d",
  // Plein écran sur iPhone (encoche et barre d'accueil gérées par env(safe-area-inset-*))
  viewportFit: "cover",
};

/** Administration : interface de gestion, sans la scène 3D ni l'habillage du site public. */
export default function AdminRootLayout({ children }: LayoutProps<"/lyrtechadmin">) {
  return (
    <div className="admin-root flex min-h-svh flex-1 flex-col bg-beton text-[0.875rem] leading-normal text-encre">
      {children}
      <Suspense fallback={null}>
        <PwaRegister />
      </Suspense>
    </div>
  );
}
