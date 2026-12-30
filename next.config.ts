import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      {
        source: "/workspace",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/workspace/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/api",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/thank-you",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/maintenance",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
      {
        source: "/404",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
      },
    ];
  },
  async redirects() {
    // Retired paths that were indexed under older site structures.
    return [
      // Strip legacy .html URLs to clean App Router paths
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/:path*.html", destination: "/:path*", permanent: true },

      { source: "/get-a-quote", destination: "/enquiry", permanent: true },
      { source: "/get-a-quote/:path*", destination: "/enquiry", permanent: true },
      { source: "/get-a-quote.html", destination: "/enquiry", permanent: true },

      { source: "/campus-ambassador", destination: "/careers", permanent: true },
      { source: "/campus-ambassador/:path*", destination: "/careers", permanent: true },

      { source: "/cities", destination: "/", permanent: true },
      { source: "/cities/:path*", destination: "/", permanent: true },

      // Legacy /service/* -> /services/*
      { source: "/service/website-development", destination: "/services/website-development", permanent: true },
      { source: "/service/app-development", destination: "/services/mobile-app-development", permanent: true },
      { source: "/service/software-development", destination: "/services/custom-software-development", permanent: true },
      { source: "/service/digital-marketing", destination: "/services/digital-marketing", permanent: true },
      { source: "/service/saas-development", destination: "/services/saas-development", permanent: true },
      { source: "/service/ui-ux-design", destination: "/services/ui-ux-design", permanent: true },
      { source: "/service/software-testing-qa", destination: "/services/software-testing-qa", permanent: true },
      { source: "/service/cybersecurity", destination: "/services/cybersecurity", permanent: true },
      { source: "/service/data-analytics", destination: "/services/data-analytics-bi", permanent: true },
      { source: "/service/ai-machine-learning", destination: "/services/ai-ml-solutions", permanent: true },
      { source: "/service/cloud-infrastructure", destination: "/services/managed-it-infrastructure", permanent: true },
      { source: "/service/website-maintenance", destination: "/services/application-maintenance-support", permanent: true },
      { source: "/service/:path*", destination: "/services", permanent: true },

      // Legacy /project/* -> /projects/*
      { source: "/project/:slug*", destination: "/projects/:slug*", permanent: true },

      // Legacy industry slugs
      { source: "/industry/realestate", destination: "/industry/real-estate", permanent: true },
      { source: "/industry/retail", destination: "/industry/e-commerce", permanent: true },
      { source: "/industry/media", destination: "/industry/news-media", permanent: true },

      { source: "/blog/author/:slug", destination: "/blog/writer/:slug", permanent: true },
      { source: "/blog/author/:slug/", destination: "/blog/writer/:slug/", permanent: true },
    ];
  },
};

export default nextConfig;
