import type { Metadata } from "next";
import Link from "next/link";
import { BreakerLink } from "@/components/ui/Breaker";
import { UnpluggedArt } from "@/components/ui/UnpluggedArt";
import { metiers } from "@/content/site";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <section className="bg-night text-cloud">
      <div className="container-site grid min-h-[100svh] items-center gap-12 pb-16 pt-28 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="font-medium text-lime">Erreur 404</p>
          <h1 className="text-display mt-4 text-white">Cette page n&apos;est plus sous tension.</h1>
          <p className="text-lead mt-6 max-w-xl text-mist">Le lien est peut-être ancien, ou la page a été déplacée. Reprenez depuis l&apos;accueil ou l&apos;un de nos métiers.</p>
          <div className="mt-9">
            <BreakerLink href="/">Revenir à l&apos;accueil</BreakerLink>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
            {metiers.map((m) => (
              <li key={m.slug}>
                <Link href={`/metiers/${m.slug}`} className="link-line inline-flex items-center gap-2 text-white">
                  <span className="size-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-6">
          <UnpluggedArt className="mx-auto w-full max-w-md" />
        </div>
      </div>
    </section>
  );
}
