import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { slugify } from "@/lib/blog";
import { normalizeBlogFaqs, type BlogFaq } from "@/lib/workspace-blog-fields";
import { getSetting } from "@/lib/workspace-settings";
import { safeAuthorPhoto, safeAuthorSlug } from "@/lib/blog-authors";
import { publishWriterPublicProfile } from "@/lib/workspace-blog-authors";

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, "content", "blog", "posts");
const INDEX_PATH = path.join(ROOT, "content", "blog", "index.json");

type SyncPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  bodyHtml: string;
  readingTimeMin: number;
  status: "draft" | "published";
  seoTitle: string | null;
  seoDescription: string | null;
  coverPath: string | null;
  coverAlt?: string | null;
  faqs?: BlogFaq[] | null;
  publishedAt: Date | null;
  updatedAt: Date;
  categoryId: number | null;
  authorName?: string | null;
  authorSlug?: string | null;
  authorPhoto?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  tagNames?: string[];
};

function ensureDirs() {
  fs.mkdirSync(POSTS_DIR, { recursive: true });
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safeCoverPath(coverPath: string): string | null {
  const pathValue = coverPath.trim();
  if (!pathValue) return null;
  if (pathValue.startsWith("/") && !pathValue.startsWith("//") && !pathValue.includes("\\") && !pathValue.includes("\"")) {
    return pathValue;
  }
  if (/^https?:\/\//i.test(pathValue) && !/[\s"'<>]/.test(pathValue)) return pathValue;
  return null;
}

function coverAltText(title: string, coverAlt?: string | null): string {
  return (coverAlt || "").trim() || `Blog cover: ${title}`;
}

function applyCoverAlt(existing: Record<string, unknown>, alt: string): Record<string, unknown> {
  const next = { ...existing };
  if (next.featuredImage && typeof next.featuredImage === "object") {
    next.featuredImage = { ...(next.featuredImage as Record<string, unknown>), alt };
  }
  if (next.cardImage && typeof next.cardImage === "object") {
    next.cardImage = { ...(next.cardImage as Record<string, unknown>), alt };
  }
  if (typeof next.featuredHtml === "string") {
    next.featuredHtml = next.featuredHtml.replace(/\salt="[^"]*"/g, ` alt="${escapeAttr(alt)}"`);
  }
  next.coverAlt = alt;
  return next;
}

function coverToImages(coverPath: string | null, title: string, coverAlt?: string | null) {
  const safePath = coverPath ? safeCoverPath(coverPath) : null;
  if (!safePath) return {};
  const alt = coverAltText(title, coverAlt);
  return {
    featuredImage: {
      og_image: safePath.startsWith("http") ? safePath : `https://www.intellisoft.in${safePath}`,
      card_jpg: safePath,
      card_webp: safePath.endsWith(".webp") ? safePath : undefined,
      hero_jpg: safePath,
      alt,
    },
    featuredHtml: `<picture><img src="${escapeAttr(safePath)}" alt="${escapeAttr(alt)}" width="1200" height="630" fetchpriority="high" decoding="async"></picture>`,
    cardImage: {
      jpg: safePath,
      webp: safePath.endsWith(".webp") ? safePath : undefined,
      width: 800,
      height: 500,
      alt,
    },
    ogImage: safePath,
    coverAlt: alt,
  };
}

function readExistingPostFile(slug: string): Record<string, unknown> | null {
  const file = path.join(POSTS_DIR, `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function writeBlogPostFile(post: SyncPost): void {
  ensureDirs();
  const existing = readExistingPostFile(post.slug);
  const category = post.categoryName || "Insights";
  const categorySlug = post.categorySlug || slugify(category);
  const publishedAt = (post.publishedAt || post.updatedAt).toISOString();
  const alt = coverAltText(post.title, post.coverAlt);
  const images = coverToImages(post.coverPath, post.title, post.coverAlt);
  const existingCard =
    existing && typeof existing.cardImage === "object" && existing.cardImage
      ? (existing.cardImage as { jpg?: string; webp?: string })
      : null;
  const existingCover =
    (typeof existing?.coverPath === "string" && existing.coverPath) || existingCard?.jpg || existingCard?.webp || null;
  const keepExistingImages = Boolean(existing && (!post.coverPath || post.coverPath === existingCover));
  const base = keepExistingImages && existing ? applyCoverAlt(existing, alt) : existing || {};

  const filePost = {
    ...base,
    title: post.title,
    slug: post.slug,
    metaTitle: post.seoTitle || `${post.title} | Intellisoft`,
    metaDescription: post.seoDescription || post.excerpt || "",
    excerpt: post.excerpt || post.seoDescription || "",
    category,
    categorySlug,
    author: post.authorName || (typeof existing?.author === "string" ? existing.author : "Intellisoft Team"),
    authorSlug: safeAuthorSlug(post.authorSlug) || undefined,
    authorPhoto: safeAuthorPhoto(post.authorPhoto) || undefined,
    status: post.status,
    noindex: post.status === "published" ? false : Boolean(existing?.noindex),
    publishedAt,
    updatedAt: post.updatedAt.toISOString(),
    readingTimeMin: post.readingTimeMin || 1,
    bodyHtml: post.bodyHtml,
    tags: post.tagNames || [],
    faqs: normalizeBlogFaqs(post.faqs),
    coverAlt: alt,
    ...(keepExistingImages ? {} : images),
    canonicalPath: typeof existing?.canonicalPath === "string" ? existing.canonicalPath : `blog/${post.slug}/`,
  };

  const nextPost = { ...filePost } as Record<string, unknown>;
  if (!nextPost.authorSlug) delete nextPost.authorSlug;
  if (!nextPost.authorPhoto) delete nextPost.authorPhoto;

  fs.writeFileSync(path.join(POSTS_DIR, `${post.slug}.json`), JSON.stringify(nextPost, null, 2) + "\n", "utf8");
}

export function removeBlogPostFile(slug: string): void {
  const file = path.join(POSTS_DIR, `${slug}.json`);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

export function rebuildBlogIndexFromFiles(): void {
  ensureDirs();
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json"));
  const posts: Record<string, unknown>[] = [];
  const catMap = new Map<string, string>();

  for (const file of files) {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, file), "utf8"));
      if (!raw?.slug) continue;
      const category = String(raw.category || "Insights");
      const categorySlug = String(raw.categorySlug || slugify(category));
      catMap.set(categorySlug, category);
      posts.push({
        slug: raw.slug,
        title: raw.title,
        metaTitle: raw.metaTitle,
        metaDescription: raw.metaDescription,
        excerpt: raw.excerpt,
        category,
        categorySlug,
        author: raw.author || "Intellisoft Team",
        authorSlug: safeAuthorSlug(typeof raw.authorSlug === "string" ? raw.authorSlug : "") || undefined,
        authorPhoto: safeAuthorPhoto(typeof raw.authorPhoto === "string" ? raw.authorPhoto : "") || undefined,
        status: raw.status === "published" ? "published" : "draft",
        noindex: Boolean(raw.noindex),
        publishedAt: raw.publishedAt,
        readingTimeMin: raw.readingTimeMin || 1,
        cardImage: raw.cardImage,
        ogImage: raw.ogImage || raw.featuredImage?.og_image,
        linksTo: raw.linksTo,
        canonicalPath: raw.canonicalPath || `blog/${raw.slug}/`,
      });
    } catch {
      /* skip bad file */
    }
  }

  posts.sort((a, b) => {
    const ta = new Date(String(a.publishedAt || 0)).getTime();
    const tb = new Date(String(b.publishedAt || 0)).getTime();
    return tb - ta;
  });

  const published = posts.filter((p) => p.status === "published").length;
  const index = {
    generatedAt: new Date().toISOString(),
    author: "Intellisoft Team",
    total: posts.length,
    published,
    drafts: posts.length - published,
    categories: Array.from(catMap.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    posts,
  };

  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + "\n", "utf8");
}

/** Load a workspace post with joins and sync to content/blog files. */
export async function syncWorkspacePostToFiles(postId: number): Promise<void> {
  const db = getDb();
  if (!db) return;

  const [row] = await db
    .select({
      id: schema.workspaceBlogPosts.id,
      title: schema.workspaceBlogPosts.title,
      slug: schema.workspaceBlogPosts.slug,
      excerpt: schema.workspaceBlogPosts.excerpt,
      bodyHtml: schema.workspaceBlogPosts.bodyHtml,
      readingTimeMin: schema.workspaceBlogPosts.readingTimeMin,
      status: schema.workspaceBlogPosts.status,
      seoTitle: schema.workspaceBlogPosts.seoTitle,
      seoDescription: schema.workspaceBlogPosts.seoDescription,
      coverPath: schema.workspaceBlogPosts.coverPath,
      coverAlt: schema.workspaceBlogPosts.coverAlt,
      faqs: schema.workspaceBlogPosts.faqs,
      publishedAt: schema.workspaceBlogPosts.publishedAt,
      updatedAt: schema.workspaceBlogPosts.updatedAt,
      categoryId: schema.workspaceBlogPosts.categoryId,
      categoryName: schema.workspaceBlogCategories.name,
      categorySlug: schema.workspaceBlogCategories.slug,
      authorId: schema.workspaceBlogPosts.authorId,
      authorName: schema.workspaceUsers.name,
    })
    .from(schema.workspaceBlogPosts)
    .leftJoin(
      schema.workspaceBlogCategories,
      eq(schema.workspaceBlogPosts.categoryId, schema.workspaceBlogCategories.id)
    )
    .leftJoin(schema.workspaceUsers, eq(schema.workspaceBlogPosts.authorId, schema.workspaceUsers.id))
    .where(eq(schema.workspaceBlogPosts.id, postId))
    .limit(1);

  if (!row) return;

  const tagRows = await db
    .select({ name: schema.workspaceBlogTags.name })
    .from(schema.workspaceBlogPostTags)
    .innerJoin(schema.workspaceBlogTags, eq(schema.workspaceBlogPostTags.tagId, schema.workspaceBlogTags.id))
    .where(eq(schema.workspaceBlogPostTags.postId, postId));

  const defaultAuthor = (await getSetting("blog_default_author")).trim();
  const writer = row.authorId ? await publishWriterPublicProfile(row.authorId, { createIfMissing: true }) : null;
  const authorName = writer?.name || row.authorName || defaultAuthor || "Intellisoft Team";
  const authorSlug = writer?.slug || "";
  const authorPhoto = writer?.photo || "";

  if (row.status === "published") {
    writeBlogPostFile({
      ...row,
      authorName,
      authorSlug,
      authorPhoto,
      tagNames: tagRows.map((t) => t.name),
    });
  } else {
    removeBlogPostFile(row.slug);
  }
  rebuildBlogIndexFromFiles();
}

export async function unsyncWorkspacePostFile(slug: string): Promise<void> {
  removeBlogPostFile(slug);
  rebuildBlogIndexFromFiles();
}

/**
 * Refresh category, tag and author labels on public blog files.
 * Published article text stays as last explicitly saved, so an autosave
 * cannot go live when a category or tag is renamed.
 */
export async function syncAllWorkspacePostsToFiles(): Promise<void> {
  const db = getDb();
  if (!db) return;

  const rows = await db
    .select({
      id: schema.workspaceBlogPosts.id,
      slug: schema.workspaceBlogPosts.slug,
      status: schema.workspaceBlogPosts.status,
      categoryName: schema.workspaceBlogCategories.name,
      categorySlug: schema.workspaceBlogCategories.slug,
      authorId: schema.workspaceBlogPosts.authorId,
      authorName: schema.workspaceUsers.name,
    })
    .from(schema.workspaceBlogPosts)
    .leftJoin(
      schema.workspaceBlogCategories,
      eq(schema.workspaceBlogPosts.categoryId, schema.workspaceBlogCategories.id)
    )
    .leftJoin(schema.workspaceUsers, eq(schema.workspaceBlogPosts.authorId, schema.workspaceUsers.id));

  const defaultAuthor = (await getSetting("blog_default_author")).trim();

  for (const row of rows) {
    if (row.status !== "published") {
      removeBlogPostFile(row.slug);
      continue;
    }

    const existing = readExistingPostFile(row.slug);
    if (!existing) {
      await syncWorkspacePostToFiles(row.id);
      continue;
    }

    const tagRows = await db
      .select({ name: schema.workspaceBlogTags.name })
      .from(schema.workspaceBlogPostTags)
      .innerJoin(schema.workspaceBlogTags, eq(schema.workspaceBlogPostTags.tagId, schema.workspaceBlogTags.id))
      .where(eq(schema.workspaceBlogPostTags.postId, row.id));

    const writer = row.authorId ? await publishWriterPublicProfile(row.authorId, { createIfMissing: true }) : null;
    const authorName = writer?.name || row.authorName || defaultAuthor || "Intellisoft Team";
    const authorSlug = safeAuthorSlug(writer?.slug || "");
    const authorPhoto = safeAuthorPhoto(writer?.photo || "");
    const category = row.categoryName || "Insights";

    const nextPost = {
      ...existing,
      category,
      categorySlug: row.categorySlug || slugify(category),
      author: authorName,
      tags: tagRows.map((tag) => tag.name),
    } as Record<string, unknown>;

    if (authorSlug) nextPost.authorSlug = authorSlug;
    else delete nextPost.authorSlug;
    if (authorPhoto) nextPost.authorPhoto = authorPhoto;
    else delete nextPost.authorPhoto;

    fs.writeFileSync(path.join(POSTS_DIR, `${row.slug}.json`), JSON.stringify(nextPost, null, 2) + "\n", "utf8");
  }

  rebuildBlogIndexFromFiles();
}
