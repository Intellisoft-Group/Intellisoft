import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/PageHero";
import { absUrl, getContent } from "@/lib/content";
import { mediaUrl } from "@/lib/public-media";

export const dynamic = "force-dynamic";

type Platform = {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  image?: string;
  href?: string;
};

async function loadPlatforms() {
  const doc = await getContent<{ platforms?: Platform[] }>("services");
  return doc.platforms || [];
}

export async function generateStaticParams() {
  return (await loadPlatforms()).map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const platform = (await loadPlatforms()).find((p) => p.id === id);
  if (!platform) return { title: "Platform | Intellisoft" };
  return {
    title: `${platform.name} | Intellisoft Platforms`,
    description: platform.description || platform.tagline || "",
    alternates: { canonical: absUrl(`platforms/${id}`) },
  };
}

export default async function PlatformPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const platform = (await loadPlatforms()).find((p) => p.id === id);
  if (!platform) notFound();

  return (
    <main data-page="platform">
      <PageHero
        title={platform.name}
        lead={platform.tagline}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Platforms" },
          { label: platform.name },
        ]}
      />
      <section className="section">
        <div className="container split">
          <div>
            {platform.image ? (
              <img src={mediaUrl(platform.image)} alt={platform.name} loading="eager" />
            ) : null}
          </div>
          <div>
            <p className="lead">{platform.description}</p>
            <div className="cta-actions" style={{ marginTop: 24 }}>
              <Link className="btn btn-primary" href="/enquiry">
                Ask about {platform.name}
              </Link>
              <Link className="btn btn-secondary" href="/services">
                View services
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
