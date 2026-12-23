"use client";

import Link from "next/link";
import type { ProgressLesson } from "@/lib/guide-progress";
import type { PlannedLesson } from "@/lib/guide-shelf";
import { lessonLabel } from "@/lib/lesson-number";
import { ArrowRightIcon } from "@/components/learn-icons";
import { PendingDot } from "@/components/link-pending";
import { LessonStrip, stripStates } from "./lesson-strip";
import { useGuideState } from "./use-guide-state";

/**
 * The state line under a guide on the shelf: how much is written, how far
 * this reader is, the lesson strip, and the one lesson to open next. The
 * counts come from the server; the personal half fills in from this
 * browser's progress once it is read.
 */
export function GuideProgress({
  slug,
  lessons,
  upcoming,
  writtenSentence,
  hasMorePlanned,
}: {
  slug: string;
  lessons: ProgressLesson[];
  upcoming: PlannedLesson[];
  /** "17 of 43 lessons written so far", from the server. */
  writtenSentence: string;
  /** More lessons or parts are planned than are written. */
  hasMorePlanned: boolean;
}) {
  const { state, completed } = useGuideState(slug, lessons);

  const personal =
    state.kind === "new"
      ? null
      : state.kind === "finished"
        ? hasMorePlanned
          ? "You have read all of them so far."
          : "You have finished it."
        : state.done > 0
          ? `You have finished ${state.done} of them.`
          : "You have started reading it.";

  const next = state.next;
  const label = next ? lessonLabel(next.number, { lower: true }) : null;
  const lead =
    state.kind === "new"
      ? "Start with"
      : state.kind === "reading"
        ? "Back to"
        : "Continue with";

  return (
    <div className="mt-4">
      <p className="text-[0.95rem] leading-relaxed text-muted">
        {writtenSentence}.{personal ? ` ${personal}` : ""}
      </p>

      <LessonStrip
        className="mt-3"
        states={stripStates({
          lessons,
          upcoming,
          completed,
          next: state.kind === "new" ? null : (next?.slug ?? null),
        })}
      />

      {next && (
        <Link
          href={`/learn/${slug}/${next.slug}`}
          className="group mt-4 inline-flex max-w-full items-baseline gap-1.5 text-[0.95rem] leading-snug"
        >
          <span className="min-w-0">
            <span className="font-semibold text-ink transition-colors group-hover:text-accent">
              {lead} {label ?? next.title}
            </span>
            {label && (
              <span className="text-muted">
                {" "}
                · {next.title}
              </span>
            )}
            <PendingDot />
          </span>
          <ArrowRightIcon
            aria-hidden
            className="h-3.5 w-3.5 shrink-0 translate-y-0.5 text-accent transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      )}
    </div>
  );
}
