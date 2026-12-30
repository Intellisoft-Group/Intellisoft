import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { CmsEditShell } from "@/components/workspace/cms/CmsEditShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent } from "@/lib/content";
import { normalizeTestimonials } from "@/lib/cms-modules";
import { saveTestimonialAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function TestimonialEditPage({
  searchParams,
}: {
  searchParams: Promise<{ index?: string; new?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");
  const sp = await searchParams;
  const isNew = sp.new === "1" || sp.index === undefined || sp.index === "new";
  const index = isNew ? -1 : Number(sp.index);
  const doc = normalizeTestimonials(await getEditableContent("testimonials"));
  if (!isNew && (!Number.isInteger(index) || index < 0 || index >= doc.testimonials.length)) {
    redirect("/workspace/content/testimonials");
  }
  const item = isNew ? { author: "", role: "", quote: "" } : doc.testimonials[index];

  return (
    <WorkspaceShell
      title={isNew ? "Add testimonial" : `Edit ${item.author || "testimonial"}`}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/content/testimonials"
          backLabel="Back to Testimonials"
          saveLabel="Save & Publish"
          withDraft
        />
      }
    >
      <CmsEditShell
        subtitle={isNew ? "Add a client quote for the site." : "Update this testimonial and publish."}
        error={sp.error === "1"}
        cancelHref="/workspace/content/testimonials"
        formAction={saveTestimonialAction}
      >
        <input type="hidden" name="index" value={isNew ? "new" : String(index)} />
        <section className="ws-profile-card">
          <h2>Testimonial</h2>
          <label className="ws-label">
            Author / company
            <input name="author" type="text" required defaultValue={item.author} />
          </label>
          <label className="ws-label">
            Role / label
            <input name="role" type="text" defaultValue={item.role} placeholder="e.g. Healthcare Partner" />
          </label>
          <label className="ws-label">
            Quote
            <textarea name="quote" rows={5} defaultValue={item.quote} required />
          </label>
        </section>
      </CmsEditShell>
    </WorkspaceShell>
  );
}
