import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/public/FaqList";
import { PageHero } from "@/components/public/PageHero";
import { absUrl } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Campus Ambassador Program | Intellisoft",
  description:
    "Join the Intellisoft Campus Ambassador Program — leadership experience, mentorship, and a pathway to internships for students across India.",
  alternates: { canonical: absUrl("campus-ambassador") },
};

const HIGHLIGHTS = [
  "Work with a real technology company — not a simulation",
  "Build a portfolio of campus events, outreach, and leadership",
  "Get noticed for internships before you graduate",
  "Join a community of ambitious peers across India",
];

const BENEFITS = [
  {
    title: "Official certificate",
    body: "Earn a formal Intellisoft Campus Ambassador certificate after meeting program milestones — a credible addition to LinkedIn and your resume.",
  },
  {
    title: "Industry mentorship",
    body: "Periodic sessions with engineers, consultants, and leaders who share practical advice on careers, skills, and professional communication.",
  },
  {
    title: "Internship priority",
    body: "High-performing ambassadors receive priority consideration for internships and live project collaborations at Intellisoft.",
  },
  {
    title: "Ambassador toolkit",
    body: "Presentation decks, social templates, and brand assets so you represent Intellisoft professionally at every touchpoint.",
  },
  {
    title: "Nationwide network",
    body: "Join virtual community calls with ambassadors from other colleges — exchange ideas, collaborate, and grow together.",
  },
  {
    title: "Leadership portfolio",
    body: "Document events you host, audiences you reach, and initiatives you lead — proof of impact for future employers.",
  },
];

const ROLE = [
  {
    title: "Spread tech awareness",
    body: "Share Intellisoft resources and learning paths through campus channels, LinkedIn, and peer conversations.",
  },
  {
    title: "Host campus events",
    body: "Organize workshops, AMA sessions, coding meetups, or career panels — solo or with your tech club.",
  },
  {
    title: "Guide motivated peers",
    body: "Help interested students understand internship pathways, portfolio building, and technology careers.",
  },
  {
    title: "Represent with integrity",
    body: "Communicate accurately about Intellisoft, maintain professionalism, and foster an inclusive campus environment.",
  },
];

const TIERS = [
  {
    label: "Tier 1",
    title: "Campus Associate",
    text: "Complete onboarding, share program resources, and run your first campus touchpoints with coordinator support.",
  },
  {
    label: "Tier 2",
    title: "Campus Leader",
    text: "Host events, build a peer network, and consistently engage your campus while hitting outreach milestones.",
  },
  {
    label: "Tier 3",
    title: "Senior Ambassador",
    text: "Mentor new ambassadors, lead multi-campus initiatives, and earn top consideration for internships.",
  },
];

const ELIGIBILITY = [
  "Enrolled in a recognized undergraduate or postgraduate program in India",
  "Strong written and verbal communication in English",
  "Active on campus — clubs, tech communities, fests, or leadership roles",
  "Interest in software, digital products, cloud, AI, or startup ecosystems",
  "Ability to commit a few hours weekly alongside academics",
  "LinkedIn or portfolio recommended (not mandatory)",
];

const STEPS = [
  {
    step: "01",
    title: "Apply online",
    text: "Email your application with college details and a short motivation note.",
  },
  {
    step: "02",
    title: "Intro conversation",
    text: "A brief virtual call about your interests, campus involvement, and plans to contribute.",
  },
  {
    step: "03",
    title: "Onboarding",
    text: "Receive your ambassador kit, guidelines, and training on outreach best practices.",
  },
  {
    step: "04",
    title: "Lead on campus",
    text: "Execute activities, track milestones, advance through tiers, and grow with support.",
  },
];

const APPLY_ITEMS = [
  "Full name and contact number",
  "College / university name and city",
  "Course and current level of study",
  "LinkedIn or portfolio link (if available)",
  "Why you want to represent Intellisoft on campus",
];

const FAQS = [
  {
    q: "What is the Intellisoft Campus Ambassador Program?",
    a: "It is a student leadership initiative where selected ambassadors represent Intellisoft on their college or university campus — promoting technology awareness, hosting workshops, and connecting peers with internships and careers in software, cloud, and digital innovation.",
  },
  {
    q: "Who can apply to become a campus ambassador?",
    a: "Students enrolled in undergraduate or postgraduate programs across India can apply. We welcome applicants from engineering, computer science, business, design, and allied disciplines who are proactive communicators and passionate about technology.",
  },
  {
    q: "What are the main benefits of the program?",
    a: "Benefits include an official certificate, mentorship, internship priority, performance-based incentives, a branded toolkit, learning resources, nationwide networking, and hands-on leadership experience.",
  },
  {
    q: "Is the campus ambassador role a paid job?",
    a: "The program offers performance-based incentives for ambassadors who meet engagement milestones. It is a leadership and learning opportunity with tangible recognition, not full-time employment.",
  },
  {
    q: "How much time does the program require each week?",
    a: "Most ambassadors dedicate a few hours per week to outreach, peer conversations, and event coordination. The program is flexible and works alongside your academic schedule.",
  },
  {
    q: "Can I apply from any college or city in India?",
    a: "Yes. The program is open to students at recognized colleges and universities across India, with remote support from Intellisoft coordinators.",
  },
  {
    q: "Do I need coding or technical skills to apply?",
    a: "Technical skills are helpful but not mandatory. We look for communication, initiative, and campus involvement. Non-engineering students often excel at outreach and events.",
  },
  {
    q: "How do I apply for the Intellisoft Campus Ambassador Program?",
    a: "Email careers@intellisoft.in with the subject line Campus Ambassador Application. Include your name, college, city, course, and why you want to join.",
  },
];

export default function CampusAmbassadorPage() {
  return (
    <main data-page="campus-ambassador">
      <PageHero
        title="Campus Ambassador Program"
        lead="A nationwide student leadership program for people who want industry exposure, real campus impact, and a pathway to internships."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Careers", href: "/careers" },
          { label: "Campus Ambassador" },
        ]}
      />

      <section className="section">
        <div className="container split split-corporate">
          <div className="split-copy">
            <div className="eyebrow">About the program</div>
            <h2>Your campus is your launchpad</h2>
            <p>
              The Intellisoft Campus Ambassador Program is built for students who go beyond the
              classroom — organizers, builders, creators, and connectors who want to bring technology
              conversations to their peers.
            </p>
            <p>
              As an ambassador, you represent Intellisoft on your campus. You share learning
              resources, spark curiosity about software careers, and help classmates understand how
              modern companies design, build, and ship digital products.
            </p>
            <ul className="careers-highlights">
              {HIGHLIGHTS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="careers-intro-actions">
              <a className="btn btn-primary" href="#apply">
                Apply now
              </a>
              <Link className="btn btn-secondary" href="/careers">
                View careers
              </Link>
            </div>
          </div>
          <div
            className="split-media-corporate"
            style={{
              backgroundImage: `url('${mediaUrl("assets/images/campus-ambassador/cap-collaboration.jpg")}')`,
            }}
            role="img"
            aria-label="Students collaborating in a campus setting"
          />
        </div>
      </section>

      <section className="section section-muted" id="benefits">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Benefits</div>
            <h2>What you gain as an ambassador</h2>
            <p>Tangible recognition, real skills, and career momentum that stand out to recruiters.</p>
          </div>
          <div className="card-grid cap-benefits">
            {BENEFITS.map((item) => (
              <article className="card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="role">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Your role</div>
            <h2>What ambassadors do on campus</h2>
            <p>Clear expectations with room for creativity — adapt activities to your college and schedule.</p>
          </div>
          <div className="card-grid cap-role-grid">
            {ROLE.map((item) => (
              <article className="card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted" id="structure">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Program structure</div>
            <h2>Grow through ambassador tiers</h2>
            <p>A clear progression path — every tier unlocks more responsibility and opportunity.</p>
          </div>
          <div className="card-grid cap-tiers">
            {TIERS.map((tier) => (
              <article className="card" key={tier.title}>
                <div className="eyebrow">{tier.label}</div>
                <h3>{tier.title}</h3>
                <p>{tier.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="eligibility">
        <div className="container split split-corporate">
          <div className="split-copy">
            <div className="eyebrow">Eligibility</div>
            <h2>Who can apply?</h2>
            <p>
              We value initiative and communication over perfect grades. If you are passionate about
              technology and enjoy working with people, we want to hear from you.
            </p>
            <ul className="careers-highlights">
              {ELIGIBILITY.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="careers-intro-actions">
              <a className="btn btn-primary" href="#apply">
                Start your application
              </a>
            </div>
          </div>
          <div
            className="split-media-corporate"
            style={{
              backgroundImage: `url('${mediaUrl("assets/images/campus-ambassador/cap-networking.jpg")}')`,
            }}
            role="img"
            aria-label="Professional growth and industry exposure"
          />
        </div>
      </section>

      <section className="section section-muted" id="process">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">How to join</div>
            <h2>From application to ambassador</h2>
            <p>A straightforward process designed to respect your time.</p>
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

      <section className="section" id="faq">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">FAQ</div>
            <h2>Questions answered</h2>
            <p>Everything you need to know before representing Intellisoft on your campus.</p>
          </div>
          <FaqList items={FAQS} />
        </div>
      </section>

      <section className="section section-muted" id="apply">
        <div className="container">
          <div className="careers-apply-panel">
            <div className="careers-apply-copy">
              <div className="eyebrow">Ready to lead?</div>
              <h2>Apply to become a Campus Ambassador</h2>
              <p>
                Take the first step toward leadership, industry exposure, and a stronger professional
                profile. We review every application and reply to shortlisted candidates with clear
                next steps.
              </p>
              <ul className="careers-highlights">
                {APPLY_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="careers-notice" role="note">
                Intellisoft never charges fees for ambassador selection. Report suspicious messages
                claiming to represent our programs.
              </p>
            </div>
            <div className="careers-apply-card">
              <span className="careers-apply-label">Applications inbox</span>
              <a className="careers-apply-email" href="mailto:careers@intellisoft.in">
                careers@intellisoft.in
              </a>
              <p className="cap-apply-subject">
                Subject: <strong>Campus Ambassador Application</strong>
              </p>
              <a
                className="btn btn-primary careers-apply-btn"
                href="mailto:careers@intellisoft.in?subject=Campus%20Ambassador%20Application&body=Full%20name%3A%0APhone%3A%0ACollege%20%2F%20University%3A%0ACity%3A%0ACourse%20%26%20level%3A%0ALinkedIn%20%2F%20portfolio%3A%0A%0AWhy%20I%20want%20to%20be%20an%20Intellisoft%20Campus%20Ambassador%3A%0A"
              >
                Email your application
              </a>
              <Link className="btn btn-secondary careers-apply-btn cap-apply-secondary" href="/careers">
                Explore careers
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
