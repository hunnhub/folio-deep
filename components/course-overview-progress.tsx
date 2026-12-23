"use client";

import Link from "next/link";
import type { ProgressLesson } from "@/lib/guide-progress";
import type { PlannedLesson } from "@/lib/guide-shelf";
import { lessonLabel } from "@/lib/lesson-number";
import { ArrowRightIcon } from "@/components/learn-icons";
import { LessonStrip, stripStates } from "@/components/shelf/lesson-strip";
import { useGuideState } from "@/components/shelf/use-guide-state";

/**
 * The reader's place in one guide, on its overview: the lesson to open next
 * (or the first one, on a first visit), how many are finished, and the lesson
 * strip. Reads the same browser-local progress as the lesson pages, and the
 * bookmark the lesson pages leave once a lesson has been read.
 */
export function CourseOverviewProgress({
  courseSlug,
  lessons,
  upcoming,
  written,
}: {
  courseSlug: string;
  lessons: ProgressLesson[];
  upcoming: PlannedLesson[];
  /** Written lessons, appendix pages not counted. */
  written: number;
}) {
  const { state, completed } = useGuideState(courseSlug, lessons);

  const started = state.kind !== "new";
  const target = state.next ?? lessons[0];
  if (!target) return null;
  const label = lessonLabel(target.number);
  const nextToWrite = upcoming[0];

  const heading =
    state.kind === "new"
      ? "Where to begin"
      : state.kind === "finished"
        ? "You have read it all"
        : "Where you left off";

  const progressSentence =
    state.kind === "new"
      ? null
      : state.kind === "finished"
        ? nextToWrite
          ? `You have finished all ${written} lessons written so far. ${lessonLabel(nextToWrite.number)}, ${nextToWrite.title}, is the next one to be written.`
          : "You have finished every lesson in this guide."
        : `You have finished ${state.done} of the ${written} ${
            upcoming.length > 0 ? "written " : ""
          }lessons.`;

  return (
    <section
      aria-labelledby="your-place"
      className="relative rounded-lg border border-line-strong bg-card px-5 pb-6 pt-4 sm:px-6"
    >
      {started && <span aria-hidden className="bookmark-ribbon" />}
      <h2 id="your-place" className="pr-8 text-sm font-medium text-muted">
        {heading}
      </h2>

      {state.kind === "finished" ? (
        <p className="mt-3 max-w-xl text-pretty leading-relaxed text-ink">
          {progressSentence}
        </p>
      ) : (
        <>
          <p className="mt-3 text-balance font-display text-xl font-semibold leading-snug text-ink sm:text-[1.4rem]">
            {target.title}
          </p>
          <p className="mt-1.5 text-sm text-faint">
            {label ? `${label} · ` : ""}
            {target.readingTime} min
            {state.kind === "reading" ? " · you were partway through" : ""}
          </p>
          {progressSentence && (
            <p className="mt-3 text-sm text-muted">{progressSentence}</p>
          )}
        </>
      )}

      <LessonStrip
        large
        className="mt-4"
        states={stripStates({
          lessons,
          upcoming,
          completed,
          next: started ? (state.next?.slug ?? null) : null,
        })}
      />

      <Link
        href={`/learn/${courseSlug}/${target.slug}`}
        className="desk-button mt-5"
      >
        {state.kind === "new"
          ? "Start reading"
          : state.kind === "finished"
            ? "Read it again from the start"
            : "Continue reading"}
        <ArrowRightIcon aria-hidden className="h-4 w-4" />
      </Link>
    </section>
  );
}
