import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { PeoplePortraitMedia } from "@/components/public/PeoplePortraitMedia";
import { absUrl, getContent } from "@/lib/content";
import { existingMediaUrl } from "@/lib/public-media-server";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Leadership | Intellisoft",
  description:
    "Intellisoft leadership, including the Chairman and Chief Executive Officer, directs strategy, delivery quality and client governance.",
  url: absUrl("leadership"),
});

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
    <main data-page="leadership">
      <PageHero
        title={doc.title || "Our Leadership"}
        lead={doc.lead || "The leaders responsible for client partnerships, governance and delivery quality."}
      />
      <section className="section" data-page="leadership">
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
