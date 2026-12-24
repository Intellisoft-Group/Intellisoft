import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export async function saveBlogRevision(opts: {
  postId: number;
  title: string;
  bodyHtml: string;
  snapshot: Record<string, unknown>;
  userId: number | null;
}): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await db.insert(schema.workspaceBlogRevisions).values({
      postId: opts.postId,
      title: opts.title.slice(0, 255),
      bodyHtml: opts.bodyHtml,
      snapshotJson: JSON.stringify(opts.snapshot),
      createdBy: opts.userId,
    });

    // Keep last 30 revisions per post
    const rows = await db
      .select({ id: schema.workspaceBlogRevisions.id })
      .from(schema.workspaceBlogRevisions)
      .where(eq(schema.workspaceBlogRevisions.postId, opts.postId))
      .orderBy(desc(schema.workspaceBlogRevisions.createdAt));
    const drop = rows.slice(30).map((r) => r.id);
    for (const id of drop) {
      await db.delete(schema.workspaceBlogRevisions).where(eq(schema.workspaceBlogRevisions.id, id));
    }
  } catch {
    // Table may not exist until db:push — ignore quietly
  }
}

export async function listBlogRevisions(postId: number, limit = 20) {
  const db = getDb();
  if (!db) return [];
  try {
    return await db
      .select({
        id: schema.workspaceBlogRevisions.id,
        title: schema.workspaceBlogRevisions.title,
        createdAt: schema.workspaceBlogRevisions.createdAt,
        createdBy: schema.workspaceBlogRevisions.createdBy,
      })
      .from(schema.workspaceBlogRevisions)
      .where(eq(schema.workspaceBlogRevisions.postId, postId))
      .orderBy(desc(schema.workspaceBlogRevisions.createdAt))
      .limit(limit);
  } catch {
    return [];
  }
}

export async function getBlogRevision(id: number) {
  const db = getDb();
  if (!db) return null;
  try {
    const [row] = await db
      .select()
      .from(schema.workspaceBlogRevisions)
      .where(eq(schema.workspaceBlogRevisions.id, id))
      .limit(1);
    return row || null;
  } catch {
    return null;
  }
}
