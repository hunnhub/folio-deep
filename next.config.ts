import type { NextConfig } from "next";

const markdownAcceptHeader = {
  type: "header" as const,
  key: "accept",
  value: "(.*)text/markdown(.*)",
};

const nextConfig: NextConfig = {
  experimental: {
    // React's <ViewTransition> for page changes in the portfolio
    // (components/folio/route-transition.tsx).
    viewTransition: true,
  },
  async headers() {
    return [
      {
        // The root layout is static and says lang="en"; this tells crawlers
        // and browsers the German portfolio is German before any script runs.
        source: "/de/:path*",
        headers: [{ key: "Content-Language", value: "de" }],
      },
      {
        source: "/tech-icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
          // Served from our origin, so an SVG must never be able to run script.
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; style-src 'unsafe-inline'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/learn-assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          destination: "/agent.md",
          has: [markdownAcceptHeader],
        },
        {
          source: "/about",
          destination: "/agent.md",
          has: [markdownAcceptHeader],
        },
      ],
    };
  },
};

export default nextConfig;
