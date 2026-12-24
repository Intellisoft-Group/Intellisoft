import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Industries | Intellisoft",
  description:
    "Industry solutions from Intellisoft across healthcare, manufacturing, logistics, agriculture, finance, retail, and more.",
  alternates: { canonical: absUrl("industries") },
};

export default async function IndustriesPage() {
  const doc = await getContent<{
    industries?: { id: string; name: string; summary: string; image?: string }[];
  }>("industries");
  const industries = doc.industries || [];

  return (
    <main>
      <PageHero
        title="Industries"
        lead="Deep domain expertise across sectors — we bring industry context to every architecture decision."
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Industries" },
        ]}
      />
      <section className="section industries-index">
        <div className="container">
          <div className="card-grid card-grid-industries">
            {industries.map((ind, i) => (
              <article className="story-card industry-card" key={ind.id}>
                <Link className="project-card-link" href={`/industry/${ind.id}`}>
                  <div
                    className={`story-card-media${ind.image ? " has-image" : ` alt-${(i % 4) + 1}`}`}
                    style={ind.image ? { backgroundImage: `url('${mediaUrl(ind.image)}')` } : undefined}
                  />
                  <div className="story-card-body">
                    <h3>{ind.name}</h3>
                    <p>{ind.summary}</p>
                    <span className="industry-card-link">
                      Explore
                      <span className="project-card-arrow" aria-hidden="true">
                        ⟶
                      </span>
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
