import type { Metadata } from "next";

import { ContentView } from "@/features/content/components/content-view";

export const metadata: Metadata = { title: "Questions" };

export default function Page() {
  return <ContentView slug="faq" />;
}
