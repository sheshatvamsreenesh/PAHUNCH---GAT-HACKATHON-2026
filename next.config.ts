import path from "node:path";
import type { NextConfig } from "next";

// One app: pages and API routes (src/app/api) are served by the same Next.js server.
// cacheComponents stays off: portal pages read the session cookie on every request.
const nextConfig: NextConfig = {
  turbopack: {
    // Pin the workspace root to this folder so a stray lockfile in a parent directory is never picked up.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
