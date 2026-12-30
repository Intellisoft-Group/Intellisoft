import { blogSitemapEntries, sitemapResponse, sitemapXml } from "@/lib/public-sitemaps";

export const dynamic = "force-dynamic";

export function GET() {
  return sitemapResponse(sitemapXml(blogSitemapEntries()));
}
