"use client";

import Link from "next/link";
import { useState } from "react";
import { useExerciseAttempts } from "@/components/exercises/use-exercise-attempts";
import { PendingDot } from "@/components/link-pending";
import {
  formatClock,
  formatWhen,
  isSession,
  sessionKey,
  useStored,
} from "./exam-store";

/**
 * The way into the exam room from a lesson: what the set is, what it asks for,
 * and where you left it. An exam that is still running comes first, because
 * its clock doesn't stop.
 */
export function ExamEntry({
  courseSlug,
  description,
  href,
  lessonSlug,
  minutes,
  passPercent,
  questionCount,
  title,
}: {
  courseSlug: string;
  description: string;
  href: string;
  lessonSlug: string;
  minutes: number;
  passPercent: number;
  questionCount: number;
  title: string;
}) {
  // Read once: the line below is a reminder, not a second clock.
  const [openedAt] = useState(() => Date.now());
  const session = useStored(sessionKey(courseSlug, lessonSlug), isSession);
  const { attempts } = useExerciseAttempts(courseSlug, lessonSlug);
  const left = session ? Math.ceil((session.deadline - openedAt) / 1000) : 0;
  const last = attempts[0];

  return (
    <section aria-labelledby="exam-entry" className="mt-14 border-t-2 border-ink pt-5">
      <h2 id="exam-entry" className="font-display text-2xl font-semibold leading-tight">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl leading-relaxed text-muted">{description}</p>
      <p className="mt-3 text-ink">
        {`${questionCount} questions in ${minutes} minutes, on a screen laid out like the real one. ${passPercent}% to pass.`}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link
          href={href}
          className="relative inline-flex min-h-12 items-center justify-center rounded bg-ink px-6 font-semibold text-paper transition-opacity hover:opacity-90"
        >
          {session ? "Go back to the exam" : last ? "Take it again" : "Go to the exam"}
          <span className="absolute right-2 inline-flex">
            <PendingDot />
          </span>
        </Link>
        {session ? (
          <p className="text-sm font-medium text-ink">
            {left > 0
              ? `Your exam is still open, with ${formatClock(left)} left.`
              : "Your time ran out while you were away. The answers are saved."}
          </p>
        ) : last ? (
          <p className="text-sm text-muted">
            {`Last result: ${last.scorePercent}%, ${last.passed ? "passed" : "not passed"}, ${formatWhen(last.completedAt)}`}
          </p>
        ) : null}
      </div>
    </section>
  );
}
