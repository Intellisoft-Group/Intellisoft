import Link from "next/link";
import { FaqList } from "@/components/public/FaqList";
import { cleanHref, mediaUrl } from "@/lib/public-media";
import {
  type PracticePage,
  type ServicePage,
  type ServiceProcessStep,
} from "@/lib/service-pages";

function SpecTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: [string, string] | [string, string, string];
  rows: string[][];
}) {
  return (
    <div className="svc-table-wrap">
      <table className="svc-spec-table" aria-label={caption}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, index) => (
                <td key={`${headers[index]}-${cell}`} data-label={headers[index]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ServiceDetailView({
  kind,
  service,
  practice,
  process,
}: {
  kind: "service" | "practice";
  service?: ServicePage;
  practice?: PracticePage;
  process?: ServiceProcessStep[];
}) {
  const item = kind === "service" ? service! : practice!;
  const images = item.images;
  const faqs = (item.faqs || []).map((f) => ({ q: f.question, a: f.answer }));
  const ctaHref = cleanHref(item.cta?.href || item.cta?.primary_url || "/enquiry");
  const delivery = (item.process?.length ? item.process : process) || [];
  const included = kind === "service" ? service?.whats_included || [] : [];
  const includeRows = Math.max(1, Math.ceil(included.length / 2));

  return (
    <>
      <section
        className={
          kind === "practice" ? "page-hero service-hero prac-hero" : "page-hero service-hero svc-detail-hero"
        }
      >
        <div className="container">
          <h1>{item.h1}</h1>
          {item.lead ? <p className="service-hero-lead">{item.lead}</p> : null}
        </div>
      </section>

      <section className="section svc-detail-section">
        <div className="container service-content svc-detail">
          {images?.card_jpg || images?.card_webp || item.intro ? (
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
                    />
                  </picture>
                </figure>
              ) : null}
              {item.intro ? (
                <div className="svc-intro-copy">
                  <p className="svc-intro-kicker">Overview</p>
                  <p className="svc-prose">{item.intro}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {included.length ? (
            <div className="svc-block">
              <h2>What&apos;s included</h2>
              <ol
                className="svc-include-list svc-include-numbered"
                style={{ ["--include-rows" as string]: includeRows }}
              >
                {included.map((row, i) => (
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

          {delivery.length ? (
            <div className="svc-block">
              <h2>How we deliver</h2>
              <SpecTable
                caption="Delivery stages"
                headers={["Stage", "What happens", "Outcome"]}
                rows={delivery.map((step) => [step.step, step.text, step.outcome || "Agreed next step"])}
              />
            </div>
          ) : null}

          {faqs.length ? (
            <div className="svc-block">
              <h2>Frequently asked questions</h2>
              <FaqList items={faqs} />
            </div>
          ) : null}

          <div className="svc-block svc-block--cta svc-cta-block">
            <div className="svc-cta-copy">
              <h2>{item.cta?.heading || item.cta?.title || "Partner with Intellisoft"}</h2>
              <p>
                {item.cta?.text ||
                  "Tell us about your project — we will respond with a clear plan, timeline, and estimate."}
              </p>
            </div>
            <Link className="btn btn-primary" href={ctaHref}>
              Send an Enquiry
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
