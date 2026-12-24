import Link from "next/link";
import { mediaUrl } from "@/lib/public-media";

export type ProjectCard = {
  id: string;
  brand: string;
  title: string;
  industry: string;
  website?: string;
  summary: string;
  outcome?: string;
  tags?: string[];
  image?: string;
  stack?: string[];
  features?: string[];
};

export function ProjectsGrid({ projects }: { projects: ProjectCard[] }) {
  return (
    <div className="card-grid card-grid-projects">
      {projects.map((p) => (
        <article className="story-card project-card" key={p.id}>
          <Link className="project-card-link" href={`/projects/${p.id}`}>
            <div
              className={`story-card-media${p.image ? " has-image" : ""}`}
              style={p.image ? { backgroundImage: `url('${mediaUrl(p.image)}')` } : undefined}
            >
              <span className="story-card-tag">{p.industry}</span>
            </div>
            <div className="story-card-body project-card-body-compact">
              <h3>{p.brand}</h3>
              {p.title ? <p className="project-card-teaser">{p.title}</p> : null}
              <span className="project-card-cta">
                Case study
                <span className="project-card-arrow" aria-hidden="true">
                  ⟶
                </span>
              </span>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
}
