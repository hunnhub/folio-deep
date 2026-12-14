"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Page changes inside the portfolio: the old page lifts away and the new one
 * settles in, while the header stays put (it carries its own
 * view-transition-name; see "Page transitions" in app/folio.css).
 *
 * The boundary is keyed by path, so each navigation is an exit and an enter
 * rather than an update: the old page fades where it was on screen and the
 * new one arrives at the top, whatever the scroll position was. Links in the
 * full-screen menu pass the "folio-menu" type and skip this, because the
 * menu lifting away already reveals the new page.
 */
export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ViewTransition
      key={pathname}
      enter={{ "folio-menu": "none", default: "folio-page-in" }}
      exit={{ "folio-menu": "none", default: "folio-page-out" }}
      update="none"
      share="none"
      default="none"
    >
      <div className="folio-page">{children}</div>
    </ViewTransition>
  );
}
