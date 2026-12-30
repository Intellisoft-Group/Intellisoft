import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Privacy Policy | Intellisoft",
  description:
    "How Intellisoft collects, uses, stores and protects personal information on this website and during client engagements.",
  url: absUrl("privacy-policy"),
});

export default function PrivacyPolicyPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("privacy-policy")} />
    </main>
  );
}
