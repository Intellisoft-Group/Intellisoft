/**
 * Inject dofollow "Related guides" blocks into static service/platform pages
 * from content/blog/related-by-service.json
 *
 * Run: node scripts/inject-blog-related-guides.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const related = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "blog", "related-by-service.json"), "utf8")
);

const MARK_START = "<!-- blog-related-guides:start -->";
const MARK_END = "<!-- blog-related-guides:end -->";

function blockHtml(items) {
  const cards = items
    .map((item) => {
      const img =
        item.cardImage?.jpg || item.cardImage?.webp
          ? `<picture>
        ${item.cardImage.webp ? `<source srcset="${item.cardImage.webp}" type="image/webp">` : ""}
        <img src="${item.cardImage.jpg || item.cardImage.webp}" alt="${escapeAttr(item.cardImage.alt || item.title)}" width="${item.cardImage.width || 800}" height="${item.cardImage.height || 500}" loading="lazy" decoding="async">
      </picture>`
          : "";
      return `<article class="blog-related-card">
      <a href="${item.path}">
        ${img}
        <h3>${escapeHtml(item.title)}</h3>
      </a>
    </article>`;
    })
    .join("\n");

  return `${MARK_START}
<section class="section blog-related-guides" aria-label="Related guides">
  <div class="container">
    <h2 class="section-title">Related guides</h2>
    <p class="section-lead">Practical articles from the Intellisoft Blog.</p>
    <div class="blog-related-grid">${cards}</div>
  </div>
</section>
${MARK_END}`;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, "&quot;");
}

function fileForServiceUrl(urlPath) {
  const trimmed = urlPath.replace(/^\//, "").replace(/\/$/, "");
  const candidates = [
    path.join(ROOT, trimmed, "index.html"),
    path.join(ROOT, trimmed + ".html"),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

let updated = 0;
let skipped = 0;

for (const [serviceUrl, items] of Object.entries(related)) {
  if (!items?.length) continue;
  const file = fileForServiceUrl(serviceUrl);
  if (!file) {
    skipped++;
    continue;
  }
  let html = fs.readFileSync(file, "utf8");
  const block = blockHtml(items);
  if (html.includes(MARK_START)) {
    html = html.replace(new RegExp(`${MARK_START}[\\s\\S]*?${MARK_END}`), block);
  } else if (html.includes("</main>")) {
    html = html.replace("</main>", `${block}\n  </main>`);
  } else {
    skipped++;
    continue;
  }
  fs.writeFileSync(file, html, "utf8");
  updated++;
}

console.log(`Related guides injected into ${updated} pages (${skipped} skipped).`);
