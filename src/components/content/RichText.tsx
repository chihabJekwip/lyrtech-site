import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { typo } from "@/content/typo";

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/** Texte enrichi : `[ancre](/chemin)` devient un lien interne, le reste est du texte simple */
export function RichText({ text: raw }: { text: string }) {
  const text = typo(raw);
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const index = m.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <Link key={index} href={m[2]} className="rich-link">
        {m[1]}
      </Link>,
    );
    last = index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </>
  );
}
