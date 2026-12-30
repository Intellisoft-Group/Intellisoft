import { sitemapIndexXml, sitemapResponse } from "@/lib/public-sitemaps";

export const dynamic = "force-dynamic";

export function GET() {
  return sitemapResponse(sitemapIndexXml());
}
