import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages are still prerendered; the server exists only for /api/ai-question (needs GOOGLE_API_KEY).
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
