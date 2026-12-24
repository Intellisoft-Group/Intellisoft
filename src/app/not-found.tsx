import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { NotFoundView } from "@/components/public/NotFoundView";

export const metadata: Metadata = {
  title: "Page not found | Intellisoft",
  description: "The page you requested could not be found on the Intellisoft website.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <PublicShell>
      <NotFoundView />
    </PublicShell>
  );
}
