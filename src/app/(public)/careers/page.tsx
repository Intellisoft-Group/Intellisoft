import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Careers | Intellisoft",
  description:
    "Careers at Intellisoft — join our team in software engineering, cloud, design, and consulting.",
  alternates: { canonical: absUrl("careers") },
};

const HIGHLIGHTS = [
  "Ship production systems for clients across industries",
  "Modern stacks — cloud, AI, and product engineering",
  "Clear ownership, mentorship, and room to grow",
  "Hybrid-friendly culture with high standards",
];

const EXPECTATIONS = [
  {
    title: "Meaningful delivery",
    body: "Work on software businesses rely on — real products, real users, real accountability.",
  },
  {
    title: "Craft & clarity",
    body: "Clean architecture, honest communication, and shipping with care over theatre.",
  },
  {
    title: "Growth path",
    body: "Learn from seniors, own outcomes, and stretch into larger responsibilities.",
  },
  {
    title: "Team culture",
    body: "Collaborative, respectful, and focused on results — not politics.",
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
    banner?: string;
    intro?: string;
    openings?: { id: string; title: string; type?: string; team?: string }[];
  }>("careers");
  const openings = doc.openings || [];
  const intro =
    doc.intro ||
    "Build your future with Intellisoft — a digital-first, cloud-first, AI-ready technology partner.";
  const scamNotice =
    doc.banner ||
    "Intellisoft never requests payment for job offers. Beware of scams and report any suspicious activity immediately.";

  return (
    <main data-page="careers">
      <PageHero
        title="Careers at Intellisoft"
        lead="Join engineers, designers, and consultants who deliver enterprise technology with craft and accountability."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Careers" },
        ]}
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
            <h2>Work that ships, teams that care</h2>
            <p>{intro}</p>
            <ul className="careers-highlights">
              {HIGHLIGHTS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="careers-intro-actions">
              <Link className="btn btn-secondary" href="/campus-ambassador">
                Campus Ambassador
              </Link>
            </div>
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
          <div className="section-head center">
            <div className="eyebrow">What you can expect</div>
            <h2>A place built for craft</h2>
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
          <div className="section-head center">
            <div className="eyebrow">Hiring process</div>
            <h2>How hiring works</h2>
            <p>A straightforward process — no fees, no surprises.</p>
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
              <p>
                Students can also explore our{" "}
                <Link href="/campus-ambassador">Campus Ambassador</Link> programme.
              </p>
              <p className="careers-notice" role="note">
                {scamNotice}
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
