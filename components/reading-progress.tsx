"use client";

import { useEffect, useState } from "react";

/**
 * A hairline progress indicator pinned to the top of the viewport while
 * reading an article. Subtle by design: a sense of place, not a gauge.
 */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const lessonScroller = document.querySelector<HTMLElement>(
      '[data-lesson-scroll="true"]'
    );

    function update() {
      frame = 0;
      const useLessonScroller =
        lessonScroller &&
        lessonScroller.scrollHeight > lessonScroller.clientHeight + 1 &&
        getComputedStyle(lessonScroller).overflowY !== "visible";
      const scrollTop = useLessonScroller
        ? lessonScroller.scrollTop
        : window.scrollY;
      const height = useLessonScroller
        ? lessonScroller.scrollHeight - lessonScroller.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(1, scrollTop / height) : 0);
    }

    function onScroll() {
      if (frame === 0) frame = requestAnimationFrame(update);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    lessonScroller?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      lessonScroller?.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}
