import Image from "next/image";
import { getMetier, type Project } from "@/content/site";

export function ProjectCard({ project, headingLevel = "h3" }: { project: Project; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const names = project.metiers.map((slug) => getMetier(slug)?.name).filter(Boolean);
  return (
    <article className="flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beton-2">
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"
          className="object-cover"
        />
      </div>
      <Heading className="text-heading mt-6">{project.title}</Heading>
      <p className="mt-1 text-encre-2">
        {project.building === "villa" ? "Villa" : "Bureaux et commerces"}, {project.place}, {project.year}
      </p>
      <p className="mt-4 border-t border-beton-3 pt-4 text-[0.95rem]">
        <span className="sr-only">Métiers mobilisés : </span>
        {names.join(", ")}
      </p>
      <p className="mt-2 text-encre-2">{project.summary}</p>
    </article>
  );
}
