import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/content";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

const PRIVATE_PATHS = ["/workspace/", "/api/"];
const CRAWLERS = [
  "*",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Google-Extended",
  "Bytespider",
  "CCBot",
  "anthropic-ai",
  "PerplexityBot",
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (await maintenanceModeOn()) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: PRIVATE_PATHS,
    })),
    sitemap: [absUrl("sitemap.xml"), absUrl("sitemap-india.xml"), absUrl("sitemap-india-services.xml")],
  };
}
