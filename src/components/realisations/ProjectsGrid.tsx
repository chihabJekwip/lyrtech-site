"use client";

import { useState } from "react";
import { metiers, type MetierSlug, type Project } from "@/content/site";
import { ProjectCard } from "./ProjectCard";

export function ProjectsGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<MetierSlug | "tous">("tous");
  const visible = filter === "tous" ? projects : projects.filter((p) => p.metiers.includes(filter));
  const options: { id: MetierSlug | "tous"; label: string }[] = [
    { id: "tous", label: "Tous les chantiers" },
    ...metiers.map((m) => ({ id: m.slug, label: m.name })),
  ];

  return (
    <div>
      <div role="group" aria-label="Filtrer par métier" className="flex flex-wrap gap-x-8 gap-y-2 border-b border-beton-3">
        {options.map((o) => {
          const on = filter === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(o.id)}
              className={`-mb-px border-b-2 pb-3 pt-1 text-[0.975rem] font-medium transition-colors ${
                on ? "border-vert text-encre" : "border-transparent text-encre-2 hover:text-encre"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length} chantier{visible.length > 1 ? "s" : ""} affiché{visible.length > 1 ? "s" : ""}
      </p>
      {visible.length ? (
        <ul className="mt-14 grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <li key={p.slug}>
              <ProjectCard project={p} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-14 text-encre-2">Aucun chantier pour ce métier pour le moment. Choisissez un autre filtre.</p>
      )}
    </div>
  );
}
