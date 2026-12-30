import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetailView } from "@/components/public/ServiceDetail";
import { absUrl } from "@/lib/content";
import { findServiceOrPractice, getServicePagesPack } from "@/lib/service-pages";
import { publicShareMetadata } from "@/lib/public-metadata";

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
  if (!hit) return { title: "Service | Intellisoft", robots: { index: false, follow: false } };
  const item = hit.kind === "service" ? hit.service! : hit.practice!;
  return publicShareMetadata({
    title: item.meta_title,
    description: item.meta_description,
    url: absUrl(`services/${slug}`),
  });
}

export default async function ServiceSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = findServiceOrPractice(slug);
  if (!hit) notFound();
  const pack = getServicePagesPack();
  const item = hit.kind === "service" ? hit.service! : hit.practice!;

  const dataPage = hit.kind === "practice" ? "service-practice" : "service-detail";

  return (
    <main data-page={dataPage}>
      <ServiceDetailView
        kind={hit.kind}
        service={hit.service}
        practice={hit.practice}
        process={item.process || pack.shared_process}
      />
    </main>
  );
}
