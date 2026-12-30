import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { ProjectsGrid } from "@/components/public/ProjectModal";
import { absUrl, getContent } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Projects | Intellisoft",
  description:
    "Selected Intellisoft case studies covering corporate websites, publishing platforms and mobile applications delivered for client organisations.",
  url: absUrl("projects"),
});

export default async function ProjectsPage() {
  const doc = await getContent<{
    projects?: {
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
    }[];
  }>("projects");
  const projects = doc.projects || [];

  return (
    <main data-page="projects">
      <PageHero
        title="Selected client projects"
        lead="Case studies of websites, platforms and applications delivered for client organisations."
      />
      <section className="section">
        <div className="container">
          <ProjectsGrid projects={projects} />
        </div>
      </section>
    </main>
  );
}
