import type { Metadata } from "next";
import { absUrl } from "@/lib/content";
import { indiaPublicPath, type IndiaPageRecord } from "@/lib/india-parse";

export function indiaMetadata(page: IndiaPageRecord | null): Metadata {
  if (!page) return { title: "Page Not Found | Intellisoft", robots: { index: false, follow: false } };
  const canonical = absUrl(indiaPublicPath(page.url).replace(/^\//, ""));
  const image = page.ogImage ? absUrl(page.ogImage.replace(/^\//, "")) : undefined;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonical,
      type: "website",
      images: image ? [{ url: image, width: 1200, height: 630, alt: page.imageAlt || page.h1 }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
      images: image ? [image] : undefined,
    },
  };
}
