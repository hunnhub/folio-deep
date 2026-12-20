import type { Metadata } from "next";
import { HomeView } from "@/components/views/home-view";
import { homeMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = homeMetadata("de");

export default function GermanHomePage() {
  return <HomeView locale="de" />;
}
