import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MajorCityLinks } from "@/components/public/MajorCityLinks";
import { ServiceCityLinks } from "@/components/public/ServiceCityLinks";
import { ServiceDetailView } from "@/components/public/ServiceDetail";
import { absUrl } from "@/lib/content";
import { INDIA_SERVICE_SLUGS } from "@/lib/india-parse";
import { findServiceOrPractice, getServicePagesPack } from "@/lib/service-pages";
import { locationLinksVisible } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  const pack = getServicePagesPack();
  return [
    ...pack.practices.map((p) => ({ slug: p.slug })),
    ...pack.services.map((s) => ({ slug: s.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hit = findServiceOrPractice(slug);
  if (!hit) return { title: "Service | Intellisoft" };
  const item = hit.kind === "service" ? hit.service! : hit.practice!;
  return {
    title: item.meta_title,
    description: item.meta_description,
    alternates: { canonical: absUrl(`services/${slug}`) },
  };
}

export default async function ServiceSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = findServiceOrPractice(slug);
  if (!hit) notFound();
  const pack = getServicePagesPack();

  const dataPage = hit.kind === "practice" ? "service-practice" : "service-detail";
  const showCityLinks =
    hit.kind === "service" &&
    (INDIA_SERVICE_SLUGS as readonly string[]).includes(slug) &&
    (await locationLinksVisible());

  return (
    <main data-page={dataPage}>
      <ServiceDetailView
        kind={hit.kind}
        service={hit.service}
        practice={hit.practice}
        process={pack.shared_process}
      />
      {showCityLinks && hit.service ? (
        <>
          <MajorCityLinks
            serviceSlug={hit.service.slug}
            serviceLabel={hit.service.name.replace(/\s+services$/i, "").replace(/\s+company$/i, "")}
          />
          <ServiceCityLinks serviceSlug={hit.service.slug} serviceName={hit.service.name} />
        </>
      ) : null}
    </main>
  );
}
