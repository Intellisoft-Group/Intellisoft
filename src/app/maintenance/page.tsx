import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MaintenanceView } from "@/components/public/MaintenanceView";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scheduled maintenance | Intellisoft",
  description: "The Intellisoft website is undergoing scheduled maintenance. Please check back soon.",
  robots: { index: false, follow: false },
};

export default async function MaintenancePage() {
  if (!(await maintenanceModeOn())) {
    redirect("/");
  }
  return <MaintenanceView />;
}
