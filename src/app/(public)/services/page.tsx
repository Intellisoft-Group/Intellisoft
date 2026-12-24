import type { Metadata } from "next";
import Link from "next/link";
import { ServicePracticeIcon } from "@/components/public/ServicePracticeIcon";
import { absUrl } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";
import { getServicePagesPack } from "@/lib/service-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const pack = getServicePagesPack();
  return {
    title: pack.overview?.meta_title || "IT Services & Technology Solutions in India | Intellisoft",
    description:
      pack.overview?.meta_description ||
      "Software, AI, cloud, digital marketing and IT support from one technology partner.",
    alternates: { canonical: absUrl("services") },
  };
}

export default async function ServicesHubPage() {
  const pack = getServicePagesPack();
  const overview = pack.overview;
  const serviceBySlug = new Map(pack.services.map((service) => [service.slug, service]));

  return (
    <main data-page="services">
      <section className="page-hero svc-overview-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            {" / "}
            Services
          </div>
          <h1>{overview?.h1 || "Technology services for every stage of your business"}</h1>
          {overview?.intro ? <p>{overview.intro}</p> : null}
          <div className="svc-overview-cta">
            <Link className="btn btn-white" href="/enquiry">
              Get a free consultation
            </Link>
          </div>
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
              <h2>Need help choosing a service?</h2>
              <p>Tell us your goals — we will recommend the right practice and a clear next step.</p>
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
