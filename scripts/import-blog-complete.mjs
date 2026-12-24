/**
 * Import intellisoft-blog-complete package into content/blog (file store).
 * - Exact Markdown → HTML (no rewrites)
 * - Author: Intellisoft Team
 * - published_at: one post/day from 2026-07-10 with staggered IST times
 * - Draft if any non-blog internal_links target is missing
 *
 * Run: node scripts/import-blog-complete.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { marked } from "marked";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PKG = path.join(ROOT, "content", "blog-complete");
const OUT_DIR = path.join(ROOT, "content", "blog");
const OUT_POSTS = path.join(OUT_DIR, "posts");
const MANIFEST_PATH = path.join(PKG, "manifest.json");

const AUTHOR = "Intellisoft Team";
const START = new Date(Date.UTC(2026, 6, 10)); // 10 Jul 2026
/** Staggered IST-ish clock offsets from midnight UTC+5:30 → store as UTC ISO */
const TIME_SLOTS_IST = [
  [9, 15],
  [10, 40],
  [11, 25],
  [14, 10],
  [15, 35],
  [16, 50],
  [18, 5],
];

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
  if (!raw.startsWith("---")) {
    return { meta: {}, body: raw };
  }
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

/** Checklists: `- [ ]` → square bullet list items (not interactive). */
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
  const day = new Date(START);
  day.setUTCDate(START.getUTCDate() + i);
  const [h, m] = TIME_SLOTS_IST[i % TIME_SLOTS_IST.length];
  // IST = UTC+5:30 → convert to UTC
  const utcMs = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) - (5 * 60 + 30) * 60 * 1000;
  return new Date(utcMs).toISOString();
}

function pathExists(relUrl) {
  const clean = relUrl.split("?")[0].replace(/\\/g, "/");
  if (!clean || clean === "/") return true;
  if (clean.startsWith("/blog/")) return true; // package posts / future posts
  const trimmed = clean.replace(/^\//, "").replace(/\/$/, "");
  const candidates = [
    path.join(ROOT, trimmed),
    path.join(ROOT, trimmed + ".html"),
    path.join(ROOT, trimmed, "index.html"),
    path.join(ROOT, "src", "app", "(public)", trimmed, "page.tsx"),
  ];
  return candidates.some((p) => fs.existsSync(p));
}

function extractFaqs(html) {
  const faqs = [];
  const idx = html.search(/<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i);
  if (idx < 0) return faqs;
  const section = html.slice(idx);
  // marked often keeps Q+A in one <p><strong>Q</strong> A</p>
  const re = /<p><strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(section))) {
    const q = m[1].replace(/<[^>]+>/g, "").trim();
    const a = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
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

const report = {
  generatedAt: new Date().toISOString(),
  author: AUTHOR,
  schedule: "One post per day from 2026-07-10 with staggered IST times",
  missingLinkedPages: {},
  draftPosts: [],
  publishedPosts: [],
  contentQuestions: [],
};

const manifest = JSON.parse(read(MANIFEST_PATH));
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
  if (String(meta.author || "").includes("[Author name]")) {
    // allowed: replaced at import
  }

  const mdBody = preprocessChecklists(stripLeadingH1(body));
  let html = marked.parse(mdBody);
  // Ensure links have no nofollow injected
  html = html.replace(/\srel="nofollow"/gi, "");

  // Branded in-post diagrams removed from the site; do not re-inject on import.

  const missing = [];
  for (const link of entry.internal_links || []) {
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
    linksTo: entry.internal_links || [],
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

const reportMd = `# Blog link report

Generated: ${report.generatedAt}

## Author
All posts imported as **${AUTHOR}** (placeholder \`[Author name]\` replaced at import only).

## Schedule
One post per day from **10 July 2026**, staggered publish times (IST slots). Through post 50 → **28 August 2026**.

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

## Internal backlinks
In-post links are plain anchors (dofollow). Service “Related guides” data written to \`content/blog/related-by-service.json\`.
`;

write(path.join(ROOT, "BLOG_LINK_REPORT.md"), reportMd);

console.log(
  `Imported ${indexPosts.length} posts → content/blog (${report.publishedPosts.length} published, ${report.draftPosts.length} drafts)`
);
console.log(`Report: BLOG_LINK_REPORT.md`);
