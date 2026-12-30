import { projectSitemapEntries, sitemapResponse, sitemapXml } from "@/lib/public-sitemaps";

export const dynamic = "force-dynamic";

export async function GET() {
  return sitemapResponse(sitemapXml(await projectSitemapEntries()));
}
