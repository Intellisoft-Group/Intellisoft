import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { ProjectsGrid } from "@/components/public/ProjectModal";
import { absUrl, getContent } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects | Intellisoft",
  description: "Selected Intellisoft case studies across software, web, cloud and digital products.",
  alternates: { canonical: absUrl("projects") },
};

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
    <main>
      <PageHero
        title="Projects"
        lead="Selected engagements showcasing how Intellisoft designs and delivers digital products for real clients."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Projects" },
        ]}
      />
      <section className="section">
        <div className="container">
          <ProjectsGrid projects={projects} />
        </div>
      </section>
    </main>
  );
}
