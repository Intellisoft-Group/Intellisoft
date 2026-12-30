import type { Metadata } from "next";
import { absUrl } from "@/lib/content";

export const DEFAULT_SHARE_IMAGE = absUrl("assets/images/logo-icon.png");

export function absoluteShareUrl(image?: string | null): string {
  const raw = (image || "").trim();
  if (!raw) return DEFAULT_SHARE_IMAGE;
  if (/^https?:\/\//i.test(raw)) return raw;
  return absUrl(raw.replace(/^\//, ""));
}

export function blogShareImage(post: {
  cardImage?: { jpg?: string; webp?: string };
  ogImage?: string;
}): string {
  return absoluteShareUrl(post.cardImage?.jpg || post.cardImage?.webp || post.ogImage || null);
}

type ShareInput = {
  title: string;
  description?: string;
  url: string;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article";
  robots?: Metadata["robots"];
};

export function publicShareMetadata({
  title,
  description,
  url,
  image,
  imageAlt,
  type = "website",
  robots,
}: ShareInput): Metadata {
  const shareUrl = absoluteShareUrl(image);
  const alt = imageAlt || title;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots,
    openGraph: {
      title,
      description,
      url,
      type,
      siteName: "Intellisoft",
      images: [{ url: shareUrl, alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareUrl],
    },
  };
}
