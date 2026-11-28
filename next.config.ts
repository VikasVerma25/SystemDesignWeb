import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: no server, no API routes, no env vars. Deploys as plain files.
  output: "export",
  // cacheComponents/partialPrefetching (scaffold defaults) need a server: incompatible with export.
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
