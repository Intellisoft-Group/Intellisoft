import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { computeReadingTime, purifyBlogHtml, slugify } from "@/lib/blog";
import { saveBlogRevision } from "@/lib/blog-revisions";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ ok: false, error: "No database" }, { status: 503 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  const id = Number(body.id || 0);
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ ok: false, error: "Title required" }, { status: 422 });

  const slug = slugify(String(body.slug || "").trim() || title);
  const excerpt = String(body.excerpt || "").trim() || null;
  const bodyHtml = purifyBlogHtml(String(body.bodyHtml || ""));
  const seoTitle = String(body.seoTitle || "").trim() || null;
  const seoDescription = String(body.seoDescription || "").trim() || null;
  const coverPath = String(body.coverPath || "").trim() || null;
  const readingTimeMin = computeReadingTime(bodyHtml);

  let postId = id;
  if (id > 0) {
    await db
      .update(schema.workspaceBlogPosts)
      .set({
        title,
        slug,
        excerpt,
        bodyHtml,
        readingTimeMin,
        seoTitle,
        seoDescription,
        coverPath,
        updatedAt: new Date(),
      })
      .where(eq(schema.workspaceBlogPosts.id, id));
  } else {
    const [created] = await db
      .insert(schema.workspaceBlogPosts)
      .values({
        title,
        slug,
        excerpt,
        bodyHtml,
        readingTimeMin,
        status: "draft",
        authorId: user!.id,
        seoTitle,
        seoDescription,
        coverPath,
      })
      .returning({ id: schema.workspaceBlogPosts.id });
    postId = created.id;
  }

  await saveBlogRevision({
    postId,
    title,
    bodyHtml,
    snapshot: { title, slug, excerpt, bodyHtml, seoTitle, seoDescription, coverPath, autosave: true },
    userId: user!.id,
  });

  return NextResponse.json({ ok: true, id: postId, savedAt: new Date().toISOString() });
}
