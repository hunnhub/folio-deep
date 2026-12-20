"use client";

import { useEffect, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** The parts of a `pageswap` event used here (the DOM's own ViewTransition
 *  type would clash with React's component of the same name). */
type PageSwap = Event & {
  viewTransition?: {
    ready: Promise<unknown>;
    finished: Promise<unknown>;
    updateCallbackDone: Promise<unknown>;
  } | null;
};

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

  // Full page loads cross-fade too (`@view-transition` in app/folio.css).
  // When the next page has not opted in (a text file, another site, the
  // guides), the browser cancels that fade and reports the cancellation as
  // an uncaught error; it is expected, so it is caught here.
  useEffect(() => {
    const onSwap = (event: Event) => {
      const transition = (event as PageSwap).viewTransition;
      transition?.ready.catch(() => {});
      transition?.finished.catch(() => {});
      transition?.updateCallbackDone.catch(() => {});
    };
    window.addEventListener("pageswap", onSwap);
    return () => window.removeEventListener("pageswap", onSwap);
  }, []);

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
