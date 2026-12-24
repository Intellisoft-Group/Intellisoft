/**
 * Shared helpers for Intellisoft build scripts.
 * Used by build-services.mjs, generate-seo-pages.mjs, prerender.mjs and verify-seo.mjs.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SITE_URL = "https://www.intellisoft.in";
export const TODAY = new Date().toISOString().slice(0, 10);

export function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}

export function writeJson(rel, data) {
  fs.writeFileSync(path.join(ROOT, rel), JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function writeText(rel, text) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, "utf8");
}

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** JSON for embedding inside a <script type="application/ld+json"> block. */
export function ldJson(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

/**
 * Absolute clean URL for a site-relative file path or folder, e.g.
 * "services/seo/index.html" or "services/seo/" -> https://…/services/seo
 * "about.html" -> https://…/about, "index.html" or "" -> https://…/
 */
export function absUrl(pathname) {
  let clean = pathname.replace(/^\//, "").replace(/\/index\.html$/, "").replace(/^index\.html$/, "");
  clean = clean.replace(/\.html$/, "").replace(/\/+$/, "");
  return clean === "" ? `${SITE_URL}/` : `${SITE_URL}/${clean}`;
}

/** Site-wide Organization @id, referenced by every schema block. */
export const ORG_ID = `${SITE_URL}/#organization`;

/**
 * Full document shell for generated pages. Uses root-absolute asset and link paths,
 * so the same markup works at any depth.
 */
export function pageShell({
  title,
  description,
  canonical,
  page,
  breadcrumbs = [],
  schemas = [],
  body,
  robots = "index, follow",
  ogImage = `${SITE_URL}/assets/images/logo-icon.png`,
  ogImageWidth = 1563,
  ogImageHeight = 1563,
  ogImageAlt = "Intellisoft",
}) {
  const crumbs = breadcrumbs.length
    ? [
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: b.name,
            item: b.item,
          })),
        },
      ]
    : [];
  const ld = [...crumbs, ...schemas]
    .map((obj) => `  <script type="application/ld+json">${ldJson(obj)}</script>`)
    .join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="copyright" content="© Intellisoft. All rights reserved." />
  <meta name="author" content="Intellisoft" />
  <meta name="robots" content="${robots}" />
  <meta name="description" content="${esc(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Intellisoft" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(ogImage)}" />
  <meta property="og:image:width" content="${esc(String(ogImageWidth))}" />
  <meta property="og:image:height" content="${esc(String(ogImageHeight))}" />
  <meta property="og:image:alt" content="${esc(ogImageAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(ogImage)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <title>${esc(title)}</title>
  <link rel="stylesheet" href="/assets/css/main.css?v=prac3" />
  <link rel="icon" href="/assets/images/logo-icon.png" />
${ld}
</head>
<body data-page="${esc(page)}">
  <header class="site-header">
    <div class="container header-inner">
      <a class="logo" href="/index.html" aria-label="Intellisoft home"><img class="logo-img logo-header" src="/assets/images/logo.svg" alt="Intellisoft" width="160" height="40" /></a>
      <nav class="nav-desktop" data-nav data-nav-render aria-label="Primary"></nav>
      <div class="header-actions">
        <a class="btn btn-secondary" href="/contact.html">Contact</a>
        <a class="btn btn-primary" href="/get-a-quote.html">Get a Quote</a>
        <button class="menu-toggle" type="button" aria-label="Open menu"><span></span></button>
      </div>
    </div>
  </header>
  <div class="mobile-nav" data-mobile-nav data-nav-render></div>
  <main>
${body}
  </main>
  <footer class="site-footer" data-footer-render></footer>
  <script src="/assets/js/data-loader.js"></script>
  <script src="/assets/js/protection.js"></script>
  <script src="/assets/js/main.js"></script>
</body>
</html>
`;
}

/** Breadcrumb trail rendered visibly, matching the existing page-hero markup. */
export function breadcrumbHtml(items) {
  return items
    .map((b, i) => (b.href && i < items.length - 1 ? `<a href="${b.href}">${esc(b.name)}</a>` : esc(b.name)))
    .join(" / ");
}

/** Four-step process shared across all engagements (from site.json aboutPage.process). */
export function processHtml(steps) {
  return `<ol class="service-deliver-grid">
${steps
  .map((s) => `          <li><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></li>`)
  .join("\n")}
        </ol>`;
}

/** Normalize FAQ objects that use either {q,a} or {question,answer}. */
export function normalizeFaqs(faqs) {
  return (faqs || []).map((f) => ({
    q: f.q || f.question || "",
    a: f.a || f.answer || "",
  }));
}

/** FAQ block markup (visible) — schema is emitted separately with the same Q&A. */
export function faqHtml(faqs) {
  const items = normalizeFaqs(faqs);
  return `<div class="faq-list">
${items
  .map(
    (f) => `          <details class="faq-item">
            <summary>${esc(f.q)}</summary>
            <p>${esc(f.a)}</p>
          </details>`
  )
  .join("\n")}
        </div>`;
}

export function faqSchema(faqs) {
  const items = normalizeFaqs(faqs);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Trim a string to a maximum length at a word boundary, for meta descriptions. */
export function truncate(text, max) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\-–—]+$/, "") + "…";
}
