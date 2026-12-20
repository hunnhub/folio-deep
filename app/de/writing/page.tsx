import type { Metadata } from "next";
import { WritingView } from "@/components/views/writing-view";
import { writingMetadata } from "@/lib/i18n/page-metadata";

export const metadata: Metadata = writingMetadata("de");

export default function GermanWritingPage() {
  return <WritingView locale="de" />;
}
