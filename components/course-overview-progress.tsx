"use client";

import Link from "next/link";
import { useCourseProgress } from "@/lib/use-course-progress";
import { ArrowRightIcon } from "@/components/learn-icons";

export function CourseOverviewProgress({
  courseSlug,
  lessons,
}: {
  courseSlug: string;
  lessons: { slug: string; title: string }[];
}) {
  const { completed, hydrated, isComplete } = useCourseProgress(courseSlug);

  const done = completed.filter((s) => lessons.some((l) => l.slug === s)).length;
  const total = lessons.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const allDone = hydrated && done === total && total > 0;
  const firstIncomplete = lessons.find((l) => !isComplete(l.slug)) ?? lessons[0];
  const target = allDone ? lessons[0] : firstIncomplete;

  const label =
    !hydrated || done === 0 ? "Start guide" : allDone ? "Review guide" : "Continue";

  return (
    <div className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="label flex items-center justify-between">
        <span>Your progress</span>
        <span className="text-ink">
          {hydrated ? `${done} of ${total} done` : `${total} lessons`}
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: hydrated ? `${pct}%` : "0%" }}
        />
      </div>
      {target && (
        <Link
          href={`/learn/${courseSlug}/${target.slug}`}
          className="group mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-opacity hover:opacity-90"
        >
          {label}
          <ArrowRightIcon
            aria-hidden
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Link>
      )}
      {hydrated && done > 0 && !allDone && firstIncomplete && (
        <p className="mt-3 text-xs text-faint">
          Up next: {firstIncomplete.title}
        </p>
      )}
    </div>
  );
}
