import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cookie Policy | Intellisoft",
  description: "How Intellisoft uses cookies and similar technologies on our website.",
  alternates: { canonical: absUrl("cookie-policy") },
};

export default function CookiePolicyPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("cookie-policy")} />
    </main>
  );
}
