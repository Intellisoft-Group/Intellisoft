import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryForm } from "@/components/public/InquiryForm";
import { PageHero } from "@/components/public/PageHero";
import { SocialLinks } from "@/components/public/SocialLinks";
import { absUrl, getContent } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Contact | Intellisoft",
  description:
    "Contact Intellisoft to discuss software, cloud platforms, managed IT and related technology requirements.",
  url: absUrl("contact"),
});

export default async function ContactPage() {
  const site = await getContent<{
    company?: { email?: string; social?: Record<string, string> };
  }>("site");
  const company = site.company || {};

  return (
    <main data-page="contact">
      <PageHero
        title="Contact Intellisoft"
        lead="Tell us about the software, cloud system or IT support your organisation needs. We reply with a clear next step."
      />
      <section className="section" data-page="contact">
        <div className="container split">
          <div className="split-copy split-copy--form">
            <div className="eyebrow">Enquiry</div>
            <h2>Send us a message</h2>
            <Suspense fallback={<p>Loading form…</p>}>
              <InquiryForm formType="contact" />
            </Suspense>
          </div>
          <div>
            <div className="contact-cards">
              {company.email ? (
                <div className="contact-card">
                  <h3>Email</h3>
                  <p>
                    <a href={`mailto:${company.email}`}>{company.email}</a>
                  </p>
                </div>
              ) : null}
              <div className="contact-card">
                <h3>Social media</h3>
                <SocialLinks tone="light" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
