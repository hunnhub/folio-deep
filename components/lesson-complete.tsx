"use client";

import Link from "next/link";
import { useCourseProgress } from "@/lib/use-course-progress";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CircleIcon,
} from "@/components/learn-icons";

export function LessonComplete({
  courseSlug,
  lessonSlug,
  nextHref,
  nextTitle,
}: {
  courseSlug: string;
  lessonSlug: string;
  nextHref?: string;
  nextTitle?: string;
}) {
  const { isComplete, setComplete } = useCourseProgress(courseSlug);
  const done = isComplete(lessonSlug);

  return (
    <div className="mt-12 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={() => setComplete(lessonSlug, !done)}
        aria-pressed={done}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
          done
            ? "border-accent bg-accent text-paper"
            : "border-line-strong text-ink hover:border-accent hover:text-accent"
        }`}
      >
        {done ? (
          <CheckCircleIcon className="h-4 w-4" />
        ) : (
          <CircleIcon className="h-4 w-4" />
        )}
        {done ? "Completed" : "Mark as complete"}
      </button>

      {nextHref && (
        <Link
          href={nextHref}
          onClick={() => setComplete(lessonSlug, true)}
          className="group inline-flex items-center gap-2 font-display text-ink"
        >
          <span className="border-b border-accent pb-0.5">
            Next: {nextTitle}
          </span>
          <ArrowRightIcon className="h-4 w-4 text-accent transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
