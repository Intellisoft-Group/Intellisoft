import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryForm } from "@/components/public/InquiryForm";
import { PageHero } from "@/components/public/PageHero";
import { absUrl } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Enquiry | Intellisoft",
  description:
    "Submit a technology enquiry to Intellisoft for software, applications, cloud platforms, artificial intelligence or managed IT.",
  url: absUrl("enquiry"),
});

export default function EnquiryPage() {
  return (
    <main data-page="enquiry">
      <PageHero
        title="Send an Enquiry"
        lead="Describe the requirement. We will reply with a recommended approach, timeline and clear next steps."
      />
      <section className="section" data-page="enquiry">
        <div className="container">
          <Suspense fallback={<p>Loading form…</p>}>
            <InquiryForm formType="quote" showCompany showService showBudget />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
