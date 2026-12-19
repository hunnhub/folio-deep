import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../folio.css";
import { FolioShell } from "@/components/folio/folio-shell";
import { DocumentLang } from "@/components/document-lang";
import { folioViewport } from "@/lib/folio-viewport";
import { site } from "@/lib/site";
import { getDictionary } from "@/lib/i18n/dictionary";
import { openGraphLocale } from "@/lib/i18n/metadata";

/**
 * The German portfolio: the same pages as the English site under /de, in the
 * same chrome, translated. Each page sets its own canonical and hreflang
 * links (lib/i18n/page-metadata), so this layout only sets the German
 * defaults every page shares.
 *
 * The root layout is static and renders `<html lang="en">`, so the German
 * content is wrapped in `lang="de"`, the server adds `Content-Language: de`
 * (next.config.ts), and `DocumentLang` updates <html> once hydrated.
 */
const t = getDictionary("de").meta;
const title = `${site.name} · ${t.title}`;

export const metadata: Metadata = {
  title: { default: title, template: `%s · ${site.name}` },
  description: t.description,
  keywords: [
    site.author.name,
    "Deepak Khatri",
    "Deepak Kumar Khatri Siegen",
    "Deepak Khatri Universität Siegen",
    "Softwareentwickler Siegen",
    "Software Engineer Siegen",
    "Full-Stack-Entwickler Siegen",
    "Webentwickler Siegen",
    "KI-Entwickler Siegen",
    "Softwareentwickler NRW",
    "Softwareentwickler Nordrhein-Westfalen",
    "Software Engineer Deutschland",
    "Full-Stack-Entwickler Deutschland",
    "KI-Engineer Deutschland",
    "Universität Siegen",
    "Informatik Universität Siegen",
    "M.Sc. Computer Science Siegen",
    "Complex and Intelligent Software Systems",
    "Next.js Entwickler",
    "React Entwickler",
    "Node.js Entwickler",
    "LangChain",
    "RAG",
    "Siegen",
    "Siegerland",
    "Nordrhein-Westfalen",
    "Deutschland",
  ],
  openGraph: {
    type: "website",
    siteName: site.name,
    title,
    description: t.description,
    url: "/de",
    ...openGraphLocale("de"),
  },
  twitter: {
    card: "summary_large_image",
    title: site.name,
    description: t.description,
  },
};

export const viewport: Viewport = folioViewport;

export default function GermanLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="de" className="flex flex-1 flex-col">
      <DocumentLang lang="de" />
      <FolioShell locale="de">{children}</FolioShell>
    </div>
  );
}
