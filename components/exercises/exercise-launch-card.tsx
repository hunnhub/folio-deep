import Link from "next/link";
import type { LessonExerciseSummary } from "@/lib/exercise-types";
import { exerciseHref } from "@/lib/exercises";

export function ExerciseLaunchCard({
  exercise,
}: {
  exercise: LessonExerciseSummary;
}) {
  return (
    <section className="mt-12 rounded-xl border border-line-strong bg-surface/45 p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label text-[0.62rem]">Exercise</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight">
            Test what you learned
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {exercise.description}
          </p>
          <p className="label mt-4 text-faint">
            {exercise.questionCount} questions · {exercise.estimatedMinutes} min
            {exercise.variantCount > 1 ? ` · ${exercise.variantCount} versions` : ""}
            {exercise.timeLimitMinutes
              ? ` · timed option ${exercise.timeLimitMinutes} min`
              : ""}
          </p>
        </div>

        <Link
          href={exerciseHref(exercise.courseSlug, exercise.lessonSlug)}
          className="group inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition-opacity hover:opacity-90"
        >
          Start exercise
          <span
            aria-hidden
            className="transition-transform duration-200 group-hover:translate-x-1"
          >
            -&gt;
          </span>
        </Link>
      </div>
    </section>
  );
}
