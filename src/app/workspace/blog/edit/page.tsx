import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { BlogEditorForm } from "@/components/workspace/BlogEditorForm";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { computeReadingTime, purifyBlogHtml, slugify } from "@/lib/blog";
import { saveBlogRevision } from "@/lib/blog-revisions";
import { faqsFromForm, normalizeBlogFaqs, readBlogPostFileExtras } from "@/lib/workspace-blog-fields";
import { rebuildBlogIndexFromFiles, removeBlogPostFile, syncWorkspacePostToFiles } from "@/lib/workspace-blog-sync";

export const dynamic = "force-dynamic";

async function savePostAction(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");
  const db = getDb();
  if (!db) redirect("/workspace/blog");

  const id = Number(formData.get("id") || 0);
  const title = String(formData.get("title") || "").trim();
  if (!title) redirect("/workspace/blog/edit");
  const slugInput = String(formData.get("slug") || "").trim();
  const slug = slugify(slugInput || title);
  const excerpt = String(formData.get("excerpt") || "").trim() || null;
  const bodyHtml = purifyBlogHtml(String(formData.get("body_html") || ""));
  const statusRaw = String(formData.get("status") || "draft");
  const isFeatured = formData.get("is_featured") === "on";
  const categoryId = Number(formData.get("category_id") || 0) || null;
  const seoTitle = String(formData.get("seo_title") || "").trim() || null;
  const seoDescription = String(formData.get("seo_description") || "").trim() || null;
  const coverPath = String(formData.get("cover_path") || "").trim() || null;
  const coverAlt = String(formData.get("cover_alt") || "").trim().slice(0, 255) || null;
  const coverMediaId = Number(formData.get("cover_media_id") || 0) || null;
  const faqs = faqsFromForm(formData);
  const pubInput = String(formData.get("published_at") || "").trim();
  // "scheduled" is stored as published + future publishedAt (public site already filters by date)
  const status = statusRaw === "draft" ? "draft" : "published";
  if (statusRaw !== "draft" && !categoryId) {
    redirect(id > 0 ? `/workspace/blog/edit?id=${id}&error=category` : "/workspace/blog/edit?error=category");
  }
  let publishedAt: Date | null = pubInput ? new Date(pubInput) : null;
  if (statusRaw === "published" && !publishedAt) publishedAt = new Date();
  if (statusRaw === "scheduled" && !publishedAt) {
    publishedAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
  const readingTimeMin = computeReadingTime(bodyHtml);
  const tagIds = formData
    .getAll("tag_ids")
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n > 0);

  let previousSlug = "";
  if (id > 0) {
    const [current] = await db
      .select({ slug: schema.workspaceBlogPosts.slug })
      .from(schema.workspaceBlogPosts)
      .where(eq(schema.workspaceBlogPosts.id, id))
      .limit(1);
    previousSlug = current?.slug || "";
  }
  const [slugOwner] = await db
    .select({ id: schema.workspaceBlogPosts.id })
    .from(schema.workspaceBlogPosts)
    .where(eq(schema.workspaceBlogPosts.slug, slug))
    .limit(1);
  if (slugOwner && slugOwner.id !== id) {
    redirect(id > 0 ? `/workspace/blog/edit?id=${id}&error=slug` : "/workspace/blog/edit?error=slug");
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
        status,
        isFeatured,
        categoryId,
        seoTitle,
        seoDescription,
        coverPath,
        coverAlt,
        coverMediaId,
        faqs,
        publishedAt,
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
        status,
        isFeatured,
        categoryId,
        authorId: user!.id,
        seoTitle,
        seoDescription,
        coverPath,
        coverAlt,
        coverMediaId,
        faqs,
        publishedAt,
      })
      .returning({ id: schema.workspaceBlogPosts.id });
    postId = created.id;
  }

  await db.delete(schema.workspaceBlogPostTags).where(eq(schema.workspaceBlogPostTags.postId, postId));
  if (tagIds.length) {
    await db.insert(schema.workspaceBlogPostTags).values(tagIds.map((tagId) => ({ postId, tagId })));
  }

  await saveBlogRevision({
    postId,
    title,
    bodyHtml,
    snapshot: {
      title,
      slug,
      excerpt,
      bodyHtml,
      status,
      statusRaw,
      seoTitle,
      seoDescription,
      coverPath,
      coverAlt,
      faqs,
      categoryId,
      tagIds,
      publishedAt: publishedAt?.toISOString() || null,
    },
    userId: user!.id,
  });

  await syncWorkspacePostToFiles(postId);
  if (previousSlug && previousSlug !== slug) {
    removeBlogPostFile(previousSlug);
    rebuildBlogIndexFromFiles();
  }

  revalidatePath("/workspace/blog");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  if (previousSlug && previousSlug !== slug) revalidatePath(`/blog/${previousSlug}`);
  redirect("/workspace/blog");
}

export default async function WorkspaceBlogEditPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");

  const sp = await searchParams;
  const id = Number(sp.id || 0);
  const categoryError = sp.error === "category";
  const slugError = sp.error === "slug";
  const db = getDb();
  if (!db) {
    return (
      <WorkspaceShell title="Add New Blog Post">
        <p className="ws-muted">Database is not configured. Set DATABASE_URL to manage posts.</p>
      </WorkspaceShell>
    );
  }

  const categories = await db.select().from(schema.workspaceBlogCategories).orderBy(schema.workspaceBlogCategories.name);
  const tags = await db.select().from(schema.workspaceBlogTags).orderBy(schema.workspaceBlogTags.name);
  const media = await db
    .select({
      id: schema.workspaceMediaAssets.id,
      relativePath: schema.workspaceMediaAssets.relativePath,
      originalName: schema.workspaceMediaAssets.originalName,
      mimeType: schema.workspaceMediaAssets.mimeType,
    })
    .from(schema.workspaceMediaAssets)
    .orderBy(desc(schema.workspaceMediaAssets.createdAt))
    .limit(48);

  const post =
    id > 0
      ? (await db.select().from(schema.workspaceBlogPosts).where(eq(schema.workspaceBlogPosts.id, id)).limit(1))[0] ||
        null
      : null;

  const selectedTagIds =
    post && id > 0
      ? (
          await db
            .select({ tagId: schema.workspaceBlogPostTags.tagId })
            .from(schema.workspaceBlogPostTags)
            .where(eq(schema.workspaceBlogPostTags.postId, id))
        ).map((r) => r.tagId)
      : [];

  const fileExtras = post ? readBlogPostFileExtras(post.slug) : { faqs: [], coverAlt: "" };
  const faqs = post ? (normalizeBlogFaqs(post.faqs).length ? normalizeBlogFaqs(post.faqs) : fileExtras.faqs) : [];
  const coverAlt = post?.coverAlt || fileExtras.coverAlt || "";
  const pubVal = post?.publishedAt ? new Date(post.publishedAt).toISOString().slice(0, 16) : "";

  const authorId = post?.authorId || (!post ? user!.id : 0);
  const authorRow =
    authorId > 0
      ? (
          await db
            .select({
              id: schema.workspaceUsers.id,
              name: schema.workspaceUsers.name,
              profileSlug: schema.workspaceUsers.profileSlug,
            })
            .from(schema.workspaceUsers)
            .where(eq(schema.workspaceUsers.id, authorId))
            .limit(1)
        )[0] || null
      : null;
  const authorName = authorRow?.name || "Intellisoft Team";
  const authorNote = authorRow
    ? "This writer appears on the live post. Editing the post does not change the writer."
    : "This post is not linked to a writer profile.";
  const authorProfileHref =
    authorRow && (authorRow.id === user!.id || user!.role === "admin" || user!.role === "super_admin")
      ? authorRow.id === user!.id
        ? "/workspace/profile"
        : `/workspace/profile?id=${authorRow.id}`
      : undefined;

  return (
    <WorkspaceShell
      title={post ? "Edit Blog Post" : "Add New Blog Post"}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/blog"
          backLabel="Back to Blog Posts"
          formId="ws-post-form"
          saveLabel="Save post"
        />
      }
    >
      {categoryError ? (
        <p className="ws-post-error">Choose a category before publishing or scheduling this post.</p>
      ) : null}
      {slugError ? (
        <p className="ws-post-error">That URL slug is already used by another post.</p>
      ) : null}
      <BlogEditorForm
        action={savePostAction}
        post={
          post
            ? {
                id: post.id,
                title: post.title,
                slug: post.slug,
                excerpt: post.excerpt,
                bodyHtml: post.bodyHtml,
                status: post.status,
                isFeatured: post.isFeatured,
                categoryId: post.categoryId,
                seoTitle: post.seoTitle,
                seoDescription: post.seoDescription,
                coverPath: post.coverPath,
                coverAlt,
                coverMediaId: post.coverMediaId,
                faqs,
                publishedAt: pubVal,
              }
            : null
        }
        categories={categories}
        tags={tags}
        selectedTagIds={selectedTagIds}
        media={media}
        authorName={authorName}
        authorNote={authorNote}
        authorProfileHref={authorProfileHref}
      />
    </WorkspaceShell>
  );
}
