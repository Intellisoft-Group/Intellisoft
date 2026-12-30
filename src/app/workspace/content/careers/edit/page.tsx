import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { CmsEditShell } from "@/components/workspace/cms/CmsEditShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { emptyOpening, normalizeCareers } from "@/lib/cms-modules";
import { saveOpeningAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function CareerOpeningEditPage({
  searchParams,
}: {
  searchParams: Promise<{ index?: string; new?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");
  const sp = await searchParams;
  const isNew = sp.new === "1" || sp.index === undefined || sp.index === "new";
  const index = isNew ? -1 : Number(sp.index);
  const doc = normalizeCareers(await getEditableContent("careers"));
  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.openings.length)) {
    redirect("/workspace/content/careers");
  }
  const item = isNew ? emptyOpening() : doc.openings[index];

  return (
    <WorkspaceShell
      title={isNew ? "Add opening" : `Edit ${item.title || "opening"}`}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/careers"
          backLabel="Back to Careers"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <CmsEditShell
        subtitle={isNew ? "Add a job opening." : "Update this opening and publish."}
        error={sp.error === "1"}
        cancelHref="/workspace/content/careers"
        formAction={saveOpeningAction}
      >
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />
        <input type="hidden" name="id" value={item.id} />
        <section className="ws-profile-card">
          <h2>Opening</h2>
          <label className="ws-label">
            Job title
            <input name="title" type="text" required defaultValue={item.title} />
          </label>
          <div className="ws-grid-2">
            <label className="ws-label">
              Type
              <select name="type" defaultValue={item.type || "Full-time"}>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </label>
            <label className="ws-label">
              Team
              <input name="team" type="text" defaultValue={item.team} placeholder="e.g. Engineering" />
            </label>
          </div>
        </section>
      </CmsEditShell>
    </WorkspaceShell>
  );
}
