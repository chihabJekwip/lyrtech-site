import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { metiers } from "@/content/site";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <section className="bg-beton">
      <div className="container-site grid min-h-[100svh] items-center gap-x-16 gap-y-12 pb-20 pt-32 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-encre-2">Erreur 404</p>
          <h1 className="text-display mt-5">Cette page n&apos;est plus sous tension.</h1>
          <p className="text-lead mt-7 max-w-xl text-encre-2">
            Le lien est peut-être ancien, ou la page a été déplacée. Reprenez depuis l&apos;accueil ou l&apos;un de nos métiers.
          </p>
          <div className="mt-10">
            <ButtonLink href="/">Revenir à l&apos;accueil</ButtonLink>
          </div>
          <ul className="mt-12 grid max-w-md border-t border-beton-3">
            {metiers.map((m) => (
              <li key={m.slug} className="border-b border-beton-3">
                <Link href={`/metiers/${m.slug}`} className="block py-3.5 font-medium hover:text-vert">
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-6">
          <Image
            src="/renders/debranche.webp"
            alt="Fiche électrique débranchée de sa prise murale"
            width={940}
            height={750}
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="mx-auto h-auto w-full max-w-xl"
          />
        </div>
      </div>
    </section>
  );
}
