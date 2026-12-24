import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

type Project = {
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
  architecture?: string;
  features?: string[];
  deliverables?: string[];
};

async function loadProjects() {
  const doc = await getContent<{ projects?: Project[] }>("projects");
  return doc.projects || [];
}

export async function generateStaticParams() {
  const projects = await loadProjects();
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const project = (await loadProjects()).find((p) => p.id === id);
  if (!project) return { title: "Case Study | Intellisoft" };
  return {
    title: `${project.brand} Case Study | Intellisoft`,
    description: project.summary,
    alternates: { canonical: absUrl(`projects/${id}`) },
  };
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = (await loadProjects()).find((p) => p.id === id);
  if (!project) notFound();

  return (
    <main data-page="project-detail">
      <PageHero
        title={project.brand}
        lead={project.title}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Projects", href: "/projects" },
          { label: project.brand },
        ]}
      />

      <section className="section project-case">
        <div className="container">
          <div className="project-case-layout">
            <div className="project-case-main">
              {project.image ? (
                <figure className="project-case-media">
                  <img src={mediaUrl(project.image)} alt={project.brand} loading="eager" />
                </figure>
              ) : null}
              <div className="eyebrow">{project.industry}</div>
              <p className="project-case-summary">{project.summary}</p>

              {project.outcome ? (
                <div className="project-case-block">
                  <h2>Outcome</h2>
                  <p>{project.outcome}</p>
                </div>
              ) : null}

              {project.architecture ? (
                <div className="project-case-block">
                  <h2>Architecture</h2>
                  <p>{project.architecture}</p>
                </div>
              ) : null}

              {project.features?.length ? (
                <div className="project-case-block">
                  <h2>Features</h2>
                  <ul>
                    {project.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <aside className="project-case-aside" aria-label="Project snapshot">
              <div className="project-case-aside-sticky">
                <p className="project-case-aside-label">Project snapshot</p>

                <div className="project-case-aside-block">
                  <h2>Industry</h2>
                  <p>{project.industry}</p>
                </div>

                {project.stack?.length ? (
                  <div className="project-case-aside-block">
                    <h2>Technology stack</h2>
                    <div className="service-tech-grid">
                      {project.stack.map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {project.deliverables?.length ? (
                  <div className="project-case-aside-block">
                    <h2>Deliverables</h2>
                    <ul>
                      {project.deliverables.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="project-case-aside-cta">
                  <p className="project-case-aside-prompt">Want something similar?</p>
                  <div className="project-case-actions">
                    {project.website ? (
                      <a
                        className="btn btn-secondary"
                        href={project.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Visit website
                      </a>
                    ) : null}
                    <Link className="btn btn-primary" href="/enquiry">
                      Start a similar project
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
