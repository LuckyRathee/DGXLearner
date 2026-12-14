import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Almost every page is per-user (session cookie, access, progress), so we use
  // classic dynamic rendering rather than Cache Components for now.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com" }],
  },
};

export default nextConfig;
