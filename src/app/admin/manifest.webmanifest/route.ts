// Lets the owner add the admin to their home screen and open it like an app,
// straight into Today. Separate from the store: different start page, colour
// and name. Holds nothing private.
export function GET() {
  return Response.json(
    {
      name: "Upscale Admin",
      short_name: "Upscale",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      background_color: "#f7f5f0",
      theme_color: "#f7f5f0",
      icons: [
        { src: "/brand/admin-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: "/brand/admin-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
