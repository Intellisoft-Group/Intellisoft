import fs from "node:fs";
import { marked } from "marked";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { purifyBlogHtml } from "@/lib/blog";
import {
  INDIA_INDEX_PATH,
  INDIA_SERVICE_SLUGS,
  indiaPublicPath,
  isPublicIndiaPageType,
  normalizeIndiaUrl,
  pagePlainText,
  parseIndiaMarkdown,
  publishChecks,
  readIndiaMarkdownFile,
  similarityRatio,
  type IndiaPageRecord,
  type IndiaPageStatus,
} from "@/lib/india-parse";

export type { IndiaPageRecord, IndiaPageStatus };
export {
  INDIA_SERVICE_SLUGS,
  indiaPublicPath,
  isPublicIndiaPageType,
  normalizeIndiaUrl,
  publishChecks,
};

export function publicCitySlug(page: Pick<IndiaPageRecord, "url" | "pageType" | "citySlug">): string | null {
  const parts = page.url.split("/").filter(Boolean);
  if (page.pageType === "city") return parts[parts.length - 1] || page.citySlug;
  if (page.pageType === "city_service") {
    if (parts[0] === "services" && parts.length === 3) return parts[2] || page.citySlug;
    if (parts[0] === "india" && parts.length === 3) return parts[1] || page.citySlug;
    if (parts[0] === "india" && parts.length === 4) return parts[2] || page.citySlug;
  }
  return page.citySlug;
}

function withPublicCitySlug(page: IndiaPageRecord): IndiaPageRecord {
  const citySlug = publicCitySlug(page);
  return citySlug && citySlug !== page.citySlug ? { ...page, citySlug } : page;
}

type CatalogFile = { generated?: string; count?: number; pages: IndiaPageRecord[] };

let catalogCache: { mtimeMs: number; pages: IndiaPageRecord[] } | null = null;
let dbCache: { at: number; pages: IndiaPageRecord[] } | null = null;

function rowToPage(row: typeof schema.indiaPages.$inferSelect): IndiaPageRecord {
  return {
    url: row.url,
    pageType: row.pageType as IndiaPageRecord["pageType"],
    status: row.status,
    wave: row.wave,
    rollout: row.rollout,
    stateName: row.stateName?.trim() || null,
    stateSlug: row.stateSlug,
    cityName: row.cityName?.trim() || null,
    citySlug: publicCitySlug({ url: row.url, pageType: row.pageType as IndiaPageRecord["pageType"], citySlug: row.citySlug }),
    serviceName: row.serviceName?.trim() || null,
    serviceSlug: row.serviceSlug,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    h1: row.h1,
    ogImage: row.ogImage,
    cardImage: row.cardImage,
    imageAlt: row.imageAlt,
    bodyMarkdown: row.bodyMarkdown,
    faqs: row.faqs || [],
    breadcrumbs: row.breadcrumbs || [],
    relatedLinks: row.relatedLinks || [],
    serviceLinks: row.serviceLinks || [],
    nearbyCities: row.nearbyCities || [],
    areasServed: row.areasServed || [],
    alsoKnownAs: row.alsoKnownAs || [],
    listStates: row.listStates,
    listCities: row.listCities,
    branchFlag: row.branchFlag,
    caseStudy: row.caseStudy,
    frontMatter: row.frontMatter || {},
    contentFile: row.contentFile,
    lastUpdated: row.lastUpdated,
  };
}

function readCatalog(): IndiaPageRecord[] {
  if (!fs.existsSync(INDIA_INDEX_PATH)) return [];
  const stat = fs.statSync(INDIA_INDEX_PATH);
  if (catalogCache && catalogCache.mtimeMs === stat.mtimeMs) return catalogCache.pages;
  const parsed = JSON.parse(fs.readFileSync(INDIA_INDEX_PATH, "utf8")) as CatalogFile;
  const pages = (parsed.pages || []).map((page) =>
    withPublicCitySlug({
      ...page,
      url: normalizeIndiaUrl(page.url),
      status: page.status || "draft",
      stateName: page.stateName?.trim() || null,
      cityName: page.cityName?.trim() || null,
      serviceName: page.serviceName?.trim() || null,
    })
  );
  catalogCache = { mtimeMs: stat.mtimeMs, pages };
  return pages;
}

export function writeIndiaCatalog(pages: IndiaPageRecord[]) {
  const payload = { generated: new Date().toISOString(), count: pages.length, pages };
  fs.writeFileSync(INDIA_INDEX_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  catalogCache = null;
}

export function invalidateIndiaCache() {
  catalogCache = null;
  dbCache = null;
}

async function loadFromDb(): Promise<IndiaPageRecord[] | null> {
  const db = getDb();
  if (!db) return null;
  if (dbCache && Date.now() - dbCache.at < 5000) return dbCache.pages;
  try {
    const rows = await db.select().from(schema.indiaPages);
    if (!rows.length) return null;
    const pages = rows.map(rowToPage);
    dbCache = { at: Date.now(), pages };
    return pages;
  } catch {
    return null;
  }
}

export async function listIndiaPages(): Promise<IndiaPageRecord[]> {
  const fromDb = await loadFromDb();
  if (fromDb?.length) return fromDb;
  return readCatalog();
}

export async function getIndiaPageByUrl(url: string): Promise<IndiaPageRecord | null> {
  const normalized = normalizeIndiaUrl(url);
  const pages = await listIndiaPages();
  return pages.find((page) => page.url === normalized) || null;
}

export async function getPublishedIndiaPage(url: string): Promise<IndiaPageRecord | null> {
  const page = await getIndiaPageByUrl(url);
  if (!page || page.status !== "published") return null;
  return page;
}

export async function getPublicIndiaPage(url: string): Promise<IndiaPageRecord | null> {
  const page = await getPublishedIndiaPage(url);
  if (!page || !isPublicIndiaPageType(page.pageType)) return null;
  return page;
}

export async function listPublishedIndiaPages(): Promise<IndiaPageRecord[]> {
  return (await listIndiaPages()).filter(
    (page) => page.status === "published" && isPublicIndiaPageType(page.pageType)
  );
}

export async function getPublishedCityServicePage(
  serviceSlug: string,
  citySlug: string
): Promise<IndiaPageRecord | null> {
  const service = String(serviceSlug || "").trim();
  const city = String(citySlug || "").trim();
  if (!service || !city) return null;
  const matches = (await listPublishedIndiaPages()).filter(
    (page) =>
      page.pageType === "city_service" &&
      page.serviceSlug === service &&
      publicCitySlug(page) === city
  );
  return matches.length === 1 ? matches[0] : null;
}

export async function publishedUrlSet(): Promise<Set<string>> {
  return new Set((await listPublishedIndiaPages()).map((page) => page.url));
}

export function isIndiaLocationUrl(href: string): boolean {
  const url = normalizeIndiaUrl(href);
  return url === "/india/" || url.startsWith("/india/");
}

export function isCityServicePublicUrl(href: string): boolean {
  const parts = normalizeIndiaUrl(href).split("/").filter(Boolean);
  return parts[0] === "services" && parts.length === 3 && (INDIA_SERVICE_SLUGS as readonly string[]).includes(parts[1]);
}

function isGatedLocationUrl(href: string): boolean {
  const url = normalizeIndiaUrl(href);
  return isIndiaLocationUrl(url) || isCityServicePublicUrl(url) || url === "/services/branding-logo-design/";
}

export function filterPublishedLinks<T extends { url: string }>(links: T[], published: Set<string>): T[] {
  return links.filter((link) => {
    if (!isGatedLocationUrl(link.url)) return true;
    return published.has(normalizeIndiaUrl(link.url));
  });
}

export function renderIndiaMarkdown(markdown: string, published: Set<string>): string {
  const html = marked.parse(markdown, { async: false }) as string;
  const cleaned = purifyBlogHtml(html);
  return cleaned.replace(/<a\s+([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/gi, (full, pre, href, post, text) => {
    const normalized = normalizeIndiaUrl(href);
    const gated = isGatedLocationUrl(normalized);
    if (gated && !published.has(normalized)) return text;
    const publicHref = gated ? indiaPublicPath(normalized) : href;
    return `<a ${pre}href="${publicHref}"${post}>${text}</a>`;
  });
}

export function organiseIndiaBody(markdown: string, pageType: string): string {
  let text = markdown.replace(/\r\n/g, "\n");
  if (pageType === "india_hub") {
    text = text.replace(/\n## Find your state\b[\s\S]*$/i, "\n");
    text = text.replace(/\nThis section of our website is organised by place\.[^\n]*\n/i, "\n");
  } else if (pageType === "state") {
    text = text.replace(/\n## Cities we serve\b[\s\S]*$/i, "\n");
  } else if (pageType === "city") {
    text = text.replace(/\n## Services (?:in|for) [^\n]+\n[\s\S]*?(?=\n## |$)/i, "\n");
  }
  text = text.replace(/\n## Areas we serve[^\n]*\n[\s\S]*?(?=\n## |$)/i, "\n");
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

export function splitIntro(markdown: string): { intro: string; rest: string } {
  const trimmed = markdown.trim();
  const parts = trimmed.split(/\n\s*\n/);
  const intro = (parts[0] || "").replace(/^#+\s+/, "").trim();
  const rest = parts.slice(1).join("\n\n").trim();
  return { intro, rest };
}

export async function similarPages(page: IndiaPageRecord, threshold = 0.5) {
  const pages = await listIndiaPages();
  const source = pagePlainText(page);
  return pages
    .filter((other) => other.url !== page.url && other.pageType === page.pageType)
    .filter((other) => !page.serviceSlug || other.serviceSlug === page.serviceSlug)
    .map((other) => ({ url: other.url, score: similarityRatio(source, pagePlainText(other)) }))
    .filter((row) => row.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export async function saveIndiaPage(
  url: string,
  patch: Partial<IndiaPageRecord> & { status?: IndiaPageStatus }
): Promise<IndiaPageRecord | null> {
  const current = await getIndiaPageByUrl(url);
  if (!current) return null;
  const next: IndiaPageRecord = {
    ...current,
    ...patch,
    url: current.url,
    lastUpdated: new Date().toISOString().slice(0, 10),
  };

  if (next.status === "published") {
    const checks = publishChecks(next);
    if (!checks.ok) {
      throw new Error(checks.issues.join(" "));
    }
    if (next.pageType === "city" || next.pageType === "city_service") {
      const citySlug = publicCitySlug(next);
      const clash = citySlug
        ? (await listIndiaPages()).find((page) => {
            if (page.status !== "published" || page.url === next.url) return false;
            if (page.pageType !== "city" && page.pageType !== "city_service") return false;
            return publicCitySlug(page) === citySlug && page.stateSlug !== next.stateSlug;
          })
        : null;
      if (clash) {
        throw new Error(
          "This city slug is already used in another state. Publish it with a state-qualified URL before going live."
        );
      }
    }
  }

  const pages = readCatalog();
  const idx = pages.findIndex((page) => page.url === current.url);
  if (idx >= 0) pages[idx] = next;
  else pages.push(next);
  writeIndiaCatalog(pages);

  if (next.contentFile) {
    try {
      readIndiaMarkdownFile(next.contentFile);
    } catch {
      // Catalog and Postgres remain the source of truth when a source file is absent.
    }
  }

  const db = getDb();
  if (db) {
    try {
      await db
        .update(schema.indiaPages)
        .set({
          status: next.status,
          metaTitle: next.metaTitle,
          metaDescription: next.metaDescription,
          h1: next.h1,
          bodyMarkdown: next.bodyMarkdown,
          faqs: next.faqs,
          lastUpdated: next.lastUpdated,
          updatedAt: new Date(),
        })
        .where(eq(schema.indiaPages.url, current.url));
    } catch {
      // File catalog remains the fallback store when Postgres is offline.
    }
  }
  invalidateIndiaCache();
  return next;
}

export async function getIndiaBranch(citySlug?: string | null) {
  if (!citySlug) return null;
  const db = getDb();
  if (!db) return null;
  try {
    const rows = await db
      .select()
      .from(schema.indiaBranches)
      .where(eq(schema.indiaBranches.citySlug, citySlug));
    return rows.find((row) => row.isActive && row.address.trim()) || null;
  } catch {
    return null;
  }
}

export async function listPublishedCityServices(serviceSlug: string) {
  return (await listPublishedIndiaPages()).filter(
    (page) => page.pageType === "city_service" && page.serviceSlug === serviceSlug
  );
}

export function indiaPathFromParams(parts: string[]): string {
  return normalizeIndiaUrl(`/india/${parts.filter(Boolean).join("/")}`);
}

export function reparseContentFile(contentFile: string, previous?: IndiaPageRecord): IndiaPageRecord {
  const parsed = readIndiaMarkdownFile(contentFile);
  if (previous) {
    parsed.status = previous.status;
    parsed.wave = previous.wave ?? parsed.wave;
  }
  return parsed;
}

export { parseIndiaMarkdown };
