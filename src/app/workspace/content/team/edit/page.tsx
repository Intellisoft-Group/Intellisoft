import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { PortraitField } from "@/components/workspace/PortraitField";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { emptyTeamMember, normalizeTeam } from "@/lib/people-content";
import { listWorkspaceImages } from "@/lib/workspace-media";
import { saveTeamMemberAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function TeamEditPage({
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
    getEditableContent("team").then(normalizeTeam),
    listWorkspaceImages(),
  ]);

  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.members.length)) {
    redirect("/workspace/content/team");
  }

  const member = isNew ? emptyTeamMember() : doc.members[index];
  const pageTitle = isNew ? "Add team member" : `Edit ${member.name || "member"}`;

  return (
    <WorkspaceShell
      title={pageTitle}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/team"
          backLabel="Back to Team"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <form id="ws-edit-form" action={saveTeamMemberAction} className="ws-profile-page">
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            {isNew ? "Add a team member for the live Team page." : "Update profile details and publish when ready."}
          </p>
        </div>

        {sp.error ? <div className="ws-alert ws-alert-error">Name is required.</div> : null}

        <div className="ws-profile-layout">
          <aside className="ws-profile-aside">
            <section className="ws-profile-card">
              <h2>Profile photo</h2>
              <PortraitField defaultValue={member.portrait} items={media} />
            </section>
          </aside>

          <div className="ws-profile-main">
            <section className="ws-profile-card">
              <h2>Identity</h2>
              <label className="ws-label">
                Full name
                <input name="name" type="text" required defaultValue={member.name} placeholder="e.g. Priya Sharma" />
              </label>
              <div className="ws-grid-2">
                <label className="ws-label">
                  Job title
                  <input name="title" type="text" defaultValue={member.title} placeholder="e.g. Senior Engineer" />
                </label>
                <label className="ws-label">
                  Department
                  <input
                    name="department"
                    type="text"
                    defaultValue={member.department}
                    placeholder="e.g. Engineering"
                  />
                </label>
              </div>
              <label className="ws-label">
                Initials
                <input
                  name="initials"
                  type="text"
                  defaultValue={member.initials}
                  maxLength={4}
                  placeholder="Auto from name"
                />
              </label>
            </section>

            <section className="ws-profile-card">
              <h2>About</h2>
              <label className="ws-label">
                Short bio
                <textarea
                  name="summary"
                  rows={4}
                  defaultValue={member.summary}
                  placeholder="Optional short description shown with the profile"
                />
              </label>
            </section>
          </div>
        </div>

        <div className="ws-profile-sticky">
          <button type="submit" name="action" value="draft" className="ws-quiet-link">
            Save draft
          </button>
          <Link href="/workspace/content/team" className="btn btn-secondary">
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
