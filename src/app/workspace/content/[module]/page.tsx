import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { CareersManager } from "@/components/workspace/cms/CareersManager";
import { IndustriesManager } from "@/components/workspace/cms/IndustriesManager";
import { ProjectsManager } from "@/components/workspace/cms/ProjectsManager";
import { TestimonialsManager } from "@/components/workspace/cms/TestimonialsManager";
import { LeadershipManager } from "@/components/workspace/LeadershipManager";
import { TeamManager } from "@/components/workspace/TeamManager";
import { canManageContent, getSessionUser } from "@/lib/auth";
import {
  normalizeCareers,
  normalizeIndustries,
  normalizeProjects,
  normalizeTestimonials,
} from "@/lib/cms-modules";
import { getEditableContent } from "@/lib/content";
import { CONTENT_MODULES, type ContentModuleKey } from "@/lib/modules";
import { normalizeLeadership, normalizeTeam } from "@/lib/people-content";

export const dynamic = "force-dynamic";

export default async function ContentEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");
  const { module: mod } = await params;
  const sp = await searchParams;
  if (!(mod in CONTENT_MODULES)) notFound();
  const moduleKey = mod as ContentModuleKey;

  if (moduleKey === "leadership") {
    const doc = normalizeLeadership(await getEditableContent("leadership"));
    return (
      <WorkspaceShell
        title="Leadership"
        actions={
          <Link href="/workspace/content/leadership/edit?new=1" className="btn btn-primary">
            + Add leader
          </Link>
        }
      >
        <LeadershipManager doc={doc} saved={sp.saved === "1"} />
      </WorkspaceShell>
    );
  }

  if (moduleKey === "team") {
    const doc = normalizeTeam(await getEditableContent("team"));
    return (
      <WorkspaceShell
        title="Team"
        actions={
          <Link href="/workspace/content/team/edit?new=1" className="btn btn-primary">
            + Add member
          </Link>
        }
      >
        <TeamManager doc={doc} saved={sp.saved === "1"} />
      </WorkspaceShell>
    );
  }

  if (moduleKey === "testimonials") {
    const doc = normalizeTestimonials(await getEditableContent("testimonials"));
    return (
      <WorkspaceShell
        title="Testimonials"
        actions={
          <Link href="/workspace/content/testimonials/edit?new=1" className="btn btn-primary">
            + Add testimonial
          </Link>
        }
      >
        <TestimonialsManager items={doc.testimonials} saved={sp.saved === "1"} />
      </WorkspaceShell>
    );
  }

  if (moduleKey === "projects") {
    const doc = normalizeProjects(await getEditableContent("projects"));
    return (
      <WorkspaceShell
        title="Projects"
        actions={
          <Link href="/workspace/content/projects/edit?new=1" className="btn btn-primary">
            + Add project
          </Link>
        }
      >
        <ProjectsManager items={doc.projects} saved={sp.saved === "1"} />
      </WorkspaceShell>
    );
  }

  if (moduleKey === "industries") {
    const doc = normalizeIndustries(await getEditableContent("industries"));
    return (
      <WorkspaceShell
        title="Industries"
        actions={
          <Link href="/workspace/content/industries/edit?new=1" className="btn btn-primary">
            + Add industry
          </Link>
        }
      >
        <IndustriesManager items={doc.industries} saved={sp.saved === "1"} />
      </WorkspaceShell>
    );
  }

  if (moduleKey === "careers") {
    const doc = normalizeCareers(await getEditableContent("careers"));
    return (
      <WorkspaceShell
        title="Careers"
        actions={
          <Link href="/workspace/content/careers/edit?new=1" className="btn btn-primary">
            + Add opening
          </Link>
        }
      >
        <CareersManager
          intro={doc.intro}
          openings={doc.openings}
          saved={sp.saved === "1"}
        />
      </WorkspaceShell>
    );
  }

  notFound();
}
