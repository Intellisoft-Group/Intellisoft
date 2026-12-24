/**
 * Reassign blog publishedAt: one article per day from 2023-07-10 (10:30 IST).
 * Rebuilds content/blog/index.json. Updates workspace_blog_posts when DATABASE_URL is set.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS_DIR = path.join(ROOT, "content", "blog", "posts");
const INDEX_PATH = path.join(ROOT, "content", "blog", "index.json");
const START = new Date("2023-07-10T05:00:00.000Z"); // 10:30 Asia/Kolkata

function loadDotEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function addDays(base, days) {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

loadDotEnv();

const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json"));
const entries = [];

for (const file of files) {
  const full = path.join(POSTS_DIR, file);
  const raw = JSON.parse(fs.readFileSync(full, "utf8"));
  if (!raw?.slug) {
    console.warn(`skip ${file}: missing slug`);
    continue;
  }
  entries.push({ file, full, raw });
}

entries.sort((a, b) => {
  const ta = new Date(a.raw.publishedAt || 0).getTime();
  const tb = new Date(b.raw.publishedAt || 0).getTime();
  if (ta !== tb) return ta - tb;
  return String(a.raw.slug).localeCompare(String(b.raw.slug));
});

const assignments = [];
for (let i = 0; i < entries.length; i++) {
  const { full, raw } = entries[i];
  const iso = addDays(START, i).toISOString();
  raw.publishedAt = iso;
  raw.updatedAt = iso;
  fs.writeFileSync(full, JSON.stringify(raw, null, 2) + "\n", "utf8");
  assignments.push({ slug: raw.slug, publishedAt: iso, status: raw.status });
  console.log(`${String(i + 1).padStart(2, "0")} ${iso.slice(0, 10)}  ${raw.slug}`);
}

// Rebuild index (newest first) — mirrors rebuildBlogIndexFromFiles
const indexPosts = [];
const catMap = new Map();
for (const file of fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json"))) {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, file), "utf8"));
    if (!raw?.slug) continue;
    const category = String(raw.category || "Insights");
    const categorySlug = String(raw.categorySlug || slugify(category));
    catMap.set(categorySlug, category);
    indexPosts.push({
      slug: raw.slug,
      title: raw.title,
      metaTitle: raw.metaTitle,
      metaDescription: raw.metaDescription,
      excerpt: raw.excerpt,
      category,
      categorySlug,
      author: raw.author || "Intellisoft Team",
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
    /* skip */
  }
}

indexPosts.sort((a, b) => {
  const ta = new Date(String(a.publishedAt || 0)).getTime();
  const tb = new Date(String(b.publishedAt || 0)).getTime();
  return tb - ta;
});

const published = indexPosts.filter((p) => p.status === "published").length;
const index = {
  generatedAt: new Date().toISOString(),
  author: "Intellisoft Team",
  total: indexPosts.length,
  published,
  drafts: indexPosts.length - published,
  categories: Array.from(catMap.entries())
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name)),
  posts: indexPosts,
};

fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + "\n", "utf8");
console.log(`\nIndex rebuilt: total=${index.total} published=${index.published} drafts=${index.drafts}`);
console.log(`First: ${assignments[0]?.publishedAt} (${assignments[0]?.slug})`);
console.log(`Last:  ${assignments[assignments.length - 1]?.publishedAt} (${assignments[assignments.length - 1]?.slug})`);
console.log(`Index newest: ${indexPosts[0]?.publishedAt} (${indexPosts[0]?.slug})`);

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.log("DATABASE_URL not set — skipped workspace_blog_posts sync.");
  process.exit(0);
}

try {
  const pg = await import("pg");
  const client = new pg.default.Client({ connectionString: dbUrl });
  await client.connect();
  let updated = 0;
  for (const a of assignments) {
    const res = await client.query(
      `UPDATE workspace_blog_posts SET published_at = $1, updated_at = $1 WHERE slug = $2`,
      [a.publishedAt, a.slug]
    );
    updated += res.rowCount || 0;
  }
  await client.end();
  console.log(`DB sync: updated ${updated} workspace_blog_posts row(s).`);
} catch (err) {
  console.warn("DB sync skipped:", err instanceof Error ? err.message : err);
}
