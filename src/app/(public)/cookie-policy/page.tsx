import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Cookie Policy | Intellisoft",
  description:
    "How the Intellisoft website uses cookies and similar technologies, and how visitors may manage those preferences.",
  url: absUrl("cookie-policy"),
});

export default function CookiePolicyPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("cookie-policy")} />
    </main>
  );
}
