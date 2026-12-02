import type { ReactNode } from "react";

/** Colonne de contenu, décalée pour laisser passer le câble (à partir de md) quand il est présent. */
export function RailColumn({ children, rail = false, className = "" }: { children: ReactNode; rail?: boolean; className?: string }) {
  return <div className={`relative ${rail ? "md:pl-16" : ""} ${className}`}>{children}</div>;
}

interface HeadProps {
  id?: string;
  title: string;
  intro?: string;
  /** Point de passage du câble fil conducteur */
  node?: boolean;
  dark?: boolean;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHead({ id, title, intro, node = false, dark = false, as: Heading = "h2", className = "" }: HeadProps) {
  return (
    <div className={`max-w-3xl ${className}`}>
      <Heading id={id} className={`text-title relative ${dark ? "text-white" : ""}`}>
        {node ? (
          <span
            data-cable-node=""
            className="cable-node absolute -left-16 top-[calc(0.53em-0.5rem)] hidden size-4 rounded-full md:block"
            aria-hidden="true"
          />
        ) : null}
        {title}
      </Heading>
      {intro ? <p className={`text-lead mt-5 ${dark ? "text-mist" : "text-moss"}`}>{intro}</p> : null}
    </div>
  );
}
