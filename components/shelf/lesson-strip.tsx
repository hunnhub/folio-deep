import type { ProgressLesson } from "@/lib/guide-progress";
import type { PlannedLesson } from "@/lib/guide-shelf";

export type StripState = "done" | "written" | "next" | "planned";

/**
 * One tick per lesson, in lesson order: finished, written, the one the reader
 * is up to, and the planned lessons not written yet as empty outlines. It
 * repeats what the sentence beside it says in numbers, so it is hidden from
 * assistive technology. Appendix pages (no number) are left out.
 */
export function LessonStrip({
  states,
  large = false,
  className = "",
}: {
  states: StripState[];
  large?: boolean;
  className?: string;
}) {
  if (states.length === 0) return null;
  return (
    <span
      aria-hidden
      className={`lesson-strip ${large ? "lesson-strip--large" : ""} ${className}`}
    >
      {states.map((state, index) => (
        <span key={index} data-state={state} />
      ))}
    </span>
  );
}

export function stripStates({
  lessons,
  upcoming,
  completed,
  next,
}: {
  lessons: ProgressLesson[];
  upcoming: PlannedLesson[];
  /** Completed lesson slugs; empty before the browser's progress is read. */
  completed: ReadonlySet<string>;
  /** Slug of the lesson the reader is up to, if they have started. */
  next: string | null;
}): StripState[] {
  const ticks: { number: number; state: StripState }[] = [];
  lessons.forEach((lesson) => {
    if (lesson.number === null) return;
    ticks.push({
      number: lesson.number,
      state: completed.has(lesson.slug)
        ? "done"
        : lesson.slug === next
          ? "next"
          : "written",
    });
  });
  upcoming.forEach((lesson) =>
    ticks.push({ number: lesson.number, state: "planned" })
  );
  return ticks
    .sort((a, b) => a.number - b.number)
    .map((tick) => tick.state);
}
