import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/content";
import { SITEMAP_INDEX_PATHS } from "@/lib/public-sitemaps";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

const PRIVATE_PATHS = [
  "/workspace",
  "/workspace/",
  "/api",
  "/api/",
  "/thank-you",
  "/maintenance",
  "/404",
];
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
    sitemap: [absUrl("sitemap.xml"), ...SITEMAP_INDEX_PATHS.map((path) => absUrl(path))],
  };
}
