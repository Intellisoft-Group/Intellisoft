import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Intellisoft",
  description: "Answers about Intellisoft's services, how we work, and how to start a project.",
  alternates: { canonical: absUrl("faq") },
};

export default function FaqPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("faq")} />
    </main>
  );
}
