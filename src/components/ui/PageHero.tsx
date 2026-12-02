import Link from "next/link";
import type { ReactNode } from "react";

/** En-tête des pages intérieures, sur fond sombre comme la scène d'accueil */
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
    <section className="bg-night pb-20 pt-28 text-cloud md:pb-24 md:pt-36">
      <div className={`container-site ${aside ? "grid items-center gap-12 lg:grid-cols-12" : ""}`}>
        <div className={aside ? "lg:col-span-7" : "max-w-3xl"}>
          <nav aria-label="Fil d'Ariane" className="text-sm text-mist">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-white">
                  Accueil
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-white">
                {crumb}
              </li>
            </ol>
          </nav>
          <h1 className="text-display mt-10 text-white">{title}</h1>
          {intro ? <p className="text-lead mt-6 max-w-2xl text-mist">{intro}</p> : null}
          {children}
        </div>
        {aside ? <div className="lg:col-span-5">{aside}</div> : null}
      </div>
    </section>
  );
}
