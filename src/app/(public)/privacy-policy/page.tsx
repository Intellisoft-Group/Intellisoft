import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy | Intellisoft",
  description: "How Intellisoft collects, uses, and protects your personal information.",
  alternates: { canonical: absUrl("privacy-policy") },
};

export default function PrivacyPolicyPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("privacy-policy")} />
    </main>
  );
}
