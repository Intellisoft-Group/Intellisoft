import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { PeoplePortraitMedia } from "@/components/public/PeoplePortraitMedia";
import { absUrl, getContent } from "@/lib/content";
import { normalizeTeam } from "@/lib/people-content";
import { existingMediaUrl } from "@/lib/public-media-server";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicShareMetadata({
  title: "Team | Intellisoft",
  description:
    "The Intellisoft team includes engineering, design, cloud, delivery and support specialists responsible for production systems.",
  url: absUrl("team"),
});

export default async function TeamPage() {
  const doc = normalizeTeam(await getContent("team"));
  const members = doc.members;

  return (
    <main data-page="team">
      <PageHero
        title={doc.title || "Our Team"}
        lead={doc.lead || "The people who design, build and support Intellisoft projects."}
      />
      <section className="section" data-page="team">
        <div className="container">
          {members.length ? (
            <div className="people-portrait-grid people-portrait-grid--team">
              {members.map((m) => (
                <div className="people-portrait people-portrait--static" key={m.name}>
                  <PeoplePortraitMedia
                    src={existingMediaUrl(m.portrait) || undefined}
                    alt={m.name}
                    initials={m.initials}
                  />
                  <div className="people-portrait-caption">
                    <div className="people-portrait-name">{m.name}</div>
                    {m.title ? <div className="people-portrait-role">{m.title}</div> : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
