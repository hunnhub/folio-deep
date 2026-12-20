"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCourseProgress } from "@/lib/use-course-progress";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/learn-icons";
import { PendingDot } from "@/components/link-pending";

type PagerStop = { href: string; title: string };

/**
 * Paired previous/next cards at the foot of a lesson, plus arrow-key
 * navigation for readers working through a guide from the keyboard.
 * Clicking "Up next" marks the current lesson complete (moving on is the
 * strongest signal there is); the arrow keys just move, so flipping around
 * to peek at other lessons never rewrites your progress.
 */
export function LessonPager({
  courseSlug,
  lessonSlug,
  prev,
  next,
}: {
  courseSlug: string;
  lessonSlug: string;
  prev: PagerStop | null;
  next: PagerStop | null;
}) {
  const router = useRouter();
  const { setComplete } = useCourseProgress(courseSlug);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable], [role='dialog']"
        )
      )
        return;
      if (event.key === "ArrowLeft" && prev) router.push(prev.href);
      else if (event.key === "ArrowRight" && next) router.push(next.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router]);

  if (!prev && !next) return null;

  return (
    <>
      <nav
        aria-label="Neighbouring lessons"
        className="mt-10 grid gap-3 sm:grid-cols-2"
      >
        {prev && (
          <Link
            href={prev.href}
            rel="prev"
            className="group flex flex-col gap-1.5 rounded-lg border border-line p-4 transition-colors hover:border-accent/60 hover:bg-surface/40"
          >
            <span className="label flex items-center gap-1.5 text-[0.56rem] text-faint">
              <ArrowLeftIcon className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" />
              Previous
            </span>
            <span className="break-words font-display text-[0.95rem] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
              {prev.title}
              <PendingDot />
            </span>
          </Link>
        )}
        {next && (
          <Link
            href={next.href}
            rel="next"
            onClick={() => setComplete(lessonSlug, true)}
            className="group flex flex-col items-end gap-1.5 rounded-lg border border-line p-4 text-right transition-colors hover:border-accent/60 hover:bg-surface/40 sm:col-start-2"
          >
            <span className="label flex items-center gap-1.5 text-[0.56rem] text-faint">
              Up next
              <ArrowRightIcon className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
            <span className="break-words font-display text-[0.95rem] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
              {next.title}
              <PendingDot />
            </span>
          </Link>
        )}
      </nav>

      <p className="mt-4 hidden items-center justify-center gap-1.5 text-[0.64rem] text-faint lg:flex">
        <kbd className="kbd">&larr;</kbd>
        <kbd className="kbd">&rarr;</kbd>
        <span>move between lessons</span>
      </p>
    </>
  );
}
