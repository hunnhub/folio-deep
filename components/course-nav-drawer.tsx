"use client";

import { useEffect, useState } from "react";

/**
 * The course contents on small screens: a left slide-out drawer. Hidden
 * entirely at `lg` and up, where the static sidebar rail takes over.
 */
export function CourseNavDrawer({ children }: { children: React.ReactNode }) {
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open guide contents"
        className="fixed left-3 top-16 z-50 grid h-9 w-9 place-items-center rounded-md border border-line bg-paper text-muted shadow-sm transition-colors hover:border-line-strong hover:text-ink lg:hidden"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>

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
