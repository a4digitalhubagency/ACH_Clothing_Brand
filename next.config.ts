import type { NextConfig } from "next";

// Only our own Cloudinary account, so the image optimizer can't be pointed at
// anyone else's (cloud name from CLOUDINARY_URL, cloudinary://key:secret@cloud).
const cloud = process.env.CLOUDINARY_URL?.split("@")[1];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Admin photo uploads; the browser shrinks them first.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Next serves only listed qualities: the hero uses 78/82, the zoom view 90.
  images: {
    qualities: [75, 78, 82, 90],
    // Product photos uploaded in the admin live on Cloudinary.
    remotePatterns: cloud ? [{ protocol: "https", hostname: "res.cloudinary.com", pathname: `/${cloud}/**` }] : [],
  },
  // No framing (clickjacking on the admin and the pay button), no MIME
  // sniffing, and no full URLs (order links carry secrets) sent to other sites.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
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
