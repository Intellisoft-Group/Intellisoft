import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";
import { mediaUrl } from "@/lib/public-media";
import { getServicePagesPack } from "@/lib/service-pages";

export const dynamic = "force-dynamic";

type IndustryPoint = { title: string; text: string };

type Industry = {
  id: string;
  name: string;
  summary: string;
  lead?: string;
  metaDescription?: string;
  overview?: string[];
  audiences?: string[];
  capabilities?: IndustryPoint[];
  focus?: string[];
  challenges?: string[];
  solutions?: string[];
  approach?: IndustryPoint[];
  outcomes?: string[];
  services?: string[];
  projects?: string[];
  image?: string;
};

type ProjectCard = {
  id: string;
  brand?: string;
  title?: string;
  summary?: string;
  image?: string;
};

function asPoints(value: unknown): IndustryPoint[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") {
        const splitAt = item.indexOf(":");
        if (splitAt > 0) {
          return { title: item.slice(0, splitAt).trim(), text: item.slice(splitAt + 1).trim() };
        }
        return { title: item.trim(), text: "" };
      }
      if (item && typeof item === "object") {
        const row = item as { title?: unknown; text?: unknown };
        return {
          title: typeof row.title === "string" ? row.title : "",
          text: typeof row.text === "string" ? row.text : "",
        };
      }
      return { title: "", text: "" };
    })
    .filter((item) => item.title || item.text);
}

async function loadIndustries() {
  const doc = await getContent<{ industries?: Industry[] }>("industries");
  return doc.industries || [];
}

export async function generateStaticParams() {
  return (await loadIndustries()).map((i) => ({ id: i.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const ind = (await loadIndustries()).find((i) => i.id === id);
  if (!ind) return { title: "Industry | Intellisoft", robots: { index: false, follow: false } };
  const titles: Record<string, string> = {
    healthcare: "Healthcare Technology | Intellisoft",
    "real-estate": "Real Estate Technology | Intellisoft",
    hospitality: "Hospitality Technology | Intellisoft",
    "e-commerce": "Retail Technology | Intellisoft",
    education: "Education Technology | Intellisoft",
    mobility: "Travel and Mobility Technology | Intellisoft",
    "news-media": "News and Media Technology | Intellisoft",
    enterprise: "Enterprise Technology | Intellisoft",
    manufacturing: "Manufacturing Technology | Intellisoft",
    logistics: "Logistics Technology | Intellisoft",
    agriculture: "Agriculture Technology | Intellisoft",
    pharmaceuticals: "Pharmaceutical Technology | Intellisoft",
    finance: "Finance and Professional Services | Intellisoft",
    construction: "Construction Technology | Intellisoft",
    "interior-design": "Interior Design and Architecture | Intellisoft",
    "pet-care": "Pet Care Technology | Intellisoft",
  };
  return publicShareMetadata({
    title: titles[ind.id] || `${ind.name} Technology Services | Intellisoft`,
    description: ind.metaDescription || ind.summary,
    url: absUrl(`industry/${id}`),
  });
}

export default async function IndustryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [industries, projectDoc] = await Promise.all([
    loadIndustries(),
    getContent<{ projects?: ProjectCard[] }>("projects"),
  ]);
  const ind = industries.find((i) => i.id === id);
  if (!ind) notFound();

  const overview = ind.overview?.filter(Boolean) || [];
  const audiences = ind.audiences?.filter(Boolean) || [];
  const capabilities = asPoints(ind.capabilities);
  const approach = asPoints(ind.approach);
  const challenges = ind.challenges?.filter(Boolean) || [];
  const solutions = ind.solutions?.filter(Boolean) || [];
  const outcomes = ind.outcomes?.filter(Boolean) || [];
  const serviceBySlug = new Map(getServicePagesPack().services.map((service) => [service.slug, service]));
  const relatedServices = (ind.services || [])
    .map((slug) => serviceBySlug.get(slug))
    .filter((service): service is NonNullable<typeof service> => Boolean(service));
  const projectById = new Map((projectDoc.projects || []).map((project) => [project.id, project]));
  const relatedProjects = (ind.projects || [])
    .map((projectId) => projectById.get(projectId))
    .filter((project): project is ProjectCard => Boolean(project));

  return (
    <main data-page="industry-detail">
      <PageHero
        title={ind.name}
        lead={ind.lead || ind.summary}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Industries", href: "/industries" },
          { label: ind.name },
        ]}
      />

      <section className="section industry-intro">
        <div className="container industry-intro-grid">
          {ind.image ? (
            <figure className="industry-intro-media">
              <img src={mediaUrl(ind.image)} alt={ind.name} loading="eager" />
            </figure>
          ) : null}
          <div className="industry-intro-copy">
            <p className="eyebrow">Industry overview</p>
            <h2>How Intellisoft supports {ind.name}</h2>
            {(overview.length ? overview : [ind.summary]).map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
          </div>
        </div>
        {audiences.length ? (
          <div className="container industry-audiences">
            <h3>Who this is for</h3>
            <ul className="industry-audience-list">
              {audiences.map((audience) => (
                <li key={audience}>{audience}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {capabilities.length ? (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">What we deliver</div>
              <h2>Capabilities for {ind.name}</h2>
              <p>Practical websites, software, and support shaped around the way this sector operates.</p>
            </div>
            <div className="industry-capability-grid">
              {capabilities.map((item) => (
                <article className="industry-capability" key={item.title}>
                  <h3>{item.title}</h3>
                  {item.text ? <p>{item.text}</p> : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {challenges.length || solutions.length ? (
        <section className="section">
          <div className="container industry-pair">
            {challenges.length ? (
              <div className="industry-panel">
                <div className="eyebrow">Operating realities</div>
                <h2>Challenges we address</h2>
                <ul className="industry-check-list">
                  {challenges.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {solutions.length ? (
              <div className="industry-panel">
                <div className="eyebrow">How we help</div>
                <h2>What the work covers</h2>
                <ul className="industry-check-list">
                  {solutions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {approach.length ? (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">Delivery</div>
              <h2>How an engagement runs</h2>
            </div>
            <div className="industry-approach-grid">
              {approach.map((step, index) => (
                <article className="industry-approach" key={step.title}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <h3>{step.title}</h3>
                  {step.text ? <p>{step.text}</p> : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {outcomes.length ? (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">Expected result</div>
              <h2>What the work should leave in place</h2>
            </div>
            <ul className="industry-check-list industry-check-list-cards">
              {outcomes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {relatedServices.length ? (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">Related services</div>
              <h2>Services often used in this industry</h2>
            </div>
            <div className="industry-service-list">
              {relatedServices.map((service) => (
                <Link className="industry-service-row" href={`/services/${service.slug}`} key={service.slug}>
                  <strong>{service.name}</strong>
                  <span>View service</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {relatedProjects.length ? (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div className="eyebrow">Selected work</div>
              <h2>Published work in this industry</h2>
            </div>
            <div className={`industry-project-grid${relatedProjects.length === 1 ? " is-single" : ""}`}>
              {relatedProjects.map((project) => (
                <article className="industry-project" key={project.id}>
                  <Link href={`/projects/${project.id}`}>
                    {project.image ? (
                      <img src={mediaUrl(project.image)} alt={project.brand || project.title || project.id} />
                    ) : null}
                    <div>
                      <h3>{project.brand || project.title}</h3>
                      {project.title && project.brand ? <p className="industry-project-title">{project.title}</p> : null}
                      {project.summary ? <p>{project.summary}</p> : null}
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section industry-cta">
        <div className="container industry-cta-inner">
          <div>
            <h2>Discuss your {ind.name} requirements</h2>
            <p>Share the audience, workflow, or launch you need to support. We will respond with a clear next step.</p>
          </div>
          <div className="cta-actions">
            <Link className="btn btn-primary" href="/enquiry">
              Discuss your industry needs
            </Link>
            <Link className="btn btn-secondary" href="/services">
              Explore services
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
