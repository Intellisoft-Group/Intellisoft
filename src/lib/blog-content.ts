import fs from "fs";
import path from "path";
import { publicAuthorSlug } from "@/lib/blog-authors";

export type BlogCardImage = {
  webp?: string;
  jpg?: string;
  width?: number;
  height?: number;
  alt?: string;
};

export type BlogIndexPost = {
  slug: string;
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  excerpt?: string;
  category: string;
  categorySlug: string;
  author: string;
  authorSlug?: string;
  authorPhoto?: string;
  status: "draft" | "published";
  noindex?: boolean;
  publishedAt: string;
  readingTimeMin: number;
  cardImage?: BlogCardImage;
  ogImage?: string;
  linksTo?: string[];
  canonicalPath: string;
};

export type BlogPost = BlogIndexPost & {
  bodyHtml: string;
  featuredHtml?: string;
  featuredImage?: Record<string, unknown>;
  faqs?: { question: string; answer: string }[];
  updatedAt?: string;
  missingLinks?: string[];
};

export type BlogIndex = {
  generatedAt: string;
  author: string;
  total: number;
  published: number;
  drafts: number;
  categories: { slug: string; name: string }[];
  posts: BlogIndexPost[];
};

const ROOT = process.cwd();
const INDEX_PATH = path.join(ROOT, "content", "blog", "index.json");
const POSTS_DIR = path.join(ROOT, "content", "blog", "posts");

function readJson<T>(file: string): T | null {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export function getBlogIndex(): BlogIndex | null {
  return readJson<BlogIndex>(INDEX_PATH);
}

function rewriteLegacyPublicUrls(html: string): string {
  return html
    .replace(/\/get-a-quote\.html/gi, "/enquiry")
    .replace(/\/get-a-quote(?=["'#?\s])/gi, "/enquiry")
    .replace(/\/services\.html/gi, "/services")
    .replace(/\/projects\.html/gi, "/projects");
}

export function getBlogPost(slug: string): BlogPost | null {
  const post = readJson<BlogPost>(path.join(POSTS_DIR, `${slug}.json`));
  if (!post) return null;
  if (post.bodyHtml) post.bodyHtml = rewriteLegacyPublicUrls(post.bodyHtml);
  if (post.featuredHtml) post.featuredHtml = rewriteLegacyPublicUrls(post.featuredHtml);
  return post;
}

/** Visible on public site: published and publishedAt <= now */
export function isPubliclyVisible(post: Pick<BlogIndexPost, "status" | "publishedAt" | "noindex">, now = new Date()) {
  if (post.status !== "published" || post.noindex) return false;
  const t = new Date(post.publishedAt).getTime();
  if (Number.isNaN(t)) return false;
  return t <= now.getTime();
}

export function listPublicPosts(now = new Date()): BlogIndexPost[] {
  const idx = getBlogIndex();
  if (!idx) return [];
  return idx.posts
    .filter((p) => isPubliclyVisible(p, now))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

export function listPublicPostsByCategory(categorySlug: string, now = new Date()): BlogIndexPost[] {
  return listPublicPosts(now).filter((p) => p.categorySlug === categorySlug);
}

export function listPublicPostsByAuthor(authorSlug: string, now = new Date()): BlogIndexPost[] {
  const slug = authorSlug.trim();
  if (!slug) return [];
  return listPublicPosts(now).filter((p) => publicAuthorSlug(p) === slug);
}

export function relatedInCategory(slug: string, categorySlug: string, limit = 3, now = new Date()): BlogIndexPost[] {
  return listPublicPostsByCategory(categorySlug, now)
    .filter((p) => p.slug !== slug)
    .slice(0, limit);
}

export function formatPublishedDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/** Short card teaser — keeps SEO meta intact, hooks the click. */
export function cardTeaser(text: string | undefined | null, maxLen = 92): string {
  const raw = (text || "").replace(/\s+/g, " ").trim();
  if (!raw) return "";
  if (raw.length <= maxLen) return raw;
  const cut = raw.slice(0, maxLen);
  const at = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf(","), cut.lastIndexOf("."));
  const base = (at > 40 ? cut.slice(0, at) : cut).replace(/[.,;:–—-]+$/, "").trim();
  return `${base}…`;
}

export const BLOG_LIST_COPY = {
  title: "Insights | Intellisoft",
  description:
    "Intellisoft articles on websites, software, applications, artificial intelligence, cloud platforms and digital operations.",
  h1: "Insights and practical technology guides",
  intro: "Clear articles to help organisations plan, build and operate websites, software and IT systems.",
};

export const PER_PAGE = 12;
