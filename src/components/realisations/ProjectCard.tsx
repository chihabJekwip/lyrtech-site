import { getMetier, type Project } from "@/content/site";
import { ProjectArt } from "./ProjectArt";

export function ProjectCard({ project, headingLevel = "h3" }: { project: Project; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <article className="flex h-full flex-col">
      <ProjectArt building={project.building} metiers={project.metiers} className="aspect-[4/3] w-full rounded-lg" />
      <Heading className="mt-5 text-lg font-semibold">{project.title}</Heading>
      <p className="text-[0.95rem] text-moss">
        {project.building === "villa" ? "Villa" : "Bureaux et commerces"}, {project.place}, {project.year}
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.95rem]" aria-label="Métiers mobilisés">
        {project.metiers.map((slug) => {
          const m = getMetier(slug);
          if (!m) return null;
          return (
            <li key={slug} className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
              {m.name}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-moss">{project.summary}</p>
    </article>
  );
}
