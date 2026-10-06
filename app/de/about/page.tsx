import type { Metadata } from "next";
import { AboutView } from "@/components/views/about-view";
import { aboutMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = aboutMetadata("de");

export default function GermanAboutPage() {
  return <AboutView locale="de" />;
}
