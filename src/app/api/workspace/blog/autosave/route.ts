import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { computeReadingTime, purifyBlogHtml, slugify } from "@/lib/blog";
import { saveBlogRevision } from "@/lib/blog-revisions";
import { normalizeBlogFaqs } from "@/lib/workspace-blog-fields";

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

  let slug = slugify(String(body.slug || "").trim() || title);
  if (id > 0) {
    const [current] = await db
      .select({
        status: schema.workspaceBlogPosts.status,
        slug: schema.workspaceBlogPosts.slug,
      })
      .from(schema.workspaceBlogPosts)
      .where(eq(schema.workspaceBlogPosts.id, id))
      .limit(1);
    // Public files change on explicit save. Keep a published URL stable during autosave
    // so a later save can still remove the previous public file.
    if (current?.status === "published" && current.slug) {
      slug = current.slug;
    }
  }
  const excerpt = String(body.excerpt || "").trim() || null;
  const bodyHtml = purifyBlogHtml(String(body.bodyHtml || ""));
  const seoTitle = String(body.seoTitle || "").trim() || null;
  const seoDescription = String(body.seoDescription || "").trim() || null;
  const coverPath = String(body.coverPath || "").trim() || null;
  const coverAlt = String(body.coverAlt || "").trim().slice(0, 255) || null;
  const faqs = normalizeBlogFaqs(body.faqs);
  const readingTimeMin = computeReadingTime(bodyHtml);

  const [slugOwner] = await db
    .select({ id: schema.workspaceBlogPosts.id })
    .from(schema.workspaceBlogPosts)
    .where(eq(schema.workspaceBlogPosts.slug, slug))
    .limit(1);
  if (slugOwner && slugOwner.id !== id) {
    return NextResponse.json({ ok: false, error: "That URL slug is already used by another post." }, { status: 409 });
  }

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
        coverAlt,
        faqs,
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
        coverAlt,
        faqs,
      })
      .returning({ id: schema.workspaceBlogPosts.id });
    postId = created.id;
  }

  await saveBlogRevision({
    postId,
    title,
    bodyHtml,
    snapshot: { title, slug, excerpt, bodyHtml, seoTitle, seoDescription, coverPath, coverAlt, faqs, autosave: true },
    userId: user!.id,
  });

  return NextResponse.json({ ok: true, id: postId, savedAt: new Date().toISOString() });
}
