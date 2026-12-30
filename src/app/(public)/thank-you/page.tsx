import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Thank You | Intellisoft",
  description: "Intellisoft has received your message and will respond shortly.",
  url: absUrl("thank-you"),
  robots: { index: false, follow: false },
});

export default function ThankYouPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("thank-you")} />
    </main>
  );
}
