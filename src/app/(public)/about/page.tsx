import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { cleanHref, mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us | Intellisoft",
  description:
    "Learn about Intellisoft — an IT company delivering software development, cloud systems, consulting, and outsourcing across India.",
  alternates: { canonical: absUrl("about") },
};

type SiteDoc = {
  media?: Record<string, string>;
  aboutPage?: {
    hero?: { title?: string; lead?: string };
    story?: { eyebrow?: string; title?: string; paragraphs?: string[]; missionTitle?: string; mission?: string };
    values?: { title: string; text: string }[];
    process?: { step: string; title: string; text: string }[];
    security?: { eyebrow?: string; title?: string; text?: string; cta?: string; href?: string };
  };
};

export default async function AboutPage() {
  const site = await getContent<SiteDoc>("site");
  const about = site.aboutPage || {};
  const story = about.story || {};
  const values = about.values || [];
  const process = about.process || [];
  const security = about.security;

  return (
    <main data-page="about">
      <PageHero
        title={about.hero?.title || "About Intellisoft"}
        lead={about.hero?.lead}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "About" },
        ]}
      />

      <section className="section">
        <div className="container split split-corporate">
          <div className="split-copy">
            <div className="eyebrow">{story.eyebrow || "Who we are"}</div>
            <h2>{story.title || "Practical technology, delivered with care"}</h2>
            {(story.paragraphs || []).map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            {story.mission ? (
              <>
                <h3>{story.missionTitle || "Our mission"}</h3>
                <p>{story.mission}</p>
              </>
            ) : null}
          </div>
          <div
            className="split-media-corporate"
            style={
              site.media?.about
                ? { backgroundImage: `url('${mediaUrl(site.media.about)}')` }
                : undefined
            }
            role="img"
            aria-label="Intellisoft team collaboration"
          />
        </div>
      </section>

      {values.length ? (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head center">
              <div className="eyebrow">What guides us</div>
              <h2>Values we deliver by</h2>
            </div>
            <div className="card-grid">
              {values.map((v) => (
                <article className="card" key={v.title}>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {process.length ? (
        <section className="section">
          <div className="container">
            <div className="section-head center">
              <div className="eyebrow">How we work</div>
              <h2>From discovery to ongoing support</h2>
            </div>
            <div className="about-process">
              {process.map((step) => (
                <div className="about-process-step" key={step.step}>
                  <span className="about-process-num">{step.step}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {security ? (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head center">
              <div className="eyebrow">{security.eyebrow || "Governance"}</div>
              <h2>{security.title}</h2>
              <p>{security.text}</p>
            </div>
            {security.cta ? (
              <div className="text-center">
                <Link className="btn btn-secondary" href={cleanHref(security.href || "/information-security")}>
                  {security.cta}
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

    </main>
  );
}
