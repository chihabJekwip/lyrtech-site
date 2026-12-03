import type { ReactNode } from "react";

export type RailSide = "left" | "right";

/** Colonne de contenu. Avec `rail`, une gouttière est réservée (à partir de lg) pour le passage du câble. */
export function RailColumn({ children, rail, className = "" }: { children: ReactNode; rail?: RailSide; className?: string }) {
  const pad = rail === "left" ? "lg:pl-36" : rail === "right" ? "lg:pr-36" : "";
  return <div className={`relative ${pad} ${className}`}>{children}</div>;
}

interface HeadProps {
  id?: string;
  title: string;
  intro?: string;
  dark?: boolean;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHead({ id, title, intro, dark = false, as: Heading = "h2", className = "" }: HeadProps) {
  return (
    <div className={`max-w-3xl ${className}`}>
      <Heading id={id} className={`text-title ${dark ? "text-white" : ""}`}>
        {title}
      </Heading>
      {intro ? <p className={`text-lead mt-6 max-w-2xl ${dark ? "text-brume" : "text-encre-2"}`}>{intro}</p> : null}
    </div>
  );
}
