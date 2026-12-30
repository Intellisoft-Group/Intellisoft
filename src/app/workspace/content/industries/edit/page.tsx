import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { CmsEditShell } from "@/components/workspace/cms/CmsEditShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { PortraitField } from "@/components/workspace/PortraitField";
import { StringListField } from "@/components/workspace/StringListField";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { emptyIndustry, industryPointLines, normalizeIndustries } from "@/lib/cms-modules";
import { listWorkspaceImages } from "@/lib/workspace-media";
import { saveIndustryAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function IndustryEditPage({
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
    getEditableContent("industries").then(normalizeIndustries),
    listWorkspaceImages(),
  ]);
  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.industries.length)) {
    redirect("/workspace/content/industries");
  }
  const item = isNew ? emptyIndustry() : doc.industries[index];

  return (
    <WorkspaceShell
      title={isNew ? "Add industry" : `Edit ${item.name || "industry"}`}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/industries"
          backLabel="Back to Industries"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <CmsEditShell
        subtitle={isNew ? "Add an industry page." : "Update industry content and publish."}
        error={sp.error === "1"}
        cancelHref="/workspace/content/industries"
        formAction={saveIndustryAction}
      >
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />
        <input type="hidden" name="id" value={item.id} />
        <div className="ws-profile-layout">
          <aside className="ws-profile-aside">
            <section className="ws-profile-card">
              <h2>Image</h2>
              <PortraitField name="portrait" defaultValue={item.image} items={media} />
            </section>
          </aside>
          <div className="ws-profile-main">
            <section className="ws-profile-card">
              <h2>Identity</h2>
              <label className="ws-label">
                Name
                <input name="name" type="text" required defaultValue={item.name} />
              </label>
              <label className="ws-label">
                Card summary
                <textarea name="summary" rows={2} defaultValue={item.summary} />
              </label>
              <label className="ws-label">
                Lead
                <textarea name="lead" rows={3} defaultValue={item.lead} />
              </label>
              <label className="ws-label">
                Meta description
                <textarea name="metaDescription" rows={2} defaultValue={item.metaDescription} />
              </label>
            </section>
            <section className="ws-profile-card">
              <h2>Industry page</h2>
              <StringListField name="overview" label="Overview paragraphs" defaultItems={item.overview.length ? item.overview : [""]} addLabel="Add paragraph" rows={3} />
              <StringListField name="audiences" label="Who this is for" defaultItems={item.audiences.length ? item.audiences : [""]} addLabel="Add audience" rows={1} />
              <StringListField
                name="capabilities"
                label="Capabilities (Title: description)"
                defaultItems={item.capabilities.length ? industryPointLines(item.capabilities) : [""]}
                addLabel="Add capability"
                rows={2}
              />
              <StringListField name="challenges" label="Challenges" defaultItems={item.challenges.length ? item.challenges : [""]} addLabel="Add challenge" rows={2} />
              <StringListField name="solutions" label="How we help" defaultItems={item.solutions.length ? item.solutions : [""]} addLabel="Add point" rows={2} />
              <StringListField
                name="approach"
                label="Delivery steps (Title: description)"
                defaultItems={item.approach.length ? industryPointLines(item.approach) : [""]}
                addLabel="Add step"
                rows={2}
              />
              <StringListField name="outcomes" label="Outcomes" defaultItems={item.outcomes.length ? item.outcomes : [""]} addLabel="Add outcome" rows={2} />
              <StringListField name="services" label="Related service slugs" defaultItems={item.services.length ? item.services : [""]} addLabel="Add service slug" rows={1} />
              <StringListField name="projects" label="Related project ids" defaultItems={item.projects.length ? item.projects : [""]} addLabel="Add project id" rows={1} />
              <StringListField name="focus" label="Focus" defaultItems={item.focus.length ? item.focus : [""]} addLabel="Add focus" rows={1} />
            </section>
          </div>
        </div>
      </CmsEditShell>
    </WorkspaceShell>
  );
}
