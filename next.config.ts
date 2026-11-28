import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: no server, no API routes, no env vars. Deploys as plain files.
  output: "export",
  // cacheComponents/partialPrefetching (scaffold defaults) need a server: incompatible with export.
  // MDX is only imported from content/, never used as route files, so pageExtensions stays default.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Plugins by name: Turbopack cannot receive JS functions. remark-gfm adds tables.
export default createMDX({ options: { remarkPlugins: ["remark-gfm"] } })(nextConfig);
