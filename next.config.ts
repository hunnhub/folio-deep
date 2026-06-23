import type { NextConfig } from "next";
import { areLearnRoutesEnabled } from "./lib/learn-visibility";

const nextConfig: NextConfig = {
  pageExtensions: areLearnRoutesEnabled()
    ? ["tsx", "ts", "jsx", "js", "learn.tsx", "learn.ts"]
    : ["tsx", "ts", "jsx", "js"],
};

export default nextConfig;
