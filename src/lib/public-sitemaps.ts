import { absUrl, getContent } from "@/lib/content";
import { listBlogAuthors } from "@/lib/blog-authors";
import { getBlogIndex, listPublicPosts, listPublicPostsByAuthor } from "@/lib/blog-content";

export type SitemapEntry = {
  url: string;
  lastModified?: Date | string;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

export const SITEMAP_INDEX_PATHS = [
  "sitemap-pages.xml",
  "sitemap-services.xml",
  "sitemap-blog.xml",
  "sitemap-industries.xml",
  "sitemap-projects.xml",
] as const;

const EXCLUDED_SITEMAP_PATHS = new Set(["/404", "/maintenance", "/thank-you"]);

export function isExcludedSitemapUrl(url: string): boolean {
  try {
    const pathname = new URL(url, "https://www.intellisoft.in").pathname.replace(/\/+$/, "") || "/";
    return EXCLUDED_SITEMAP_PATHS.has(pathname);
  } catch {
    return false;
  }
}

const PAGE_PATHS = [
  "",
  "about",
  "clients",
  "careers",
  "contact",
  "enquiry",
  "faq",
  "leadership",
  "team",
  "privacy-policy",
  "terms-of-service",
  "information-security",
  "cookie-policy",
] as const;

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function lastmodValue(value?: Date | string) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function sitemapXml(entries: SitemapEntry[]) {
  const body = entries
    .filter((entry) => !isExcludedSitemapUrl(entry.url))
    .map((entry) => {
      const lastmod = lastmodValue(entry.lastModified);
      const parts = [`<loc>${xmlEscape(entry.url)}</loc>`];
      if (lastmod) parts.push(`<lastmod>${lastmod}</lastmod>`);
      if (entry.changeFrequency) parts.push(`<changefreq>${entry.changeFrequency}</changefreq>`);
      if (typeof entry.priority === "number") parts.push(`<priority>${entry.priority.toFixed(1)}</priority>`);
      return `  <url>${parts.join("")}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function sitemapIndexXml(paths: readonly string[] = SITEMAP_INDEX_PATHS) {
  const today = new Date().toISOString().slice(0, 10);
  const body = paths
    .map((path) => `  <sitemap><loc>${xmlEscape(absUrl(path))}</loc><lastmod>${today}</lastmod></sitemap>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export function sitemapResponse(xml: string) {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}

export async function pageSitemapEntries(now = new Date()): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = PAGE_PATHS.map((path) => ({
    url: absUrl(path),
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));

  const leadership = await getContent<{ leaders?: { slug?: string }[] }>("leadership");
  for (const leader of leadership.leaders || []) {
    const slug = String(leader.slug || "").trim();
    if (!slug) continue;
    entries.push({
      url: absUrl(`leadership/${slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}

export async function serviceSitemapEntries(now = new Date()): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [
    { url: absUrl("services"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
  ];

  const seo = await getContent<{ practices?: { slug: string }[]; services?: { slug: string }[] }>("services-seo");
  for (const practice of seo.practices || []) {
    if (!practice.slug) continue;
    entries.push({
      url: absUrl(`services/${practice.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    });
  }
  for (const service of seo.services || []) {
    if (!service.slug) continue;
    entries.push({
      url: absUrl(`services/${service.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  return entries;
}

export function blogSitemapEntries(now = new Date()): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { url: absUrl("blog/"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];

  const index = getBlogIndex();
  for (const category of index?.categories || []) {
    if (!category.slug) continue;
    entries.push({
      url: absUrl(`blog/category/${category.slug}/`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.65,
    });
  }

  for (const post of listPublicPosts(now)) {
    entries.push({
      url: absUrl(`blog/${post.slug}/`),
      lastModified: post.publishedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const author of listBlogAuthors()) {
    if (!listPublicPostsByAuthor(author.slug, now).length) continue;
    entries.push({
      url: absUrl(`blog/writer/${author.slug}/`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.55,
    });
  }

  return entries;
}

export async function industrySitemapEntries(now = new Date()): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [
    { url: absUrl("industries"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
  const industries = await getContent<{ industries?: { id: string }[] }>("industries");
  for (const industry of industries.industries || []) {
    if (!industry.id) continue;
    entries.push({
      url: absUrl(`industry/${industry.id}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  return entries;
}

export async function projectSitemapEntries(now = new Date()): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [
    { url: absUrl("projects"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
  const projects = await getContent<{ projects?: { id: string }[] }>("projects");
  for (const project of projects.projects || []) {
    if (!project.id) continue;
    entries.push({
      url: absUrl(`projects/${project.id}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  return entries;
}
