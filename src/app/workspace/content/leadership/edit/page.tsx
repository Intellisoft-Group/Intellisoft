import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { PortraitField } from "@/components/workspace/PortraitField";
import { StringListField } from "@/components/workspace/StringListField";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { emptyLeader, normalizeLeadership } from "@/lib/people-content";
import { listWorkspaceImages } from "@/lib/workspace-media";
import { saveLeaderAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function LeadershipEditPage({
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
    getEditableContent("leadership").then(normalizeLeadership),
    listWorkspaceImages(),
  ]);

  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.leaders.length)) {
    redirect("/workspace/content/leadership");
  }

  const leader = isNew ? emptyLeader() : doc.leaders[index];
  const pageTitle = isNew ? "Add leader" : `Edit ${leader.name || "leader"}`;

  return (
    <WorkspaceShell
      title={pageTitle}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/leadership"
          backLabel="Back to Leadership"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <form id="ws-edit-form" action={saveLeaderAction} className="ws-profile-page">
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />
        <input type="hidden" name="slug" value={leader.slug} />

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            {isNew ? "Create a leadership profile for the live site." : "Update profile details and publish when ready."}
          </p>
        </div>

        {sp.error ? <div className="ws-alert ws-alert-error">Name is required.</div> : null}

        <div className="ws-profile-layout">
          <aside className="ws-profile-aside">
            <section className="ws-profile-card">
              <h2>Profile photo</h2>
              <PortraitField defaultValue={leader.portrait} items={media} />
            </section>
          </aside>

          <div className="ws-profile-main">
            <section className="ws-profile-card">
              <h2>Identity</h2>
              <label className="ws-label">
                Full name
                <input name="name" type="text" required defaultValue={leader.name} placeholder="Full name" />
              </label>
              <div className="ws-grid-2">
                <label className="ws-label">
                  Job title
                  <input
                    name="title"
                    type="text"
                    defaultValue={leader.title}
                    placeholder="e.g. Chief Executive Officer"
                  />
                </label>
                <label className="ws-label">
                  Initials
                  <input
                    name="initials"
                    type="text"
                    defaultValue={leader.initials}
                    maxLength={4}
                    placeholder="Auto from name"
                  />
                </label>
              </div>
            </section>

            <section className="ws-profile-card">
              <h2>Summary</h2>
              <label className="ws-label">
                Short summary
                <textarea
                  name="summary"
                  rows={4}
                  defaultValue={leader.summary}
                  placeholder="One or two sentences introducing this leader"
                />
              </label>
            </section>

            <section className="ws-profile-card">
              <h2>Biography</h2>
              <StringListField
                name="paragraphs"
                label="Paragraphs"
                defaultItems={leader.paragraphs.length ? leader.paragraphs : [""]}
                addLabel="Add paragraph"
                rows={4}
              />
            </section>

            <section className="ws-profile-card">
              <h2>Focus areas</h2>
              <StringListField
                name="focus"
                label="Areas of focus"
                defaultItems={leader.focus.length ? leader.focus : [""]}
                addLabel="Add focus area"
                rows={2}
              />
            </section>
          </div>
        </div>

        <div className="ws-profile-sticky">
          <button type="submit" name="action" value="draft" className="ws-quiet-link">
            Save draft
          </button>
          <Link href="/workspace/content/leadership" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" name="action" value="publish" className="btn btn-primary">
            Save &amp; Publish
          </button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
