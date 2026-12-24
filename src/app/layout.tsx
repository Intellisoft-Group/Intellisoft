import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { APP_URL } from "@/lib/content";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Intellisoft — Technology, Software, AI & Cloud Company in India",
    template: "%s",
  },
  description:
    "Intellisoft is a technology company in India delivering software, AI, cloud, digital transformation, and managed IT services.",
  icons: {
    icon: "/assets/images/logo-icon.png",
  },
  alternates: {
    types: {
      "application/rss+xml": `${APP_URL}/blog/feed.xml`,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <head>
        <link rel="preload" href="/assets/images/logo.svg" as="image" type="image/svg+xml" />
        <link rel="preload" href="/assets/images/content/home-hero-poster.jpg" as="image" />
        <link rel="stylesheet" href="/assets/css/main.css?v=20261224s32" />
      </head>
      <body className={plusJakarta.className}>{children}</body>
    </html>
  );
}
