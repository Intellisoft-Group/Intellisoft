import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { PeoplePortraitMedia } from "@/components/public/PeoplePortraitMedia";
import { absUrl, getContent } from "@/lib/content";
import { normalizeTeam } from "@/lib/people-content";
import { existingMediaUrl } from "@/lib/public-media-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Team | Intellisoft",
  description: "Meet the Intellisoft team — engineering, design, cloud and delivery professionals.",
  alternates: { canonical: absUrl("team") },
};

export default async function TeamPage() {
  const doc = normalizeTeam(await getContent("team"));
  const members = doc.members;

  return (
    <main>
      <PageHero
        title={doc.title || "Our Team"}
        lead={doc.lead || "The people behind Intellisoft's engineering, design, cloud, and delivery practices."}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Our Team" },
        ]}
      />
      <section className="section">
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
                    <div className="people-portrait-role">{m.title}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>Team profiles are managed in Workspace and will appear here when published.</p>
          )}
        </div>
      </section>
    </main>
  );
}
