import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Admin photo uploads; the browser shrinks them first.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Next serves only listed qualities: the hero uses 78/82, the zoom view 90.
  images: {
    qualities: [75, 78, 82, 90],
    // Product photos uploaded in the admin live in Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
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
