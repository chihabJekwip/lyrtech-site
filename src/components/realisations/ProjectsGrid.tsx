"use client";

import { useState } from "react";
import { metiers, type MetierSlug, type Project } from "@/content/site";
import { ProjectCard } from "./ProjectCard";

export function ProjectsGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<MetierSlug | "tous">("tous");
  const visible = filter === "tous" ? projects : projects.filter((p) => p.metiers.includes(filter));
  const options: { id: MetierSlug | "tous"; label: string; color?: string }[] = [
    { id: "tous", label: "Tous les chantiers" },
    ...metiers.map((m) => ({ id: m.slug, label: m.name, color: m.color })),
  ];

  return (
    <div>
      <div role="group" aria-label="Filtrer par métier" className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = filter === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(o.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-md px-4 text-[0.95rem] font-medium ring-1 transition-colors ${
                on ? "bg-forest text-white ring-forest" : "bg-white/70 text-forest ring-forest/20 hover:bg-white"
              }`}
            >
              {o.color ? <span className="size-2 rounded-full" style={{ backgroundColor: o.color }} aria-hidden="true" /> : null}
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length} chantier{visible.length > 1 ? "s" : ""} affiché{visible.length > 1 ? "s" : ""}
      </p>
      {visible.length ? (
        <ul className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <li key={p.slug}>
              <ProjectCard project={p} headingLevel="h2" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-12 text-moss">Aucun chantier pour ce métier pour le moment. Choisissez un autre filtre.</p>
      )}
    </div>
  );
}
