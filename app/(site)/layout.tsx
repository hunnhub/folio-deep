import type { ReactNode } from "react";
import type { Viewport } from "next";
import "../folio.css";
import { FolioShell } from "@/components/folio/folio-shell";
import { folioViewport } from "@/lib/folio-viewport";

/**
 * Chrome for the portfolio and writing: the personal header and footer around
 * every page except the learn section, which carries its own Deepak Guides
 * chrome in `app/learn/layout.tsx`.
 */
export const viewport: Viewport = folioViewport;

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <FolioShell>{children}</FolioShell>;
}
