import type { Metadata } from "next";
import Link from "next/link";
import { ServicePracticeIcon } from "@/components/public/ServicePracticeIcon";
import { absUrl } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";
import { publicShareMetadata } from "@/lib/public-metadata";
import { getServicePagesPack } from "@/lib/service-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const pack = getServicePagesPack();
  return publicShareMetadata({
    title: pack.overview?.meta_title || "Technology Capabilities | Intellisoft",
    description:
      pack.overview?.meta_description ||
      "Intellisoft delivers software, applications, artificial intelligence, cloud platforms and managed IT for organisations.",
    url: absUrl("services"),
  });
}

export default async function ServicesHubPage() {
  const pack = getServicePagesPack();
  const overview = pack.overview;
  const serviceBySlug = new Map(pack.services.map((service) => [service.slug, service]));

  return (
    <main data-page="services">
      <section className="page-hero svc-overview-hero">
        <div className="container">
          <h1>{overview?.h1 || "Technology capabilities for organisations"}</h1>
          <p>
            {overview?.intro ||
              "Intellisoft plans, builds and supports software, digital products, cloud systems and managed IT for organisations."}
          </p>
        </div>
      </section>

      <section className="section svc-catalogue-section">
        <div className="container">
          <div className="svc-practice-stack">
            {pack.practices.map((practice) => (
              <article className="svc-practice-panel" id={practice.slug} key={practice.slug}>
                <h2 className="svc-practice-title">
                  <Link href={`/services/${practice.slug}`}>
                    <ServicePracticeIcon slug={practice.slug} />
                    <span>{practice.name}</span>
                  </Link>
                </h2>
                <ul className="svc-hub-list svc-hub-cards">
                  {(practice.services || []).map((svc) => {
                    const detail = serviceBySlug.get(svc.slug);
                    const image = detail?.images?.card_webp || detail?.images?.card_jpg;
                    return (
                      <li key={svc.slug}>
                        <Link href={`/services/${svc.slug}`}>
                          {image ? (
                            <img
                              src={mediaUrl(image)}
                              alt={detail?.images?.alt || svc.name}
                              width={800}
                              height={500}
                              loading="lazy"
                              decoding="async"
                            />
                          ) : null}
                          <span>{svc.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section svc-cta-section">
        <div className="container">
          <div className="svc-cta-band">
            <div>
              <h2>Discuss your requirement</h2>
              <p>Share the outcome you need and we will recommend a clear next step.</p>
            </div>
            <div className="svc-cta-band-actions">
              <Link className="btn btn-primary" href="/enquiry">
                Send an Enquiry
              </Link>
              <Link className="btn btn-secondary" href="/contact">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
