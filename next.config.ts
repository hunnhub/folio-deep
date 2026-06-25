import type { NextConfig } from "next";
import { areLearnRoutesEnabled } from "./lib/learn-visibility";

const markdownAcceptHeader = {
  type: "header" as const,
  key: "accept",
  value: "(.*)text/markdown(.*)",
};

const nextConfig: NextConfig = {
  pageExtensions: areLearnRoutesEnabled()
    ? ["tsx", "ts", "jsx", "js", "learn.tsx", "learn.ts"]
    : ["tsx", "ts", "jsx", "js"],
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
