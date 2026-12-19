"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const TARGETS = ".f-reveal:not([data-shown]), [data-reveal]:not([data-shown])";
/** Elements that arrive together are staggered by this much, up to a cap. */
const STAGGER_MS = 80;
const MAX_STAGGER = 5;

/**
 * Plays each `.f-reveal` (and `[data-reveal]`) block in once, the first time
 * it scrolls into view: a short, eased rise on a clock rather than an
 * animation scrubbed by the scroll position, so it reads the same whether
 * the page is scrolled slowly, flicked, or wheeled a notch at a time.
 *
 * The server render shows everything. Only once this runs does
 * `data-reveal="on"` go onto <html>, and anything already on screen at that
 * moment is marked shown first, so nothing visible ever blinks out. Blocks
 * further down are hidden until they arrive. Readers who prefer less motion
 * get no hiding at all.
 */
export function Reveals() {
  const pathname = usePathname();

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (calm.matches || typeof IntersectionObserver !== "function") return;

    const root = document.documentElement;
    const scope = document.querySelector('[data-site="folio"]');
    if (!scope) return;
    const targets = Array.from(scope.querySelectorAll<HTMLElement>(TARGETS));

    if (root.dataset.reveal !== "on") {
      const height = window.innerHeight;
      for (const el of targets) {
        const box = el.getBoundingClientRect();
        if (box.top < height && box.bottom > 0) el.dataset.shown = "instant";
      }
      root.dataset.reveal = "on";
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top ||
              a.boundingClientRect.left - b.boundingClientRect.left
          );
        arriving.forEach((entry, index) => {
          const el = entry.target as HTMLElement;
          el.style.setProperty(
            "--reveal-delay",
            `${Math.min(index, MAX_STAGGER) * STAGGER_MS}ms`
          );
          el.dataset.shown = "true";
          observer.unobserve(el);
        });
      },
      // A little before the block is fully in, so it is moving as it lands.
      { rootMargin: "0px 0px -6% 0px" }
    );
    for (const el of targets) {
      if (!el.dataset.shown) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
