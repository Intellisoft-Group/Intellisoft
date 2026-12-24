import type { MetadataRoute } from "next";
import { absUrl } from "@/lib/content";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (await maintenanceModeOn()) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/workspace/", "/api/"],
      },
    ],
    sitemap: [absUrl("sitemap.xml"), absUrl("sitemap-india.xml"), absUrl("sitemap-india-services.xml")],
  };
}
