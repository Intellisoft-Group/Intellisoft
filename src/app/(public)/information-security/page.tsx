import type { Metadata } from "next";
import { HtmlFragment } from "@/components/public/HtmlFragment";
import { absUrl } from "@/lib/content";
import { readHtmlFragment } from "@/lib/html-fragment";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Information Security | Intellisoft",
  description:
    "Intellisoft information security commitments covering client data, production systems and website operations.",
  url: absUrl("information-security"),
});

export default function InformationSecurityPage() {
  return (
    <main>
      <HtmlFragment html={readHtmlFragment("information-security")} />
    </main>
  );
}
