/**
 * Merge published file-based blog posts + categories into sitemap.xml
 * (static sitemap is what production/.htaccess often serve).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.intellisoft.in";
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "blog", "index.json"), "utf8"));
const now = new Date();

function isPublic(p) {
  if (p.status !== "published" || p.noindex) return false;
  return new Date(p.publishedAt).getTime() <= now.getTime();
}

const publicPosts = index.posts.filter(isPublic);
const urls = [];

for (const cat of index.categories || []) {
  urls.push({
    loc: `${SITE}/blog/category/${cat.slug}/`,
    lastmod: now.toISOString().slice(0, 10),
    changefreq: "weekly",
    priority: "0.65",
  });
}

for (const p of publicPosts) {
  urls.push({
    loc: `${SITE}/blog/${p.slug}/`,
    lastmod: p.publishedAt.slice(0, 10),
    changefreq: "monthly",
    priority: "0.7",
  });
}

function upsertSitemap(filePath) {
  if (!fs.existsSync(filePath)) return false;
  let xml = fs.readFileSync(filePath, "utf8");
  // Remove prior blog post/category entries we manage
  xml = xml.replace(/\s*<url>\s*<loc>https:\/\/www\.intellisoft\.in\/blog\/(?:category\/)?[^<]+<\/loc>[\s\S]*?<\/url>/g, "");
  // Keep /blog index if present; ensure it exists
  if (!xml.includes(`${SITE}/blog</loc>`) && !xml.includes(`${SITE}/blog/</loc>`)) {
    /* ignore */
  }
  const blogXml = urls
    .map(
      (u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
    )
    .join("\n");
  xml = xml.replace(/\s*<\/urlset>\s*$/i, `\n${blogXml}\n</urlset>\n`);
  fs.writeFileSync(filePath, xml, "utf8");
  return true;
}

// Next.js serves src/app/sitemap.ts at /sitemap.xml. A file in public/ would conflict.
const targets = [path.join(ROOT, "sitemap.xml")];
for (const t of targets) {
  const ok = upsertSitemap(t);
  console.log(ok ? `Updated ${path.relative(ROOT, t)} (+${urls.length} blog URLs)` : `Skip missing ${t}`);
}
