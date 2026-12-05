import type { NextConfig } from "next";

// cacheComponents is intentionally left off: this is a client-rendered
// prototype backed by mock data. Revisit when real data fetching lands.
const nextConfig: NextConfig = {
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
