import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

import { env } from "@/lib/env";
import { CURRENCY_BOOT } from "@/lib/geo";

const display = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const sans = Geist({ variable: "--font-geist", subsets: ["latin"] });

const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  // Resolves relative share-image URLs to absolute ones.
  metadataBase: new URL(env.APP_URL),
  openGraph: {
    siteName: "ACH",
    type: "website",
    images: [{ url: "/images/campaign/hero.webp", width: 2400, height: 1500, alt: "ACH" }],
  },
  twitter: { card: "summary_large_image" },
  title: {
    default: "ACH",
    template: "%s · ACH",
  },
  description:
    "Anything Can Happen (ACH) is a contemporary luxury fashion house built around creativity, individuality and the possibilities of design.",
};

export const viewport: Viewport = {
  themeColor: "#4a2c20",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full`}
      // The boot script sets data-currency before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: CURRENCY_BOOT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
