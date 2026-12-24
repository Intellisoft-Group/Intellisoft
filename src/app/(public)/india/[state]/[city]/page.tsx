import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndiaLocationView } from "@/components/public/IndiaLocationView";
import { indiaMetadata } from "@/lib/india-metadata";
import { getPublicIndiaPage, indiaPathFromParams } from "@/lib/india-pages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ state: string; city: string }> };

async function cityPage(state: string, city: string) {
  const page = await getPublicIndiaPage(indiaPathFromParams([state, city]));
  return page?.pageType === "city" ? page : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, city } = await params;
  return indiaMetadata(await cityPage(state, city));
}

export default async function IndiaCityPage({ params }: Props) {
  const { state, city } = await params;
  const page = await cityPage(state, city);
  if (!page) notFound();
  return <IndiaLocationView page={page} />;
}
