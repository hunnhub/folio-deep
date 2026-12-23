"use client";

import { useEffect } from "react";
import { recordGuideBookmark } from "@/lib/use-guide-bookmarks";

/** How far down the lesson counts as having read it, not just opened it. */
const READ_DEPTH = 0.25;

/**
 * Bookmarks the lesson as the place to resume its guide, once the reader has
 * scrolled a quarter of the way through it. Opening a lesson to peek, or
 * paging past it with the arrow keys, leaves the bookmark where it was.
 * Renders nothing. Follows the same scroller as ReadingProgress: the lesson
 * column scrolls on its own on wide screens and with the window on phones.
 */
export function LessonBookmark({
  courseSlug,
  lessonSlug,
}: {
  courseSlug: string;
  lessonSlug: string;
}) {
  useEffect(() => {
    let frame = 0;
    let recorded = false;
    const scroller = document.querySelector<HTMLElement>(
      '[data-lesson-scroll="true"]'
    );

    function depth(): number {
      const ownScroll =
        scroller &&
        scroller.scrollHeight > scroller.clientHeight + 1 &&
        getComputedStyle(scroller).overflowY !== "visible";
      const top = ownScroll ? scroller.scrollTop : window.scrollY;
      const height = ownScroll
        ? scroller.scrollHeight - scroller.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight;
      return height > 0 ? top / height : 0;
    }

    function check() {
      frame = 0;
      if (recorded || depth() < READ_DEPTH) return;
      recorded = true;
      recordGuideBookmark(courseSlug, lessonSlug);
      stop();
    }

    function onScroll() {
      if (frame === 0) frame = requestAnimationFrame(check);
    }

    function stop() {
      window.removeEventListener("scroll", onScroll);
      scroller?.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    scroller?.addEventListener("scroll", onScroll, { passive: true });
    return stop;
  }, [courseSlug, lessonSlug]);

  return null;
}
