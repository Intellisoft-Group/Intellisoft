import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/PageHero";
import { PeoplePortraitMedia } from "@/components/public/PeoplePortraitMedia";
import { absUrl, getContent } from "@/lib/content";
import { existingMediaUrl } from "@/lib/public-media-server";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

type Leader = {
  slug: string;
  name: string;
  title: string;
  portrait?: string;
  initials?: string;
  summary?: string;
  paragraphs?: string[];
  focus?: string[];
};

async function loadLeaders() {
  const doc = await getContent<{ leaders?: Leader[] }>("leadership");
  return doc.leaders || [];
}

export async function generateStaticParams() {
  return (await loadLeaders()).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const leader = (await loadLeaders()).find((l) => l.slug === slug);
  if (!leader) return { title: "Leadership | Intellisoft", robots: { index: false, follow: false } };
  const descriptions: Record<string, string> = {
    "abdul-rasheed":
      "Abdul Rasheed is Chairman of Intellisoft and provides board-level direction on strategy, governance and client relationships.",
    "mahammad-rafi":
      "Mahammad Rafi is Chief Executive Officer of Intellisoft and leads strategy, delivery and client outcomes across the company.",
  };
  return publicShareMetadata({
    title: `${leader.name}, ${leader.title || "Leadership"} | Intellisoft`,
    description: descriptions[leader.slug || ""] || `${leader.name} is part of the leadership of Intellisoft.`,
    url: absUrl(`leadership/${slug}`),
  });
}

export default async function LeadershipProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const leader = (await loadLeaders()).find((l) => l.slug === slug);
  if (!leader) notFound();

  return (
    <main>
      <PageHero
        title={leader.name}
        lead={leader.title}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Leadership", href: "/leadership" },
          { label: leader.name },
        ]}
      />
      <section className="section people-profile-section">
        <div className="container split people-profile">
          <div className="people-profile-portrait">
            <PeoplePortraitMedia
              className="people-portrait-media--profile"
              src={existingMediaUrl(leader.portrait) || undefined}
              alt={leader.name}
              initials={leader.initials}
              loading="eager"
            />
          </div>
          <div className="people-profile-copy">
            {leader.summary ? <p className="people-profile-summary">{leader.summary}</p> : null}
            <div className="people-profile-body">
              {(leader.paragraphs || []).map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
            {leader.focus?.length ? (
              <>
                <h2 className="people-profile-focus-title">Focus</h2>
                <ul className="people-profile-focus">
                  {leader.focus.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
