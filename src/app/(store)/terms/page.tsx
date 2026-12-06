import type { Metadata } from "next";

import { ContentView } from "@/features/content/components/content-view";

export const metadata: Metadata = { title: "Terms & conditions" };

export default function Page() {
  return <ContentView slug="terms" />;
}
