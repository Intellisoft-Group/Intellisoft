import type { MetadataRoute } from "next";
import { absUrl, getContent } from "@/lib/content";
import { getBlogIndex, listPublicPosts } from "@/lib/blog-content";
import { indiaPublicPath, listPublishedIndiaPages } from "@/lib/india-pages";
import { publishChecks } from "@/lib/india-parse";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPaths = [
    "",
    "about",
    "services",
    "industries",
    "projects",
    "clients",
    "careers",
    "campus-ambassador",
    "contact",
    "enquiry",
    "faq",
    "leadership",
    "team",
    "blog",
    "privacy-policy",
    "terms-of-service",
    "information-security",
    "cookie-policy",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: p === "blog" ? absUrl("blog/") : absUrl(p),
    lastModified: now,
    changeFrequency: p === "" || p === "blog" || p === "services" ? "weekly" : "monthly",
    priority: p === "" ? 1.0 : p === "services" ? 0.9 : 0.7,
  }));

  const seo = await getContent<{ practices?: { slug: string }[]; services?: { slug: string }[] }>("services-seo");
  for (const p of seo.practices || []) {
    entries.push({ url: absUrl(`services/${p.slug}`), lastModified: now, changeFrequency: "monthly", priority: 0.9 });
  }
  for (const s of seo.services || []) {
    entries.push({ url: absUrl(`services/${s.slug}`), lastModified: now, changeFrequency: "monthly", priority: 0.8 });
  }

  const projects = await getContent<{ projects?: { id: string }[] }>("projects");
  for (const pr of projects.projects || []) {
    entries.push({ url: absUrl(`projects/${pr.id}`), lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  }

  const industries = await getContent<{ industries?: { id: string }[] }>("industries");
  for (const ind of industries.industries || []) {
    entries.push({ url: absUrl(`industry/${ind.id}`), lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  }

  const services = await getContent<{ platforms?: { id: string }[] }>("services");
  for (const pl of services.platforms || []) {
    entries.push({ url: absUrl(`platforms/${pl.id}`), lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  }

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

  const idx = getBlogIndex();
  for (const cat of idx?.categories || []) {
    entries.push({
      url: absUrl(`blog/category/${cat.slug}/`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.65,
    });
  }

  for (const post of listPublicPosts(now)) {
    entries.push({
      url: absUrl(`blog/${post.slug}/`),
      lastModified: new Date(post.publishedAt),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const page of await listPublishedIndiaPages()) {
    if (page.pageType === "national_service") continue;
    if (!publishChecks(page).ok) continue;
    entries.push({
      url: absUrl(indiaPublicPath(page.url).replace(/^\//, "")),
      lastModified: page.lastUpdated ? new Date(page.lastUpdated) : now,
      changeFrequency: "weekly",
      priority: page.pageType === "city" ? 0.75 : 0.7,
    });
  }

  return entries;
}
