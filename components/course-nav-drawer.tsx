"use client";

import { useEffect, useState } from "react";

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
            <ContentsIcon />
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

      <div className="lg:hidden" aria-hidden={!open}>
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
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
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

/**
 * A table-of-contents glyph (ruled lines led by markers) rather than a generic
 * hamburger, so the control reads as "jump to a lesson", not "site menu".
 */
function ContentsIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 6h11M9 12h11M9 18h11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="4.25" cy="6" r="1.35" fill="currentColor" />
      <circle cx="4.25" cy="12" r="1.35" fill="currentColor" />
      <circle cx="4.25" cy="18" r="1.35" fill="currentColor" />
    </svg>
  );
}
