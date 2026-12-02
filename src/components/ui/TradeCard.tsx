"use client";

import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { metierLinkLabel, type Metier } from "@/content/site";
import { useInView } from "@/hooks/useInView";
import { ConnectorArt } from "./ConnectorArt";

/** Carte métier : la fiche se branche dans sa prise quand la carte arrive à l'écran. */
export function TradeCard({ metier, as: Heading = "h3" }: { metier: Metier; as?: "h2" | "h3" }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const on = useInView(ref, { threshold: 0.55, once: true });

  return (
    <Link
      ref={ref}
      href={`/metiers/${metier.slug}`}
      data-on={on}
      style={{ "--trade": metier.color } as CSSProperties}
      className="trade-card group flex h-full flex-col rounded-lg border-2 bg-white/70 p-6 transition-[background-color] duration-200 hover:bg-white sm:p-7"
    >
      <div className="-mx-2 -mt-2 overflow-hidden rounded-md bg-sheet">
        <ConnectorArt kind={metier.connector} className="mx-auto block h-32 w-full max-w-[17rem]" />
      </div>
      <Heading className="text-heading mt-6">{metier.name}</Heading>
      <p className="mt-2 text-moss">{metier.summary}</p>
      <span className="link-line mt-auto pt-5 font-medium">{metierLinkLabel[metier.slug]}</span>
      <span className="sr-only">{metier.connectorLabel}</span>
    </Link>
  );
}
