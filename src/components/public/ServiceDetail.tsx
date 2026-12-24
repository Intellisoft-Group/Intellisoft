import Link from "next/link";
import { FaqList } from "@/components/public/FaqList";
import { cleanHref, mediaUrl } from "@/lib/public-media";
import { getServicePagesPack, type PracticePage, type ServicePage } from "@/lib/service-pages";

export function ServiceDetailView({
  kind,
  service,
  practice,
  process,
}: {
  kind: "service" | "practice";
  service?: ServicePage;
  practice?: PracticePage;
  process?: { step: string; text: string }[];
}) {
  const item = kind === "service" ? service! : practice!;
  const images = item.images;
  const faqs = (item.faqs || []).map((f) => ({ q: f.question, a: f.answer }));
  const ctaHref = cleanHref(item.cta?.href || item.cta?.primary_url || "/enquiry");
  const serviceBySlug = new Map(getServicePagesPack().services.map((entry) => [entry.slug, entry]));

  return (
    <>
      <section
        className={
          kind === "practice" ? "page-hero service-hero prac-hero" : "page-hero service-hero svc-detail-hero"
        }
      >
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            {" / "}
            <Link href="/services">Services</Link>
            {" / "}
            {item.name}
          </div>
          <h1>{item.h1}</h1>
        </div>
      </section>

      <section className="section svc-detail-section">
        <div className="container service-content svc-detail">
          {(images?.card_jpg || images?.card_webp || item.intro) ? (
            <div className="svc-block svc-intro-block">
              {images?.card_jpg || images?.card_webp ? (
                <figure className="svc-detail-figure">
                  <picture>
                    {images.card_webp ? <source srcSet={mediaUrl(images.card_webp)} type="image/webp" /> : null}
                    <img
                      src={mediaUrl(images.card_jpg || images.card_webp)}
                      alt={images.alt || item.name}
                      width={800}
                      height={500}
                      decoding="async"
                      fetchPriority="high"
                    />
                  </picture>
                </figure>
              ) : null}
              {item.intro ? (
                <div className="svc-intro-copy">
                  <p className="svc-prose">{item.intro}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {kind === "practice" && practice?.services?.length ? (
            <div className="svc-block">
              <h2>Services in this practice</h2>
              <ul className="svc-hub-list svc-hub-cards prac-service-grid">
                {practice.services.map((s) => {
                  const detail = serviceBySlug.get(s.slug);
                  const image = detail?.images?.card_webp || detail?.images?.card_jpg;
                  return (
                    <li key={s.slug}>
                      <Link href={`/services/${s.slug}`}>
                        {image ? (
                          <img
                            src={mediaUrl(image)}
                            alt={detail?.images?.alt || s.name}
                            width={800}
                            height={500}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : null}
                        <span>{s.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {kind === "service" && service?.whats_included?.length ? (
            <div className="svc-block">
              <h2>What&apos;s included</h2>
              <ol className="svc-include-list svc-include-numbered">
                {service.whats_included.map((row, i) => (
                  <li key={row.title}>
                    <span className="svc-include-num" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3>{row.title}</h3>
                      <p>{row.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {item.benefits?.length ? (
            <div className="svc-block">
              <h2>Benefits for your business</h2>
              <div className="svc-outcome-list">
                {item.benefits.map((b) => (
                  <article className="svc-outcome-item" key={b.title}>
                    <h3>{b.title}</h3>
                    <p>{b.text}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {kind === "service" && service?.technologies?.length ? (
            <div className="svc-block">
              <h2>Technologies we use</h2>
              <div className="tech-chip-row">
                {service.technologies.map((t) => (
                  <span className="tech-chip" key={t}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {process?.length ? (
            <div className="svc-block">
              <h2>How we deliver</h2>
              <div className="process-grid">
                {process.map((p) => (
                  <article className="process-card" key={p.step}>
                    <h3>{p.step}</h3>
                    <p>{p.text}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {faqs.length ? (
            <div className="svc-block">
              <h2>Frequently asked questions</h2>
              <FaqList items={faqs} />
            </div>
          ) : null}

          <div className="svc-block svc-block--cta svc-cta-block">
            <h2>{item.cta?.heading || item.cta?.title || "Partner with Intellisoft"}</h2>
            <p>
              {item.cta?.text ||
                "Tell us about your project — we will respond with a clear plan, timeline, and estimate."}
            </p>
            <Link className="btn btn-primary" href={ctaHref}>
              {item.cta?.primary_label || item.cta?.button || "Get a quote"}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
