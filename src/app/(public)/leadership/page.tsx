import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { PeoplePortraitMedia } from "@/components/public/PeoplePortraitMedia";
import { absUrl, getContent } from "@/lib/content";
import { existingMediaUrl } from "@/lib/public-media-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leadership | Intellisoft",
  description: "Meet Intellisoft leadership — Chairman and CEO guiding strategy, delivery, and client partnerships.",
  alternates: { canonical: absUrl("leadership") },
};

export default async function LeadershipPage() {
  const doc = await getContent<{
    title?: string;
    lead?: string;
    leaders?: {
      slug: string;
      name: string;
      title: string;
      portrait?: string;
      initials?: string;
      summary?: string;
    }[];
  }>("leadership");

  const leaders = doc.leaders || [];

  return (
    <main>
      <PageHero
        title={doc.title || "Our Leadership"}
        lead={doc.lead}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Leadership" },
        ]}
      />
      <section className="section">
        <div className="container">
          <div className="people-portrait-grid people-portrait-grid--leaders">
            {leaders.map((l) => (
              <Link className="people-portrait" href={`/leadership/${l.slug}`} key={l.slug}>
                <PeoplePortraitMedia
                  src={existingMediaUrl(l.portrait) || undefined}
                  alt={l.name}
                  initials={l.initials}
                />
                <div className="people-portrait-caption">
                  <div className="people-portrait-name">{l.name}</div>
                  <div className="people-portrait-role">{l.title}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
