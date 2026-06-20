"use client";

import { usePathname } from "next/navigation";

/**
 * The menu button that opens the course contents drawer on small screens.
 * Lives in the header but only shows on a course lesson page, and only below
 * `lg` (where there is no static sidebar). Tapping it dispatches the event the
 * drawer listens for, so the two stay decoupled.
 */
export function CourseNavButton() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const onLesson = segments[0] === "learn" && segments.length === 3;
  if (!onLesson) return null;

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("course-nav:open"))}
      aria-label="Open guide contents"
      className="-ml-1.5 grid h-9 w-9 place-items-center rounded-md text-muted transition-colors hover:text-ink lg:hidden"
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
  );
}
