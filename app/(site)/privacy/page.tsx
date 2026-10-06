import type { Metadata } from "next";
import { PrivacyView } from "@/components/views/legal-view";
import { legalMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = legalMetadata("/privacy", "en");

export default function PrivacyPage() {
  return <PrivacyView locale="en" />;
}
