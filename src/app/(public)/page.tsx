import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/public/FaqList";
import { MajorCityLinks } from "@/components/public/MajorCityLinks";
import { TestimonialMarquee } from "@/components/public/TestimonialMarquee";
import { absUrl, getContent } from "@/lib/content";
import { cleanHref, mediaUrl } from "@/lib/public-media";
import { locationLinksVisible } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Intellisoft – Technology Company in India | Software & AI",
  description:
    "Intellisoft is a technology company in India building software, web and mobile apps, AI, cloud and digital solutions for growing businesses.",
  alternates: { canonical: absUrl("") },
};

type SiteDoc = {
  company?: { name?: string };
  media?: Record<string, string>;
  homepage?: {
    hero?: { title?: string; titleEmphasis?: string; lead?: string; poster?: string };
    valueProps?: { title: string; text: string }[];
    process?: { step: string; title: string; text: string }[];
    faqs?: { q: string; a: string }[];
  };
  clients?: { name: string; logo: string }[];
};

type ServicesDoc = {
  categories?: { id: string; title: string; href: string; summary: string }[];
};

type ProjectsDoc = {
  projects?: {
    id: string;
    brand: string;
    summary: string;
    industry: string;
    image?: string;
    featured?: boolean;
  }[];
};

type IndustriesDoc = {
  industries?: { id: string; name: string; image?: string }[];
};

type TestimonialsDoc = {
  testimonials?: { author: string; role: string; quote: string }[];
};

const HOME_SERVICE_MEDIA: Record<string, string> = {
  "software-solutions": "assets/images/content/home-svc-software.jpg",
  "digital-transformation": "assets/images/content/home-svc-ai.jpg",
  "cloud-it-infrastructure": "assets/images/content/home-svc-cloud.jpg",
  "support-maintenance": "assets/images/content/home-svc-support.jpg",
};

const HOME_INDUSTRY_IDS = [
  "healthcare",
  "manufacturing",
  "agriculture",
  "finance",
  "e-commerce",
  "education",
  "logistics",
  "real-estate",
] as const;

export default async function HomePage() {
  const [site, services, projects, industries, testimonials] = await Promise.all([
    getContent<SiteDoc>("site"),
    getContent<ServicesDoc>("services"),
    getContent<ProjectsDoc>("projects"),
    getContent<IndustriesDoc>("industries"),
    getContent<TestimonialsDoc>("testimonials"),
  ]);

  const hero = site.homepage?.hero;
  const clients = site.clients || [];
  const categories = (services.categories || []).slice(0, 4);
  const featured = (projects.projects || []).filter((p) => p.featured).slice(0, 3);
  const projectCards = featured.length ? featured : (projects.projects || []).slice(0, 3);
  const allIndustries = industries.industries || [];
  const industryById = new Map(allIndustries.map((ind) => [ind.id, ind]));
  const featuredIndustries = HOME_INDUSTRY_IDS.map((id) => industryById.get(id)).filter(
    (ind): ind is NonNullable<typeof ind> => Boolean(ind),
  );
  const featuredIds = new Set(featuredIndustries.map((ind) => ind.id));
  const industryTiles = [
    ...featuredIndustries,
    ...allIndustries.filter((ind) => !featuredIds.has(ind.id)),
  ].slice(0, 8);
  const quotes = testimonials.testimonials || [];
  const process = site.homepage?.process || [];
  const faqs = site.homepage?.faqs || [];
  const showLocations = await locationLinksVisible();

  const heroTitle = hero?.title || "Technology services for growing businesses";
  const heroEmphasis = hero?.titleEmphasis || "for growing businesses";
  const heroTitleBefore =
    heroEmphasis && heroTitle.includes(heroEmphasis)
      ? heroTitle.slice(0, heroTitle.indexOf(heroEmphasis)).trim()
      : heroTitle;

  return (
    <main data-page="home">
      <section className="hero hero-home is-ready" id="top" data-home-hero>
        <div className="hero-home-media" aria-hidden="true">
          <div className="hero-home-overlay" />
        </div>
        <div className="container hero-home-layout">
          <div className="hero-home-main">
            <h1>
              {heroTitleBefore ? <span className="hero-title-line">{heroTitleBefore}</span> : null}{" "}
              {heroEmphasis && heroTitle.includes(heroEmphasis) ? <em>{heroEmphasis}</em> : heroTitleBefore ? null : heroTitle}
            </h1>
            <p className="hero-home-lead">
              {hero?.lead ||
                "Software, cloud and IT support that help your organisation run and grow with confidence."}
            </p>
            <div className="hero-home-cta">
              <Link className="btn btn-white btn-lg" href="/enquiry">
                Send an Enquiry
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/services">
                Explore Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Trusted by leading organizations">
        <div className="container trust-strip-inner">
          <p className="trust-strip-label">Trusted by</p>
          <div className="trust-strip-logos">
            <div className="marquee marquee-compact">
              <div className="marquee-track trust-logo-track">
                <div className="trust-logo-seq">
                  {clients.map((c, i) => (
                    <div className="client-logo client-logo-img" key={c.name}>
                      <img
                        src={mediaUrl(c.logo)}
                        alt={c.name}
                        width={124}
                        height={46}
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
                <div className="trust-logo-seq" aria-hidden="true">
                  {clients.map((c) => (
                    <div className="client-logo client-logo-img" key={`clone-${c.name}`}>
                      <img
                        src={mediaUrl(c.logo)}
                        alt=""
                        width={124}
                        height={46}
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <Link className="trust-strip-link" href="/clients">
            View all clients
          </Link>
        </div>
      </section>

      <section className="section home-surface home-surface--paper">
        <div className="container">
          <div className="section-head section-head--split">
            <div className="section-head-copy">
              <div className="eyebrow">What we deliver</div>
              <h2>IT services for modern businesses</h2>
              <p>
                Engineering, digital growth, cloud infrastructure, and managed support — delivered with clear scope and
                accountable teams.
              </p>
            </div>
            <Link className="section-head-link" href="/services">
              View all services →
            </Link>
          </div>
          <div className="service-showcase">
            {categories.map((cat) => (
              <article className="service-card-corp" key={cat.id}>
                <Link className="service-card-corp-link" href={cleanHref(cat.href)}>
                  <div
                    className="service-card-corp-media"
                    style={{
                      backgroundImage: `url('${mediaUrl(HOME_SERVICE_MEDIA[cat.id] || site.media?.workspace)}')`,
                    }}
                  />
                  <div className="service-card-corp-body">
                    <h3>{cat.title}</h3>
                    <p>{cat.summary}</p>
                    <span className="service-card-corp-cta">View services →</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section home-surface home-surface--pearl">
        <div className="container">
          <div className="section-head section-head--split">
            <div className="section-head-copy">
              <div className="eyebrow">Industries</div>
              <h2>Experience across key sectors</h2>
              <p>Healthcare, manufacturing, agriculture, finance, retail, and more — we apply industry context to every project.</p>
            </div>
            <Link className="section-head-link" href="/industries">
              Explore industries →
            </Link>
          </div>
          <div className="industry-grid">
            {industryTiles.map((ind) => (
              <Link
                key={ind.id}
                className="industry-tile industry-tile-name-only"
                href={`/industry/${ind.id}`}
                style={ind.image ? { backgroundImage: `url('${mediaUrl(ind.image)}')` } : undefined}
              >
                <h3>{ind.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {process.length ? (
        <section className="section home-surface home-surface--haze">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">How we work</div>
              <h2>Four steps from idea to live system</h2>
              <p>The same clear process on every project, with an accountable team at each stage.</p>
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

      <section className="section home-surface home-surface--ivory">
        <div className="container">
          <div className="section-head section-head--split">
            <div className="section-head-copy">
              <div className="eyebrow">Selected work</div>
              <h2>Projects delivered for our clients</h2>
              <p>Selected engagements showing how we design and deliver digital products for real clients.</p>
            </div>
            <Link className="section-head-link" href="/projects">
              View all projects →
            </Link>
          </div>
          <div className="card-grid card-grid-home-projects">
            {projectCards.map((p) => (
              <article className="story-card project-card" key={p.id}>
                <Link className="project-card-link" href={`/projects/${p.id}`} aria-label={`View case study: ${p.brand}`}>
                  <div
                    className={`story-card-media${p.image ? " has-image" : ""}`}
                    style={p.image ? { backgroundImage: `url('${mediaUrl(p.image)}')` } : undefined}
                  >
                    <span className="story-card-tag">{p.industry}</span>
                  </div>
                  <div className="story-card-body project-card-body-compact">
                    <h3>{p.brand}</h3>
                    <p>{p.summary}</p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {quotes.length ? (
        <section className="section home-surface home-surface--mist">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">Testimonials</div>
              <h2>What clients say</h2>
            </div>
            <TestimonialMarquee items={quotes} />
          </div>
        </section>
      ) : null}

      {faqs.length ? (
        <section className="section home-surface home-surface--lilac">
          <div className="container">
            <div className="section-head section-head--split">
              <div className="section-head-copy">
                <div className="eyebrow">FAQ</div>
                <h2>Frequently asked questions</h2>
              </div>
              <Link className="section-head-link" href="/faq">
                More questions →
              </Link>
            </div>
            <FaqList items={faqs} />
          </div>
        </section>
      ) : null}

      {showLocations ? <MajorCityLinks /> : null}

      <section className="cta-band" aria-labelledby="home-cta-heading">
        <div className="container text-center">
          <h2 id="home-cta-heading">Ready to start your next technology initiative?</h2>
          <p>Tell us about your goals — we will respond with clear next steps.</p>
          <div className="cta-actions">
            <Link className="btn btn-primary" href="/enquiry">
              Send an Enquiry
            </Link>
            <Link className="btn btn-secondary" href="/contact">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
