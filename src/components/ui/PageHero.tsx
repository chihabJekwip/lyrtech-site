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

/** En-tête des pages intérieures : fond béton clair, grand titre, filet de séparation */
export function PageHero({
  title,
  intro,
  crumb,
  aside,
  children,
}: {
  title: string;
  intro?: string;
  crumb: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-beton-3 bg-beton pb-20 pt-32 md:pb-28 md:pt-40">
      <div className={`container-site ${aside ? "grid items-end gap-x-16 gap-y-14 lg:grid-cols-12" : ""}`}>
        <div className={aside ? "lg:col-span-7" : "max-w-4xl"}>
          <Breadcrumb items={[{ label: crumb }]} />
          <h1 className="text-display mt-10">{title}</h1>
          {intro ? <p className="text-lead mt-7 max-w-2xl text-encre-2">{intro}</p> : null}
          {children}
        </div>
        {aside ? <div className="lg:col-span-5">{aside}</div> : null}
      </div>
    </section>
  );
}
