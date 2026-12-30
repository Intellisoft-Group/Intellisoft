import { absUrl } from "@/lib/content";
import { listPublicPosts } from "@/lib/blog-content";

export const dynamic = "force-dynamic";

function escXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET() {
  const posts = listPublicPosts().slice(0, 20);
  const itemsXml = posts
    .map((p) => {
      const link = absUrl(`blog/${p.slug}/`);
      const pub = new Date(p.publishedAt).toUTCString();
      return `    <item>
      <title>${escXml(p.title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="true">${escXml(link)}</guid>
      <pubDate>${escXml(pub)}</pubDate>
      <description>${escXml(p.metaDescription || p.excerpt || "")}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Intellisoft Blog</title>
    <link>${escXml(absUrl("blog/"))}</link>
    <description>Intellisoft articles on websites, software, applications, artificial intelligence, cloud platforms and digital operations.</description>
    <language>en-in</language>
    <atom:link href="${escXml(absUrl("blog/feed.xml"))}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
