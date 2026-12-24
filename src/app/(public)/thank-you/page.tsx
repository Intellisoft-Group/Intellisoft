import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thank You | Intellisoft",
  description: "Thank you for contacting Intellisoft. Our team will respond shortly.",
  alternates: { canonical: absUrl("thank-you") },
  robots: { index: false, follow: false },
};

export default function ThankYouPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("thank-you")} />
    </main>
  );
}
