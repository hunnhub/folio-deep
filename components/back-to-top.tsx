"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpIcon } from "@/components/learn-icons";

const SHOW_AFTER_PX = 560;

/**
 * A small return-to-top control for the long learn pages. It watches
 * whichever container actually scrolls (the window, or the lesson pane on
 * desktop where the page body is fixed) and stays hidden until the reader is
 * genuinely deep. When the highlights dock is on screen it steps up out of
 * the way via a rule in globals.css.
 */
export function BackToTop() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  // Exercise pages run in a focused, chrome-free mode; stay out of it.
  const onExercise = pathname?.endsWith("/exercise") ?? false;

  useEffect(() => {
    if (onExercise) return;
    let frame = 0;

    // The scroller is looked up per check, not cached: this component lives
    // in the learn layout and the lesson pane often streams in after it
    // mounts. Capture-phase listening on the document hears scrolls from the
    // window and from any inner pane alike.
    const update = () => {
      frame = 0;
      const scroller = document.querySelector<HTMLElement>(
        '[data-lesson-scroll="true"]'
      );
      setVisible(
        window.scrollY > SHOW_AFTER_PX ||
          (scroller?.scrollTop ?? 0) > SHOW_AFTER_PX
      );
    };
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };

    onScroll();
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scroll", onScroll, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname, onExercise]);

  if (onExercise) return null;

  function scrollToTop() {
    const behavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? "auto"
      : "smooth";
    document
      .querySelector<HTMLElement>('[data-lesson-scroll="true"]')
      ?.scrollTo({ top: 0, behavior });
    window.scrollTo({ top: 0, behavior });
  }

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      data-visible={visible}
      className="back-to-top fixed bottom-5 right-5 z-40 grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-muted shadow-md transition-all duration-200 hover:border-line-strong hover:text-ink data-[visible=false]:pointer-events-none data-[visible=false]:translate-y-2 data-[visible=false]:opacity-0 print:hidden"
    >
      <ArrowUpIcon className="h-4 w-4" />
    </button>
  );
}
