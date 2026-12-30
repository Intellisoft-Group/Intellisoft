import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { getDb, schema } from "@/db";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { saveTaxonomyAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function TaxonomyEditPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; id?: string; new?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");

  const sp = await searchParams;
  const kind = sp.kind === "tag" ? "tag" : "category";
  const isNew = sp.new === "1" || sp.id === undefined || sp.id === "new";
  const id = isNew ? 0 : Number(sp.id);
  const db = getDb();
  const listHref = `/workspace/blog/categories?tab=${kind === "tag" ? "tags" : "categories"}`;

  if (!db) {
    return (
      <WorkspaceShell title={isNew ? `Add ${kind}` : `Edit ${kind}`}>
        <p className="ws-muted">Database is not configured.</p>
      </WorkspaceShell>
    );
  }

  let item: { id: number; name: string; slug: string } | null = null;
  if (!isNew && Number.isInteger(id) && id > 0) {
    if (kind === "category") {
      item =
        (
          await db
            .select()
            .from(schema.workspaceBlogCategories)
            .where(eq(schema.workspaceBlogCategories.id, id))
            .limit(1)
        )[0] || null;
    } else {
      item =
        (
          await db
            .select()
            .from(schema.workspaceBlogTags)
            .where(eq(schema.workspaceBlogTags.id, id))
            .limit(1)
        )[0] || null;
    }
    if (!item) redirect(listHref);
  }

  const label = kind === "tag" ? "tag" : "category";
  const pageTitle = isNew ? `Add ${label}` : `Edit ${item?.name || label}`;
  const errorMsg =
    sp.error === "slug"
      ? "That slug is already in use."
      : sp.error === "1"
        ? "Name is required."
        : sp.error === "save"
          ? "The category or tag could not be saved. Try again."
          : null;

  return (
    <WorkspaceShell
      title={pageTitle}
      actions={
        <WorkspaceEditActions
          backHref={listHref}
          backLabel="Back to Categories & Tags"
          saveLabel="Save"
        />
      }
    >
      <form id="ws-edit-form" action={saveTaxonomyAction} className="ws-profile-page">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={isNew ? "new" : String(item!.id)} />

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            {isNew ? `Add a blog ${label}.` : `Update this ${label} and save.`}
          </p>
        </div>

        {errorMsg ? <div className="ws-alert ws-alert-error">{errorMsg}</div> : null}

        <section className="ws-profile-card">
          <h2>{kind === "tag" ? "Tag" : "Category"}</h2>
          <label className="ws-label">
            Name
            <input
              name="name"
              type="text"
              required
              defaultValue={item?.name || ""}
              placeholder={kind === "tag" ? "e.g. Cloud" : "e.g. Product updates"}
            />
          </label>
          <label className="ws-label">
            Slug
            <input
              name="slug"
              type="text"
              defaultValue={item?.slug || ""}
              placeholder="auto-from-name"
            />
          </label>
        </section>

        <div className="ws-profile-sticky">
          <Link href={listHref} className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Save
          </button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
