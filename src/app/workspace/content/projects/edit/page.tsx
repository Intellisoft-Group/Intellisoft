import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { CmsEditShell } from "@/components/workspace/cms/CmsEditShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { PortraitField } from "@/components/workspace/PortraitField";
import { StringListField } from "@/components/workspace/StringListField";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { emptyProject, normalizeProjects } from "@/lib/cms-modules";
import { listWorkspaceImages } from "@/lib/workspace-media";
import { saveProjectAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function ProjectEditPage({
  searchParams,
}: {
  searchParams: Promise<{ index?: string; new?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");
  const sp = await searchParams;
  const isNew = sp.new === "1" || sp.index === undefined || sp.index === "new";
  const index = isNew ? -1 : Number(sp.index);
  const [doc, media] = await Promise.all([
    getEditableContent("projects").then(normalizeProjects),
    listWorkspaceImages(),
  ]);
  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.projects.length)) {
    redirect("/workspace/content/projects");
  }
  const item = isNew ? emptyProject() : doc.projects[index];

  return (
    <WorkspaceShell
      title={isNew ? "Add project" : `Edit ${item.title || "project"}`}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/projects"
          backLabel="Back to Projects"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <CmsEditShell
        subtitle={isNew ? "Add a case study for the Projects page." : "Update project details and publish."}
        error={sp.error === "1"}
        cancelHref="/workspace/content/projects"
        formAction={saveProjectAction}
      >
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />
        <input type="hidden" name="id" value={item.id} />

        <div className="ws-profile-layout">
          <aside className="ws-profile-aside">
            <section className="ws-profile-card">
              <h2>Cover image</h2>
              <PortraitField name="portrait" defaultValue={item.image} items={media} />
            </section>
          </aside>
          <div className="ws-profile-main">
            <section className="ws-profile-card">
              <h2>Identity</h2>
              <label className="ws-label">
                Title
                <input name="title" type="text" required defaultValue={item.title} />
              </label>
              <div className="ws-grid-2">
                <label className="ws-label">
                  Brand
                  <input name="brand" type="text" defaultValue={item.brand} />
                </label>
                <label className="ws-label">
                  Industry
                  <input name="industry" type="text" defaultValue={item.industry} />
                </label>
              </div>
              <label className="ws-label">
                Website
                <input name="website" type="url" defaultValue={item.website} placeholder="https://" />
              </label>
              <label className="ws-check">
                <input name="featured" type="checkbox" defaultChecked={item.featured} />
                Featured project
              </label>
            </section>
            <section className="ws-profile-card">
              <h2>Summary</h2>
              <label className="ws-label">
                Summary
                <textarea name="summary" rows={4} defaultValue={item.summary} />
              </label>
              <label className="ws-label">
                Outcome
                <textarea name="outcome" rows={2} defaultValue={item.outcome} />
              </label>
              <label className="ws-label">
                Architecture
                <textarea name="architecture" rows={4} defaultValue={item.architecture} />
              </label>
            </section>
            <section className="ws-profile-card">
              <h2>Details</h2>
              <StringListField name="tags" label="Tags" defaultItems={item.tags.length ? item.tags : [""]} addLabel="Add tag" rows={1} />
              <StringListField name="stack" label="Stack" defaultItems={item.stack.length ? item.stack : [""]} addLabel="Add tech" rows={1} />
              <StringListField name="features" label="Features" defaultItems={item.features.length ? item.features : [""]} addLabel="Add feature" rows={2} />
              <StringListField name="deliverables" label="Deliverables" defaultItems={item.deliverables.length ? item.deliverables : [""]} addLabel="Add deliverable" rows={1} />
            </section>
          </div>
        </div>
      </CmsEditShell>
    </WorkspaceShell>
  );
}
