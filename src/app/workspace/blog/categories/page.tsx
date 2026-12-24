import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { TaxonomyManager } from "@/components/workspace/TaxonomyManager";
import { getDb, schema } from "@/db";
import { canManageContent, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function WorkspaceBlogCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageContent(user)) redirect("/workspace");
  const sp = await searchParams;
  const tab = sp.tab === "tags" ? "tags" : "categories";
  const db = getDb();
  const categories = db
    ? await db.select().from(schema.workspaceBlogCategories).orderBy(schema.workspaceBlogCategories.name)
    : [];
  const tags = db ? await db.select().from(schema.workspaceBlogTags).orderBy(schema.workspaceBlogTags.name) : [];

  return (
    <WorkspaceShell
      title="Categories & Tags"
      actions={
        <Link
          href={
            tab === "tags"
              ? "/workspace/blog/categories/edit?kind=tag&new=1"
              : "/workspace/blog/categories/edit?kind=category&new=1"
          }
          className="btn btn-primary"
        >
          {tab === "tags" ? "+ Add tag" : "+ Add category"}
        </Link>
      }
    >
      <TaxonomyManager
        tab={tab}
        categories={categories}
        tags={tags}
        saved={sp.saved === "1"}
      />
    </WorkspaceShell>
  );
}
