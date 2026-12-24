import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service | Intellisoft",
  description: "Terms governing use of Intellisoft websites and services.",
  alternates: { canonical: absUrl("terms-of-service") },
};

export default function TermsOfServicePage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("terms-of-service")} />
    </main>
  );
}
