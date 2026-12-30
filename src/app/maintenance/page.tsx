import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MaintenanceView } from "@/components/public/MaintenanceView";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  if (!(await maintenanceModeOn())) {
    return {
      title: "Page not found | Intellisoft",
      description: "The requested page is not available on the Intellisoft website.",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: "Scheduled maintenance | Intellisoft",
    description: "The Intellisoft website is temporarily unavailable while scheduled maintenance is completed.",
    robots: { index: false, follow: false },
  };
}

export default async function MaintenancePage() {
  if (!(await maintenanceModeOn())) {
    notFound();
  }
  return <MaintenanceView />;
}
