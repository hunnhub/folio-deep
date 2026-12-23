import Link from "next/link";
import type { LessonExerciseSummary } from "@/lib/exercise-types";
import { exerciseHref } from "@/lib/exercises";
import {
  ArrowRightIcon,
  ClockIcon,
  LayersIcon,
  ListIcon,
  TimerIcon,
} from "@/components/learn-icons";
import { PendingDot } from "@/components/link-pending";
import { ExamEntry } from "@/components/exam-room/exam-entry";

export function ExerciseLaunchCard({
  exercise,
}: {
  exercise: LessonExerciseSummary;
}) {
  if (exercise.examRoom) {
    return (
      <ExamEntry
        courseSlug={exercise.courseSlug}
        description={exercise.description}
        href={exerciseHref(exercise.courseSlug, exercise.lessonSlug)}
        lessonSlug={exercise.lessonSlug}
        minutes={exercise.timeLimitMinutes ?? exercise.estimatedMinutes}
        passPercent={exercise.passingScorePercent}
        questionCount={exercise.questionCount}
        title={exercise.title}
      />
    );
  }

  return (
    <section className="mt-12 rounded-xl border border-line-strong bg-surface/45 p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label text-[0.62rem]">
            Exercise
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight">
            Test what you learned
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {exercise.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            <span className="label inline-flex items-center gap-1.5 text-faint">
              <ListIcon className="h-3.5 w-3.5" />
              {exercise.questionCount} questions
            </span>
            <span className="label inline-flex items-center gap-1.5 text-faint">
              <ClockIcon className="h-3.5 w-3.5" />
              about {exercise.estimatedMinutes} min
            </span>
            {exercise.variantCount > 1 && (
              <span className="label inline-flex items-center gap-1.5 text-faint">
                <LayersIcon className="h-3.5 w-3.5" />
                {exercise.variantCount} question sets
              </span>
            )}
            {exercise.timeLimitMinutes && (
              <span className="label inline-flex items-center gap-1.5 text-faint">
                <TimerIcon className="h-3.5 w-3.5" />
                timed option, {exercise.timeLimitMinutes} min
              </span>
            )}
          </div>
        </div>

        <Link
          href={exerciseHref(exercise.courseSlug, exercise.lessonSlug)}
          className="group inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition-opacity hover:opacity-90"
        >
          Start the exercise
          <PendingDot />
          <ArrowRightIcon
            aria-hidden
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Link>
      </div>
    </section>
  );
}
