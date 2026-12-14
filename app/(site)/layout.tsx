import type { ReactNode } from "react";
import "../folio.css";
import { FolioShell } from "@/components/folio/folio-shell";

/**
 * Chrome for the portfolio and writing: the personal header and footer around
 * every page except the learn section, which carries its own Deepak Guides
 * chrome in `app/learn/layout.tsx`.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <FolioShell>{children}</FolioShell>;
}
