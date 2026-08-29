"use client";

import { useEffect, useState } from "react";
import { CloseIcon, ListIcon } from "@/components/learn-icons";

/**
 * The course contents on small screens. A slim bar pinned just under the site
 * header carries a "Contents" button (so the control never sits on top of the
 * lesson heading) plus the reader's place in the guide; tapping it opens a
 * left slide-out drawer. The whole thing is hidden at `lg` and up, where the
 * static sidebar rail takes over.
 */
export function CourseNavDrawer({
  children,
  position,
}: {
  children: React.ReactNode;
  /** The reader's place in the guide, shown beside the Contents button. */
  position?: { index: number; total: number };
}) {
  const [open, setOpen] = useState(false);

  // While open: lock body scroll and close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      {/* Mobile contents bar: sits flush under the sticky site header so it
          shares the chrome and never overlaps the article. */}
      <div className="sticky top-14 z-30 border-b border-line bg-paper/85 backdrop-blur-md lg:hidden">
        <div className="flex h-11 items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="-ml-1.5 inline-flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm font-medium text-ink transition-colors hover:text-accent"
          >
            <ListIcon className="h-[1.125rem] w-[1.125rem]" />
            Contents
          </button>
          {position && (
            <span className="label text-[0.6rem] text-faint">
              Lesson {position.index + 1}{" "}
              <span className="text-faint/70">/ {position.total}</span>
            </span>
          )}
        </div>
      </div>

      {/* `contents` keeps this wrapper out of layout entirely. Both children
          are position:fixed, so it only ever was a zero-height box in normal
          flow — but that box is what Next.js picked as the scroll anchor when
          a lesson opened, and scrolling it into view left the reader partway
          down the page. Skipped now, the anchor falls through to the lesson
          itself. `display: contents` (unlike `position: fixed`) starts no
          stacking context, so the z-60/z-61 layering below is unchanged. */}
      <div className="contents lg:hidden" aria-hidden={!open}>
        {/* Backdrop */}
        <div
          onClick={() => setOpen(false)}
          className={`fixed inset-0 z-[60] bg-ink/40 transition-opacity duration-300 ${
            open ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />

        {/* Panel */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Guide contents"
          className={`fixed inset-y-0 left-0 z-[61] flex w-[min(86vw,20rem)] flex-col bg-paper shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "pointer-events-none -translate-x-full"
          }`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
            <span className="label text-[0.6rem]">Guide contents</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close guide contents"
              className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="scrollbar-slim flex-1 overflow-y-auto px-5 py-6">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
