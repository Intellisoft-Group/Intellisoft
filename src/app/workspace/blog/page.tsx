import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { importFileBlogPostsIntoWorkspace } from "@/lib/workspace-blog-import";
import { unsyncWorkspacePostFile } from "@/lib/workspace-blog-sync";

export const dynamic = "force-dynamic";

async function deletePostAction(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");
  const db = getDb();
  if (!db) return;
  const id = Number(formData.get("id"));
  const [row] = await db
    .select({ slug: schema.workspaceBlogPosts.slug })
    .from(schema.workspaceBlogPosts)
    .where(eq(schema.workspaceBlogPosts.id, id))
    .limit(1);
  await db.delete(schema.workspaceBlogPosts).where(eq(schema.workspaceBlogPosts.id, id));
  if (row?.slug) await unsyncWorkspacePostFile(row.slug);
  revalidatePath("/workspace/blog");
  revalidatePath("/blog");
}

export default async function WorkspaceBlogListPage() {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");
  const db = getDb();
  if (db) await importFileBlogPostsIntoWorkspace();
  const posts = db
    ? await db
        .select({
          id: schema.workspaceBlogPosts.id,
          title: schema.workspaceBlogPosts.title,
          slug: schema.workspaceBlogPosts.slug,
          status: schema.workspaceBlogPosts.status,
          isFeatured: schema.workspaceBlogPosts.isFeatured,
          publishedAt: schema.workspaceBlogPosts.publishedAt,
          updatedAt: schema.workspaceBlogPosts.updatedAt,
        })
        .from(schema.workspaceBlogPosts)
        .orderBy(desc(schema.workspaceBlogPosts.updatedAt))
    : [];

  return (
    <WorkspaceShell
      title="Blog Posts"
      actions={
        <Link href="/workspace/blog/edit" className="btn btn-primary">
          + Add post
        </Link>
      }
    >
      <div className="ws-panel">
        {posts.length === 0 ? (
          <p className="ws-empty">No blog posts yet. Create one to publish to the live site.</p>
        ) : (
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th className="ws-col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="ws-people-name">{p.title}</div>
                      {p.isFeatured ? <span className="ws-featured-note">Featured</span> : null}
                      <div className="ws-muted">/blog/{p.slug}/</div>
                    </td>
                    <td>
                      {(() => {
                        if (p.status === "draft") return <span className="ws-badge ws-badge-draft">Draft</span>;
                        const t = p.publishedAt ? new Date(p.publishedAt).getTime() : 0;
                        if (t > Date.now()) return <span className="ws-badge ws-badge-scheduled">Scheduled</span>;
                        return <span className="ws-badge ws-badge-published">Published</span>;
                      })()}
                    </td>
                    <td>{new Date(p.updatedAt).toLocaleString()}</td>
                    <td className="ws-col-actions">
                      <div className="ws-people-actions">
                        <Link href={`/workspace/blog/edit?id=${p.id}`} className="btn btn-secondary">
                          Edit
                        </Link>
                        <form action={deletePostAction}>
                          <input type="hidden" name="id" value={p.id} />
                          <button type="submit" className="ws-link-btn">
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
