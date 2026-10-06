import type { Metadata } from "next";
import { HomeView } from "@/components/views/home-view";
import { homeMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = homeMetadata("en");

export default function HomePage() {
  return <HomeView locale="en" />;
}
