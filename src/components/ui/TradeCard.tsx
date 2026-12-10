import Image from "next/image";
import Link from "next/link";
import type { Metier } from "@/content/site";

/** Carte métier : photo, titre et résumé */
export function TradeCard({
  metier,
  as: Heading = "h3",
  sizes = "(min-width: 1024px) 38vw, (min-width: 640px) 50vw, 100vw",
}: {
  metier: Metier;
  as?: "h2" | "h3";
  sizes?: string;
}) {
  return (
    <Link href={`/metiers/${metier.slug}`} className="group block h-full">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beton-2">
        <Image
          src={metier.photo.src}
          alt=""
          fill
          sizes={sizes}
          style={{ objectPosition: metier.photo.position }}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />
      </div>
      <Heading className="text-heading mt-6 decoration-1 underline-offset-[0.3em] group-hover:underline">{metier.name}</Heading>
      <p className="mt-2 max-w-md text-encre-2">{metier.summary}</p>
    </Link>
  );
}
