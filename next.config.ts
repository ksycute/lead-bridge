import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for the Windows single-file build (scripts/build-windows.ts).
  output: process.env.LEAD_BRIDGE_STANDALONE === "1" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Meeting recordings are uploaded through a server action (app caps files at 95MB).
      bodySizeLimit: "100mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
