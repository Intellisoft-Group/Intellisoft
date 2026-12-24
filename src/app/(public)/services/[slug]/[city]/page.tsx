import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndiaLocationView } from "@/components/public/IndiaLocationView";
import { indiaMetadata } from "@/lib/india-metadata";
import { getPublishedCityServicePage } from "@/lib/india-pages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string; city: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, city } = await params;
  return indiaMetadata(await getPublishedCityServicePage(slug, city));
}

export default async function CityServicePage({ params }: Props) {
  const { slug, city } = await params;
  const page = await getPublishedCityServicePage(slug, city);
  if (!page) notFound();
  return <IndiaLocationView page={page} />;
}
