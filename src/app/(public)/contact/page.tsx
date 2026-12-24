import type { Metadata } from "next";
import { Suspense } from "react";
import { InquiryForm } from "@/components/public/InquiryForm";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us | Intellisoft",
  description: "Get in touch with Intellisoft — talk to our technology team about software, cloud, AI and IT support.",
  alternates: { canonical: absUrl("contact") },
};

export default async function ContactPage() {
  const site = await getContent<{
    company?: { email?: string; phone?: string; whatsapp?: string; social?: Record<string, string> };
  }>("site");
  const company = site.company || {};

  return (
    <main data-page="contact">
      <PageHero
        title="Get in touch"
        lead="Connect with our technology experts to discuss how to improve your operations."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Contact" },
        ]}
      />
      <section className="section">
        <div className="container split">
          <div className="split-copy split-copy--form">
            <div className="eyebrow">Message us</div>
            <h2>We&apos;d love to hear from you</h2>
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
              {company.phone ? (
                <div className="contact-card">
                  <h3>Phone</h3>
                  <p>
                    <a href={`tel:${company.phone.replace(/\s/g, "")}`}>{company.phone}</a>
                  </p>
                </div>
              ) : null}
              {company.whatsapp || company.phone ? (
                <div className="contact-card">
                  <h3>WhatsApp</h3>
                  <p>
                    <a
                      href={`https://wa.me/${(company.whatsapp || company.phone || "").replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {company.phone || "+91 9705134869"}
                    </a>
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
