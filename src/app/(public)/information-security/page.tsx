import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Information Security | Intellisoft",
  description: "Intellisoft information security commitment and practices.",
  alternates: { canonical: absUrl("information-security") },
};

export default function InformationSecurityPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("information-security")} />
    </main>
  );
}
