import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Upscale Admin" },
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
  icons: { apple: "/brand/admin-apple-touch.png" },
  appleWebApp: { capable: true, title: "Upscale Admin", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f7f5f0" };

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-svh flex-col bg-sand text-ink">{children}</div>;
}
