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
    default: "Intellisoft",
    template: "%s",
  },
  description:
    "Intellisoft is a technology company that designs, develops and supports software, websites, cloud systems and managed IT services for organisations.",
  icons: {
    icon: "/assets/images/logo-icon.png",
  },
  openGraph: {
    siteName: "Intellisoft",
    type: "website",
    images: [{ url: "/assets/images/logo-icon.png", alt: "Intellisoft" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/assets/images/logo-icon.png"],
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
        <link rel="stylesheet" href="/assets/css/main.css?v=20261230s107" />
      </head>
      <body className={plusJakarta.className}>{children}</body>
    </html>
  );
}
