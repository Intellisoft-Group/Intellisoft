/**
 * Import intellisoft-blog-all-100 into content/blog (file store).
 * Exact Markdown → HTML. Author: Intellisoft Team.
 * published_at: one post per day from 2023-07-10 at 10:30 IST.
 * Draft if any non-blog internal link target is missing.
 *
 * Run: node scripts/import-blog-all-100.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { marked } from "marked";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PKG = path.join(ROOT, "content", "blog-all-100");
const OUT_DIR = path.join(ROOT, "content", "blog");
const OUT_POSTS = path.join(OUT_DIR, "posts");
const MANIFEST_PATH = path.join(PKG, "manifest.json");

const AUTHOR = "Intellisoft Team";
const START = new Date("2023-07-10T05:00:00.000Z"); // 10:30 Asia/Kolkata

marked.setOptions({ gfm: true, breaks: false });

function read(p) {
  return fs.readFileSync(p, "utf8");
}

function write(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data, "utf8");
}

function slugifyCategory(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseFrontMatter(raw) {
  if (!raw.startsWith("---")) return { meta: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end < 0) return { meta: {}, body: raw };
  const fm = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\r?\n/, "");
  const meta = {};
  for (const line of fm.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    meta[m[1]] = v;
  }
  return { meta, body };
}

function stripLeadingH1(md) {
  return md.replace(/^#\s+[^\n]+\n+/, "");
}

function preprocessChecklists(md) {
  return md.replace(/^- \[ \]\s+/gm, "- ☐ ");
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wordCountFromHtml(html) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return 0;
  return text.split(" ").length;
}

function readingTimeMin(html) {
  return Math.max(1, Math.ceil(wordCountFromHtml(html) / 200));
}

function publishedAtForIndex(i) {
  const d = new Date(START);
  d.setUTCDate(START.getUTCDate() + i);
  return d.toISOString();
}

function rewritePublicUrls(value) {
  return String(value)
    .replace(/\/get-a-quote\.html/gi, "/enquiry")
    .replace(/\/get-a-quote(?=["'#?\s])/gi, "/enquiry")
    .replace(/\/services\.html/gi, "/services")
    .replace(/\/projects\.html/gi, "/projects");
}

function loadJson(p) {
  return JSON.parse(read(p));
}

const servicePages = loadJson(path.join(ROOT, "assets", "data", "intellisoft-service-pages.json"));
const services = loadJson(path.join(ROOT, "assets", "data", "services.json"));
const serviceSlugs = new Set([
  ...(servicePages.practices || []).map((p) => p.slug),
  ...(servicePages.services || []).map((s) => s.slug),
]);
const platformIds = new Set((services.platforms || []).map((p) => p.id));
const blogSlugs = new Set();

function trimmedSafeBlogSlug(clean) {
  return clean.replace(/^\//, "").replace(/^blog\//, "").replace(/\/$/, "");
}

function pathExists(relUrl) {
  const rewritten = rewritePublicUrls(relUrl);
  const clean = rewritten.split("?")[0].replace(/\\/g, "/");
  if (!clean || clean === "/") return true;
  if (clean.startsWith("/blog/")) {
    const slug = trimmedSafeBlogSlug(clean);
    return blogSlugs.has(slug);
  }
  const trimmed = clean.replace(/^\//, "").replace(/\/$/, "");
  if (trimmed === "enquiry") {
    return fs.existsSync(path.join(ROOT, "src", "app", "(public)", "enquiry", "page.tsx"));
  }
  if (trimmed === "projects") {
    return fs.existsSync(path.join(ROOT, "src", "app", "(public)", "projects", "page.tsx"));
  }
  if (trimmed === "services") {
    return fs.existsSync(path.join(ROOT, "src", "app", "(public)", "services", "page.tsx"));
  }
  if (trimmed.startsWith("services/")) {
    return serviceSlugs.has(trimmed.split("/")[1]);
  }
  if (trimmed.startsWith("platforms/")) {
    return platformIds.has(trimmed.split("/")[1]);
  }
  return fs.existsSync(path.join(ROOT, "src", "app", "(public)", trimmed, "page.tsx"));
}

function decodeHtmlEntities(input) {
  return String(input)
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/gi, "&");
}

function extractFaqs(html) {
  const faqs = [];
  const idx = html.search(/<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i);
  if (idx < 0) return faqs;
  const section = html.slice(idx);
  const re = /<p><strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(section))) {
    const q = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, "").trim());
    const a = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    if (q && a) faqs.push({ question: q, answer: a });
  }
  return faqs;
}

function featuredPicture(fi, { priority = false } = {}) {
  if (!fi) return "";
  const loading = priority ? `fetchpriority="high" decoding="async"` : `loading="lazy" decoding="async"`;
  return `<picture>
  <source srcset="${escapeHtml(fi.hero_webp)}" type="image/webp">
  <img src="${escapeHtml(fi.hero_jpg)}" alt="${escapeHtml(fi.alt || "")}" width="1200" height="630" ${loading}>
</picture>`;
}

function restoreLeadingH1(title, html) {
  const h1 = `<h1>${escapeHtml(title)}</h1>\n`;
  if (/^<h1[\s>]/i.test(html.trim())) return html;
  return h1 + html;
}

const report = {
  generatedAt: new Date().toISOString(),
  author: AUTHOR,
  schedule: "One post per day from 2023-07-10 at 10:30 IST",
  missingLinkedPages: {},
  draftPosts: [],
  publishedPosts: [],
  contentQuestions: [],
};

const manifest = JSON.parse(read(MANIFEST_PATH));
for (const entry of manifest.posts || []) {
  if (entry.slug) blogSlugs.add(entry.slug);
}
fs.mkdirSync(OUT_POSTS, { recursive: true });

const indexPosts = [];
const categoriesMap = new Map();
const relatedByService = {};

manifest.posts.forEach((entry, i) => {
  const mdPath = path.join(PKG, "posts", entry.file);
  if (!fs.existsSync(mdPath)) {
    report.contentQuestions.push(`Missing file ${entry.file}`);
    return;
  }
  const raw = read(mdPath);
  const { meta, body } = parseFrontMatter(raw);

  const mdBody = preprocessChecklists(stripLeadingH1(body));
  let html = marked.parse(mdBody);
  html = html.replace(/\srel="nofollow"/gi, "");
  html = rewritePublicUrls(html);
  html = restoreLeadingH1(entry.title || meta.title, html);

  const links = (entry.internal_links || []).map((link) => rewritePublicUrls(link));
  const missing = [];
  for (const link of links) {
    if (!pathExists(link)) {
      missing.push(link);
      const base = link.split("?")[0];
      if (!report.missingLinkedPages[base]) report.missingLinkedPages[base] = [];
      if (!report.missingLinkedPages[base].includes(entry.slug)) {
        report.missingLinkedPages[base].push(entry.slug);
      }
    }
  }

  const status = missing.length ? "draft" : "published";
  const publishedAt = publishedAtForIndex(i);
  const category = entry.category || meta.category || "General";
  const categorySlug = slugifyCategory(category);
  categoriesMap.set(categorySlug, category);

  const fi = entry.featured_image || {};
  const post = {
    title: entry.title || meta.title,
    slug: entry.slug || meta.slug,
    metaTitle: entry.meta_title || meta.meta_title,
    metaDescription: entry.meta_description || meta.meta_description,
    excerpt: entry.meta_description || meta.meta_description || "",
    category,
    categorySlug,
    author: AUTHOR,
    targetKeyword: entry.target_keyword || meta.target_keyword || "",
    linksTo: links,
    status,
    noindex: status === "draft",
    publishedAt,
    updatedAt: publishedAt,
    readingTimeMin: readingTimeMin(html),
    bodyHtml: html,
    featuredImage: fi,
    featuredHtml: featuredPicture(fi, { priority: true }),
    cardImage: {
      webp: fi.card_webp,
      jpg: fi.card_jpg,
      width: fi.card_width || 800,
      height: fi.card_height || 500,
      alt: fi.alt || entry.title,
    },
    faqs: extractFaqs(html),
    canonicalPath: `/blog/${entry.slug}/`,
    ogImage: fi.og_image || `https://www.intellisoft.in${fi.hero_jpg || ""}`,
    batch: entry.batch,
    sourceFile: entry.file,
    missingLinks: missing,
  };

  write(path.join(OUT_POSTS, `${post.slug}.json`), JSON.stringify(post, null, 2));

  indexPosts.push({
    slug: post.slug,
    title: post.title,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    excerpt: post.excerpt,
    category: post.category,
    categorySlug: post.categorySlug,
    author: post.author,
    status: post.status,
    noindex: post.noindex,
    publishedAt: post.publishedAt,
    readingTimeMin: post.readingTimeMin,
    cardImage: post.cardImage,
    ogImage: post.ogImage,
    linksTo: post.linksTo,
    canonicalPath: post.canonicalPath,
  });

  if (status === "published") report.publishedPosts.push(post.slug);
  else report.draftPosts.push({ slug: post.slug, missing });

  for (const link of post.linksTo) {
    const base = link.split("?")[0].replace(/\/$/, "") + "/";
    if (!base.startsWith("/services/") && !base.startsWith("/platforms/")) continue;
    if (!relatedByService[base]) relatedByService[base] = [];
    if (status === "published" && relatedByService[base].length < 3) {
      relatedByService[base].push({
        slug: post.slug,
        title: post.title,
        path: post.canonicalPath,
        cardImage: post.cardImage,
      });
    }
  }
});

indexPosts.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

const categories = [...categoriesMap.entries()]
  .map(([slug, name]) => ({ slug, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

write(
  path.join(OUT_DIR, "index.json"),
  JSON.stringify(
    {
      generatedAt: report.generatedAt,
      author: AUTHOR,
      total: indexPosts.length,
      published: report.publishedPosts.length,
      drafts: report.draftPosts.length,
      categories,
      posts: indexPosts,
    },
    null,
    2
  )
);

write(path.join(OUT_DIR, "related-by-service.json"), JSON.stringify(relatedByService, null, 2));

const lastDate = publishedAtForIndex(manifest.posts.length - 1).slice(0, 10);
const reportMd = `# Blog link report

Generated: ${report.generatedAt}

## Author
All posts imported as **${AUTHOR}** (placeholder \`[Author name]\` replaced at import only).

## Schedule
One post per day from **10 July 2023** at 10:30 IST. Through post ${manifest.posts.length} → **${lastDate}**.

## Published (${report.publishedPosts.length})
${report.publishedPosts.map((s) => `- \`${s}\``).join("\n") || "_None_"}

## Drafts — missing linked pages (${report.draftPosts.length})
${
  report.draftPosts.length
    ? report.draftPosts.map((d) => `- \`${d.slug}\`: ${d.missing.join(", ")}`).join("\n")
    : "_None_"
}

## Missing linked pages
${
  Object.keys(report.missingLinkedPages).length
    ? Object.entries(report.missingLinkedPages)
        .map(([url, slugs]) => `- \`${url}\` ← ${slugs.join(", ")}`)
        .join("\n")
    : "_None_"
}

## Content questions
${report.contentQuestions.length ? report.contentQuestions.map((q) => `- ${q}`).join("\n") : "_None_"}
`;

write(path.join(ROOT, "BLOG_LINK_REPORT.md"), reportMd);

console.log(
  `Imported ${indexPosts.length} posts → content/blog (${report.publishedPosts.length} published, ${report.draftPosts.length} drafts)`
);
console.log(`Last date: ${lastDate}`);
console.log(`Report: BLOG_LINK_REPORT.md`);
