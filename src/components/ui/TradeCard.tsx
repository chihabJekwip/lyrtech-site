import Link from "next/link";
import type { Metier } from "@/content/site";
import { MetierIcon } from "./MetierIcon";

/** Carte métier : plaque sombre, pictogramme, titre et résumé */
export function TradeCard({ metier, as: Heading = "h3" }: { metier: Metier; as?: "h2" | "h3" }) {
  return (
    <Link
      href={`/metiers/${metier.slug}`}
      className="group flex h-full flex-col rounded-[2px] bg-beton-2 p-8 ring-1 ring-inset ring-beton-3 transition-[box-shadow,background-color] duration-300 hover:bg-profond hover:ring-ambre/60"
    >
      <MetierIcon slug={metier.slug} className="size-11 text-ambre" />
      <Heading className="text-heading mt-10">{metier.name}</Heading>
      <p className="mt-2 text-encre-2">{metier.summary}</p>
      <span className="link-line mt-8 self-start text-[0.975rem] font-medium">Voir ce métier</span>
    </Link>
  );
}
