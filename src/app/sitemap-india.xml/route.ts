import { indiaPublicPath, listPublishedIndiaPages } from "@/lib/india-pages";
import { publishChecks } from "@/lib/india-parse";
import { absUrl } from "@/lib/content";

export const dynamic = "force-dynamic";

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET() {
  const pages = (await listPublishedIndiaPages()).filter(
    (page) =>
      page.pageType === "city" &&
      publishChecks(page).ok
  );
  const body = pages
    .map((page) => {
      const lastmod = page.lastUpdated || new Date().toISOString().slice(0, 10);
      return `  <url><loc>${xmlEscape(absUrl(indiaPublicPath(page.url).replace(/^\//, "")))}</loc><lastmod>${xmlEscape(lastmod)}</lastmod></url>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
