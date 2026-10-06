import type { Metadata } from "next";
import { ImprintView } from "@/components/views/legal-view";
import { legalMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = legalMetadata("/imprint", "en");

export default function ImprintPage() {
  return <ImprintView locale="en" />;
}
