import { metierIcons } from "@/content/icons";
import type { MetierSlug } from "@/content/site";

/** Pictogramme au trait d'un métier (le même que sur les plaques de la scène 3D) */
export function MetierIcon({ slug, className = "" }: { slug: MetierSlug; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {metierIcons[slug].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
