import { SiteChrome } from "@/components/layout/SiteChrome";

/** Pages publiques du site (accueil, métiers, à propos, contact, mentions légales) */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <SiteChrome>{children}</SiteChrome>;
}
