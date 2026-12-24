import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Clients | Intellisoft",
  description:
    "Organizations that partner with Intellisoft across real estate, healthcare, hospitality, retail, education and more.",
  alternates: { canonical: absUrl("clients") },
};

export default async function ClientsPage() {
  const site = await getContent<{
    clients?: { name: string; logo: string; industry?: string }[];
  }>("site");
  const clients = site.clients || [];

  return (
    <main data-page="clients">
      <PageHero
        title="Our Clients"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Clients" },
        ]}
      />
      <section className="section clients-section">
        <div className="container">
          <div className="client-grid" role="list">
            {clients.map((c) => (
              <article className="client-grid-card" key={c.name} role="listitem">
                <div className="client-grid-logo">
                  <img src={mediaUrl(c.logo)} alt={`${c.name} logo`} loading="lazy" />
                </div>
                <h3>{c.name}</h3>
                {c.industry ? <p className="client-grid-industry">{c.industry}</p> : null}
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
