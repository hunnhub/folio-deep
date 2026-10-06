import type { NextConfig } from "next";

const markdownAcceptHeader = {
  type: "header" as const,
  key: "accept",
  value: "(.*)text/markdown(.*)",
};

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // The root layout is static and says lang="en"; this tells crawlers
        // and browsers the German portfolio is German before any script runs.
        source: "/de/:path*",
        headers: [{ key: "Content-Language", value: "de" }],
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
