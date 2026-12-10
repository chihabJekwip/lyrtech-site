"use client";

import Link from "next/link";
import type { Metier } from "@/content/site";
import { MetierIcon } from "./MetierIcon";

const setFocus = (slug?: string) => {
  if (slug) document.documentElement.dataset.stageFocus = slug;
  else delete document.documentElement.dataset.stageFocus;
};

/** Carte métier : plaque de verre. Au survol, la plaque du même métier passe devant l'ampoule. */
export function TradeCard({ metier, as: Heading = "h3" }: { metier: Metier; as?: "h2" | "h3" }) {
  return (
    <Link
      href={`/metiers/${metier.slug}`}
      onPointerEnter={() => setFocus(metier.slug)}
      onPointerLeave={() => setFocus()}
      onFocus={() => setFocus(metier.slug)}
      onBlur={() => setFocus()}
      className="plate group flex h-full flex-col p-7"
    >
      <MetierIcon slug={metier.slug} className="size-10 text-ambre transition-transform duration-300 group-hover:scale-110" />
      <Heading className="text-heading mt-8">{metier.name}</Heading>
      <p className="mt-2 text-encre-2">{metier.summary}</p>
      <span className="link-line mt-7 self-start text-[0.975rem] font-medium">Voir ce métier</span>
    </Link>
  );
}
