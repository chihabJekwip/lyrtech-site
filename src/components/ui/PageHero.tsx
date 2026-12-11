import Link from "next/link";
import type { ReactNode } from "react";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm text-encre-2">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link href="/" className="hover:text-encre">
            Accueil
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link href={item.href} className="hover:text-encre">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-encre">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** En-tête des pages intérieures : grand titre à gauche, la scène 3D visible à droite */
export function PageHero({
  title,
  intro,
  crumb,
  children,
}: {
  title: string;
  intro?: string;
  crumb: string;
  children?: ReactNode;
}) {
  return (
    <section data-stage="page" className="stage-hero border-b border-beton-3 lg:pb-28 lg:pt-40 lg:flex lg:min-h-[78svh] lg:flex-col lg:justify-center">
      <div className="container-site" data-fade>
        <div className="max-w-3xl lg:max-w-[52%]">
          <Breadcrumb items={[{ label: crumb }]} />
          <h1 className="text-display mt-10">{title}</h1>
          {intro ? <p className="text-lead mt-7 max-w-2xl text-encre-2">{intro}</p> : null}
          {children}
        </div>
      </div>
    </section>
  );
}
