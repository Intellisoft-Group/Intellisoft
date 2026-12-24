import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndiaLocationView } from "@/components/public/IndiaLocationView";
import { indiaMetadata } from "@/lib/india-metadata";
import { getPublicIndiaPage, indiaPathFromParams } from "@/lib/india-pages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ state: string }> };

async function shortCityPage(state: string) {
  const page = await getPublicIndiaPage(indiaPathFromParams([state]));
  return page?.pageType === "city" ? page : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state } = await params;
  return indiaMetadata(await shortCityPage(state));
}

export default async function IndiaShortCityPage({ params }: Props) {
  const { state } = await params;
  const page = await shortCityPage(state);
  if (!page) notFound();
  return <IndiaLocationView page={page} />;
}
