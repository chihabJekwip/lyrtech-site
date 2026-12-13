import Image from "next/image";
import Link from "next/link";
import { buildingLabel, getMetier, type Project } from "@/content/site";

/** Fiche de chantier : photo réelle, type de bâtiment, chiffres clés et métiers mobilisés (chacun renvoie vers sa page) */
export function ProjectCard({ project, headingLevel = "h3" }: { project: Project; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const list = project.metiers.map((slug) => getMetier(slug)).filter((m) => !!m);
  return (
    <article className="flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beton-2">
        <Image src={project.image} alt={project.imageAlt} fill sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw" className="object-cover" />
      </div>
      <Heading className="text-heading mt-6">{project.title}</Heading>
      <p className="mt-1 text-encre-2">
        {buildingLabel[project.building]}, {project.place}, {project.year}
      </p>
      {project.facts.length ? (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-beton-3 pt-4 text-[0.95rem]">
          {project.facts.map((f) => (
            <div key={f.label}>
              <dt className="text-encre-2">{f.label}</dt>
              <dd className="font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="mt-4 text-encre-2">{project.summary}</p>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem]">
        <span className="sr-only">Métiers mobilisés : </span>
        {list.map((m) => (
          <Link key={m.slug} href={`/metiers/${m.slug}`} className="link-line">
            {m.name}
          </Link>
        ))}
      </p>
    </article>
  );
}
