import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Careers | Intellisoft",
  description:
    "Careers at Intellisoft across software engineering, cloud, design and consulting, with defined ownership and professional standards.",
  url: absUrl("careers"),
});

const HIGHLIGHTS = [
  "Deliver production systems for client organisations across industries",
  "Work across software, cloud, data and product engineering",
  "Clear ownership, guidance from senior staff, and room to grow",
  "A professional working culture with high delivery standards",
];

const EXPECTATIONS = [
  {
    title: "Accountable delivery",
    body: "You work on software that organisations rely on, with clear responsibility for the result.",
  },
  {
    title: "Clear communication",
    body: "We expect sound engineering, honest updates, and decisions that are explained in plain language.",
  },
  {
    title: "Professional growth",
    body: "You learn from experienced colleagues, own outcomes, and take on larger responsibilities over time.",
  },
  {
    title: "Respectful teamwork",
    body: "Teams work together, communicate clearly, and focus on delivery.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Apply",
    text: "Send your resume and a short note on the role that fits you.",
  },
  {
    step: "02",
    title: "Conversation",
    text: "We discuss your experience, goals, and how you like to work.",
  },
  {
    step: "03",
    title: "Practical round",
    text: "A focused exercise or portfolio review relevant to the role.",
  },
  {
    step: "04",
    title: "Offer",
    text: "Clear next steps, no fees, and a transparent joining plan.",
  },
];

export default async function CareersPage() {
  const doc = await getContent<{
    intro?: string;
    openings?: { id: string; title: string; type?: string; team?: string }[];
  }>("careers");
  const openings = doc.openings || [];
  const intro =
    doc.intro ||
    "Intellisoft is a technology company. We design, build and support software, cloud systems and digital services for organisations that need reliable systems.";
  return (
    <main data-page="careers">
      <PageHero
        title="Careers at Intellisoft"
        lead="Join a team that designs, builds and supports software for organisations that need reliable systems."
      />

      <section className="section" id="openings">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Open roles</div>
            <h2>Current openings</h2>
            <p>Find a role that matches your skills — or send an open application if you don’t see a fit yet.</p>
          </div>

          {openings.length ? (
            <div className="careers-openings">
              {openings.map((o) => (
                <article className="careers-opening" key={o.id || o.title}>
                  <div className="careers-opening-copy">
                    <h3>{o.title}</h3>
                    <p>{[o.type, o.team].filter(Boolean).join(" · ") || "Full-time"}</p>
                  </div>
                  <a
                    className="careers-opening-link"
                    href={`mailto:careers@intellisoft.in?subject=${encodeURIComponent(`Application: ${o.title}`)}`}
                  >
                    Apply
                    <span aria-hidden="true"> ⟶</span>
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <p className="careers-openings-empty">
              No open roles listed right now. Send your resume to{" "}
              <a href="mailto:careers@intellisoft.in">careers@intellisoft.in</a>.
            </p>
          )}
        </div>
      </section>

      <section className="section section-muted">
        <div className="container split split-corporate careers-intro-split">
          <div className="split-copy">
            <div className="eyebrow">Why Intellisoft</div>
            <h2>Work that organisations rely on</h2>
            <p>{intro}</p>
            <ul className="careers-highlights">
              {HIGHLIGHTS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div
            className="split-media-corporate"
            style={{
              backgroundImage: `url('${mediaUrl("assets/images/careers/careers-workspace.jpg")}')`,
            }}
            role="img"
            aria-label="Workspace at Intellisoft"
          />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">What you can expect</div>
            <h2>How we expect people to work</h2>
          </div>
          <div className="card-grid careers-expectations">
            {EXPECTATIONS.map((item) => (
              <article className="card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Hiring process</div>
            <h2>How hiring works</h2>
            <p>A clear process, with no fees at any stage.</p>
          </div>
          <div className="about-process">
            {STEPS.map((step) => (
              <div className="about-process-step" key={step.step}>
                <span className="about-process-num">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="careers-apply-panel">
            <div className="careers-apply-copy">
              <div className="eyebrow">Apply</div>
              <h2>Ready to join us?</h2>
              <p>
                Email your resume with the role in the subject line. We review every application and
                reply when there is a potential match.
              </p>
            </div>
            <div className="careers-apply-card">
              <span className="careers-apply-label">Careers inbox</span>
              <a className="careers-apply-email" href="mailto:careers@intellisoft.in">
                careers@intellisoft.in
              </a>
              <a
                className="btn btn-primary careers-apply-btn"
                href="mailto:careers@intellisoft.in?subject=Job%20Application"
              >
                Email your application
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
