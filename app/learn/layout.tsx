import type { Metadata } from "next";
import type { ReactNode } from "react";
import { guides, site } from "@/lib/site";
import { GuidesHeader } from "@/components/guides-header";
import { GuidesFooter } from "@/components/guides-footer";
import { BackToTop } from "@/components/back-to-top";
import { GuidesShell } from "@/components/guides-shell";

/**
 * Everything under /learn publishes as Deepak Guides: its own masthead,
 * footer, and metadata identity, layered inside the shared root layout so
 * fonts, theme, and analytics stay common. Which guides actually appear here
 * is decided per course by the `status` field in each course's meta.json.
 */
export const metadata: Metadata = {
  title: {
    default: `${guides.name} · ${guides.tagline}`,
    template: `%s · ${guides.name}`,
  },
  description: guides.description,
  applicationName: guides.name,
  keywords: [
    guides.name,
    "Deepak Khatri guides",
    "free structured guides",
    "learn by self-study",
    "online lessons with exercises",
    site.author.name,
  ],
  openGraph: {
    type: "website",
    siteName: guides.name,
    title: `${guides.name} · ${guides.tagline}`,
    description: guides.description,
    url: guides.path,
    locale: site.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: guides.name,
    description: guides.description,
  },
};

export default function LearnLayout({ children }: { children: ReactNode }) {
  return (
    <GuidesShell
      header={<GuidesHeader />}
      footer={<GuidesFooter />}
      backToTop={<BackToTop />}
    >
      {children}
    </GuidesShell>
  );
}
