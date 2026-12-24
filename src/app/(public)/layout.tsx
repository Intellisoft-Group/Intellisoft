import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export async function generateMetadata(): Promise<Metadata> {
  if (await maintenanceModeOn()) {
    return {
      robots: { index: false, follow: false },
    };
  }
  return {};
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
