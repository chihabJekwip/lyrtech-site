import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration Lyrtech" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/** Administration : interface de gestion, sans la scène 3D ni l'habillage du site public. */
export default function AdminRootLayout({ children }: LayoutProps<"/lyrtechadmin">) {
  return <div className="flex min-h-svh flex-1 flex-col bg-beton text-[0.875rem] leading-normal text-encre">{children}</div>;
}
