import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { slugify } from "@/lib/blog";
import { normalizeBlogFaqs } from "@/lib/workspace-blog-fields";

const POSTS_DIR = path.join(process.cwd(), "content", "blog", "posts");

type FileBlogPost = {
  title?: string;
  slug?: string;
  excerpt?: string;
  metaTitle?: string;
  metaDescription?: string;
  category?: string;
  categorySlug?: string;
  status?: string;
  publishedAt?: string;
  updatedAt?: string;
  readingTimeMin?: number;
  bodyHtml?: string;
  coverPath?: string;
  cardImage?: { jpg?: string; webp?: string; alt?: string };
  featuredImage?: { card_jpg?: string; hero_jpg?: string; og_image?: string; alt?: string };
  ogImage?: string;
  coverAlt?: string;
  faqs?: unknown;
};

function coverPathFromFile(post: FileBlogPost): string | null {
  const candidates = [
    post.coverPath,
    post.cardImage?.jpg,
    post.cardImage?.webp,
    post.featuredImage?.card_jpg,
    post.featuredImage?.hero_jpg,
    post.featuredImage?.og_image,
    post.ogImage,
  ];
  for (const value of candidates) {
    const pathValue = String(value || "").trim();
    if (!pathValue) continue;
    if (pathValue.startsWith("/") && !pathValue.startsWith("//")) return pathValue.slice(0, 500);
    try {
      const url = new URL(pathValue);
      if (url.pathname.startsWith("/")) return url.pathname.slice(0, 500);
    } catch {
      /* ignore invalid URL */
    }
  }
  return null;
}

function parseDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

async function categoryIdFor(name: string, slug: string): Promise<number | null> {
  const db = getDb();
  if (!db) return null;
  const safeSlug = slugify(slug || name) || "insights";
  const safeName = (name || "Insights").slice(0, 120);
  await db
    .insert(schema.workspaceBlogCategories)
    .values({ name: safeName, slug: safeSlug })
    .onConflictDoNothing({ target: schema.workspaceBlogCategories.slug });
  const [row] = await db
    .select({ id: schema.workspaceBlogCategories.id })
    .from(schema.workspaceBlogCategories)
    .where(eq(schema.workspaceBlogCategories.slug, safeSlug))
    .limit(1);
  return row?.id ?? null;
}

/** Copy public blog JSON posts into workspace tables when those slugs are missing. */
export async function importFileBlogPostsIntoWorkspace(): Promise<number> {
  const db = getDb();
  if (!db || !fs.existsSync(POSTS_DIR)) return 0;

  const existing = await db.select({ slug: schema.workspaceBlogPosts.slug }).from(schema.workspaceBlogPosts);
  const existingSlugs = new Set(existing.map((row) => row.slug));
  const files = fs.readdirSync(POSTS_DIR).filter((file) => file.endsWith(".json"));
  let imported = 0;

  for (const file of files) {
    let raw: FileBlogPost;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, file), "utf8")) as FileBlogPost;
    } catch {
      continue;
    }

    const slug = String(raw.slug || file.replace(/\.json$/, "")).trim();
    const title = String(raw.title || "").trim();
    const bodyHtml = String(raw.bodyHtml || "").trim();
    if (!slug || !title || !bodyHtml || existingSlugs.has(slug)) continue;

    const now = new Date();
    const publishedAt = parseDate(raw.publishedAt, now);
    const updatedAt = parseDate(raw.updatedAt, publishedAt);
    const categoryId = await categoryIdFor(String(raw.category || "Insights"), String(raw.categorySlug || raw.category || "insights"));

    await db
      .insert(schema.workspaceBlogPosts)
      .values({
        title: title.slice(0, 255),
        slug: slug.slice(0, 255),
        excerpt: String(raw.excerpt || raw.metaDescription || "").trim() || null,
        bodyHtml,
        readingTimeMin: Math.max(1, Number(raw.readingTimeMin) || 1),
        status: raw.status === "published" ? "published" : "draft",
        coverPath: coverPathFromFile(raw),
        coverAlt: String(raw.coverAlt || raw.cardImage?.alt || raw.featuredImage?.alt || "").trim().slice(0, 255) || null,
        faqs: normalizeBlogFaqs(raw.faqs),
        seoTitle: String(raw.metaTitle || "").trim().slice(0, 255) || null,
        seoDescription: String(raw.metaDescription || "").trim().slice(0, 320) || null,
        categoryId,
        publishedAt,
        createdAt: publishedAt,
        updatedAt,
      })
      .onConflictDoNothing({ target: schema.workspaceBlogPosts.slug });

    existingSlugs.add(slug);
    imported += 1;
  }

  return imported;
}
