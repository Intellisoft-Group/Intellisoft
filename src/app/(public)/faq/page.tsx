import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "FAQ | Intellisoft",
  description:
    "Answers on Intellisoft capabilities, project delivery, timelines, post-launch support and how an engagement begins.",
  url: absUrl("faq"),
});

export default function FaqPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("faq")} />
    </main>
  );
}
