import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const INDIA_SERVICE_SLUGS = [
  "website-development",
  "ecommerce-development",
  "mobile-app-development",
  "web-application-development",
  "custom-software-development",
  "crm-erp-development",
  "ui-ux-design",
  "branding-logo-design",
  "digital-marketing",
  "seo",
] as const;

export type IndiaFaq = { q: string; a: string };
export type IndiaLink = { text: string; url: string };
export type IndiaCrumb = { name: string; url: string };

export type IndiaPageType = "india_hub" | "state" | "city" | "city_service" | "national_service";
export type IndiaPageStatus = "draft" | "in_review" | "published";

export type IndiaPageRecord = {
  url: string;
  pageType: IndiaPageType;
  status: IndiaPageStatus;
  wave: number | null;
  rollout: string | null;
  stateName: string | null;
  stateSlug: string | null;
  cityName: string | null;
  citySlug: string | null;
  serviceName: string | null;
  serviceSlug: string | null;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  ogImage: string | null;
  cardImage: string | null;
  imageAlt: string | null;
  bodyMarkdown: string;
  faqs: IndiaFaq[];
  breadcrumbs: IndiaCrumb[];
  relatedLinks: IndiaLink[];
  serviceLinks: IndiaLink[];
  nearbyCities: string[];
  areasServed: string[];
  alsoKnownAs: string[];
  listStates: boolean;
  listCities: boolean;
  branchFlag: string | null;
  caseStudy: Record<string, unknown> | null;
  frontMatter: Record<string, unknown>;
  contentFile: string | null;
  lastUpdated: string | null;
};

export const INDIA_CONTENT_ROOT = path.join(process.cwd(), "content", "location-pages");
export const INDIA_INDEX_PATH = path.join(process.cwd(), "assets", "data", "india-pages.json");

export function normalizeIndiaUrl(input: string): string {
  const raw = String(input || "").trim();
  if (!raw) return "/";
  let pathOnly = raw;
  try {
    if (/^https?:\/\//i.test(raw)) pathOnly = new URL(raw).pathname;
  } catch {
    pathOnly = raw;
  }
  const clean = `/${pathOnly.replace(/^\/+/, "").replace(/\/+$/, "")}`;
  if (clean === "/") return "/";
  return `${clean}/`;
}

const INDIA_SERVICE_SLUG_SET = new Set<string>(INDIA_SERVICE_SLUGS);

/** City-service pages are stored under /india and published at /services/{service}/{city}. */
export function cityServicePublicPath(input: string): string | null {
  const parts = normalizeIndiaUrl(input).split("/").filter(Boolean);
  if (parts[0] !== "india" || parts.length < 3 || parts.length > 4) return null;
  const serviceSlug = parts[parts.length - 1];
  if (!INDIA_SERVICE_SLUG_SET.has(serviceSlug)) return null;
  const citySlug = parts.length === 3 ? parts[1] : parts[2];
  if (!citySlug || INDIA_SERVICE_SLUG_SET.has(citySlug)) return null;
  return `/services/${serviceSlug}/${citySlug}`;
}

export function isPublicIndiaPageType(pageType: string): boolean {
  return pageType === "city" || pageType === "city_service" || pageType === "national_service";
}

/** Live public paths omit the trailing slash that stored India URLs keep. */
export function indiaPublicPath(input: string): string {
  const normalized = normalizeIndiaUrl(input);
  if (normalized === "/") return "/";
  return cityServicePublicPath(normalized) || normalized.replace(/\/+$/, "") || "/";
}

export function slugifyIndia(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function asString(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function asDateString(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const raw = String(value).trim();
  const iso = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return raw.slice(0, 32) || null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter(Boolean);
}

function asFaqs(value: unknown): IndiaFaq[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const q = asString(row.q ?? row.question);
      const a = asString(row.a ?? row.answer);
      return q && a ? { q, a } : null;
    })
    .filter((item): item is IndiaFaq => Boolean(item));
}

function asLinks(value: unknown): IndiaLink[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const text = asString(row.text ?? row.name ?? row.label);
      const url = asString(row.url ?? row.href);
      return text && url ? { text, url } : null;
    })
    .filter((item): item is IndiaLink => Boolean(item));
}

function asCrumbs(value: unknown): IndiaCrumb[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const name = asString(row.name ?? row.label);
      const url = asString(row.url ?? row.href);
      return name && url ? { name, url } : null;
    })
    .filter((item): item is IndiaCrumb => Boolean(item));
}

export function parseIndiaMarkdown(raw: string, contentFile?: string): IndiaPageRecord {
  const parsed = matter(raw);
  const data = (parsed.data || {}) as Record<string, unknown>;
  const url = normalizeIndiaUrl(asString(data.url) || "/");
  const pageType = (asString(data.page_type) || "city") as IndiaPageType;
  const parts = url.split("/").filter(Boolean);
  const publicCityService = pageType === "city_service" && parts[0] === "services" && parts.length === 3;
  const stateSlug =
    pageType === "india_hub" || pageType === "national_service"
      ? null
      : publicCityService
        ? slugifyIndia(asString(data.state)) || null
        : parts[1] || slugifyIndia(asString(data.state)) || null;
  const citySlug =
    pageType === "city"
      ? parts[parts.length - 1] || slugifyIndia(asString(data.city)) || null
      : pageType === "city_service"
        ? publicCityService
          ? parts[2]
          : parts.length >= 4
            ? parts[2]
            : parts[1] || slugifyIndia(asString(data.city)) || null
        : pageType === "state"
          ? null
          : asString(data.city)
            ? slugifyIndia(asString(data.city))
            : null;
  const serviceSlug =
    pageType === "city_service"
      ? asString(data.service_slug) || (publicCityService ? parts[1] : parts[parts.length - 1]) || null
      : pageType === "national_service"
        ? "branding-logo-design"
        : null;

  return {
    url,
    pageType,
    status: "draft",
    wave: typeof data.wave === "number" ? data.wave : data.wave ? Number(data.wave) || null : null,
    rollout: asString(data.rollout) || null,
    stateName: asString(data.state) || null,
    stateSlug,
    cityName: asString(data.city) || null,
    citySlug,
    serviceName: asString(data.service) || null,
    serviceSlug,
    metaTitle: asString(data.meta_title),
    metaDescription: asString(data.meta_description),
    h1: asString(data.h1),
    ogImage: asString(data.og_image) || null,
    cardImage: asString(data.card_image) || null,
    imageAlt: asString(data.image_alt) || null,
    bodyMarkdown: String(parsed.content || "").trim(),
    faqs: asFaqs(data.faqs),
    breadcrumbs: asCrumbs(data.breadcrumbs),
    relatedLinks: asLinks(data.related_links),
    serviceLinks: asLinks(data.service_links),
    nearbyCities: asStringArray(data.nearby_cities).map(normalizeIndiaUrl),
    areasServed: asStringArray(data.areas_served),
    alsoKnownAs: asStringArray(data.also_known_as),
    listStates: Boolean(data.list_states),
    listCities: Boolean(data.list_cities),
    branchFlag: asString(data.branch) || null,
    caseStudy: data.case_study && typeof data.case_study === "object" ? (data.case_study as Record<string, unknown>) : null,
    frontMatter: data,
    contentFile: contentFile || null,
    lastUpdated: asDateString(data.last_updated),
  };
}

export function readIndiaMarkdownFile(contentFile: string): IndiaPageRecord {
  const abs = path.isAbsolute(contentFile) ? contentFile : path.join(INDIA_CONTENT_ROOT, contentFile);
  const raw = fs.readFileSync(abs, "utf8");
  return parseIndiaMarkdown(raw, contentFile.replace(/\\/g, "/"));
}

export function wordCount(text: string): number {
  const plain = String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~\-\[\]\(\)!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return 0;
  return plain.split(" ").length;
}

export function pageWordCount(page: Pick<IndiaPageRecord, "bodyMarkdown" | "faqs">): number {
  const faqText = page.faqs.map((f) => `${f.q} ${f.a}`).join(" ");
  return wordCount(`${page.bodyMarkdown} ${faqText}`);
}

export function publishChecks(page: Pick<IndiaPageRecord, "pageType" | "metaTitle" | "metaDescription" | "faqs" | "bodyMarkdown">): {
  ok: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  if (page.metaTitle.length > 60) issues.push("Meta title must be 60 characters or fewer.");
  if (page.metaDescription.length > 155) issues.push("Meta description must be 155 characters or fewer.");
  if (page.faqs.length < 3) issues.push("At least 3 FAQs are required.");
  const minWords = page.pageType === "state" ? 250 : 450;
  const words = pageWordCount(page);
  if (words < minWords) issues.push(`Body plus FAQs need at least ${minWords} words (currently ${words}).`);
  return { ok: issues.length === 0, issues };
}

function tokens(text: string): Set<string> {
  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3)
  );
}

export function similarityRatio(a: string, b: string): number {
  const left = tokens(a);
  const right = tokens(b);
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared += 1;
  return shared / Math.min(left.size, right.size);
}

export function pagePlainText(page: Pick<IndiaPageRecord, "bodyMarkdown" | "faqs">): string {
  return `${page.bodyMarkdown} ${page.faqs.map((f) => `${f.q} ${f.a}`).join(" ")}`;
}
