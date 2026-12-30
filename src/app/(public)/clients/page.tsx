import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { publicShareMetadata } from "@/lib/public-metadata";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Clients | Intellisoft",
  description:
    "Organisations that work with Intellisoft across healthcare, retail, real estate, hospitality, education, media and related sectors.",
  url: absUrl("clients"),
});

export default async function ClientsPage() {
  const site = await getContent<{
    clients?: { name: string; logo: string }[];
  }>("site");
  const clients = site.clients || [];

  return (
    <main data-page="clients">
      <PageHero
        title="Organisations we work with"
        lead="Organisations that work with Intellisoft for websites, software, publishing platforms and ongoing technology support."
      />
      <section className="section clients-section">
        <div className="container">
          <div className="client-grid" role="list">
            {clients.map((c) => (
              <article className="client-grid-card" key={c.name} role="listitem">
                <div className="client-grid-logo">
                  <img src={mediaUrl(c.logo)} alt={`${c.name} logo`} loading="lazy" />
                </div>
                <p className="client-grid-name">{c.name}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
