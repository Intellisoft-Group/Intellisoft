import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryForm } from "@/components/public/InquiryForm";
import { PageHero } from "@/components/public/PageHero";
import { absUrl } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Send an Enquiry | Intellisoft",
  description: "Request a quote from Intellisoft for software, websites, apps, cloud, AI or managed IT services.",
  alternates: { canonical: absUrl("enquiry") },
};

export default function EnquiryPage() {
  return (
    <main>
      <PageHero
        title="Send an enquiry"
        lead="Share your goals and constraints — we will respond with clear next steps, timeline guidance, and how we can help."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Enquiry" },
        ]}
      />
      <section className="section">
        <div className="container">
          <Suspense fallback={<p>Loading form…</p>}>
            <InquiryForm formType="quote" showCompany showService showBudget />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
