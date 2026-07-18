import type { NextConfig } from "next";

const markdownAcceptHeader = {
  type: "header" as const,
  key: "accept",
  value: "(.*)text/markdown(.*)",
};

const nextConfig: NextConfig = {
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
