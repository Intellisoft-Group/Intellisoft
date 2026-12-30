import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Terms of Service | Intellisoft",
  description:
    "Terms governing use of the Intellisoft website, submission of enquiries and engagement with the company.",
  url: absUrl("terms-of-service"),
});

export default function TermsOfServicePage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("terms-of-service")} />
    </main>
  );
}
