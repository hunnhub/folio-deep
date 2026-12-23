"use client";

import Link from "next/link";
import type { ExamRoomConfig } from "@/lib/exercise-types";
import { ArrowRightIcon } from "@/components/learn-icons";
import { readiness } from "./readiness";
import { useDueCount, useExamLedger, useMistakeBank } from "./study-store";

/**
 * The review call to action on an exam-prep guide's overview: questions due
 * in the mistake bank, and the readiness estimate once there is one. Reads
 * the same device-local stores as the review page.
 */
export function ExamReviewEntry({
  courseSlug,
  reviewHref,
  room,
}: {
  courseSlug: string;
  reviewHref: string;
  room: ExamRoomConfig;
}) {
  const bank = useMistakeBank(courseSlug);
  const ledger = useExamLedger(courseSlug);
  const due = useDueCount(courseSlug);
  const saved = bank ? Object.keys(bank.entries).length : 0;
  const ready = ledger ? readiness(ledger, room) : null;

  const headline =
    due === null
      ? "Your mistake bank"
      : due > 0
        ? `${due} ${due === 1 ? "question" : "questions"} to review`
        : saved > 0
          ? "Nothing due right now"
          : "No mistakes saved yet";

  const savedSentence =
    due === null
      ? null
      : saved === 0
        ? null
        : `${saved} ${saved === 1 ? "question is" : "questions are"} saved from your exam simulations.`;

  const readinessSentence = !ready
    ? null
    : ready.estimate === null
      ? ready.answered === 0
        ? "Readiness appears after your first exam simulation."
        : "Readiness needs a few more exam answers."
      : `Readiness is ${ready.estimate}% across ${ready.covered} of ${room.domains.length} ${room.sectionLabel.toLowerCase()}s, against a pass line of ${ready.pass}%.`;

  return (
    <section aria-label="Review" className="min-w-0">
      <h2 className="text-sm font-medium text-muted">Review</h2>
      <p className="mt-2 font-display text-lg font-semibold leading-snug text-ink">
        {headline}
      </p>
      {(savedSentence || readinessSentence) && (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          {[savedSentence, readinessSentence].filter(Boolean).join(" ")}
        </p>
      )}

      <Link
        href={reviewHref}
        className="group mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-accent"
      >
        {due && due > 0 ? "Start review" : "Open review"}
        <ArrowRightIcon
          aria-hidden
          className="h-3.5 w-3.5 text-accent transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </Link>

      <p className="mt-3 text-xs leading-relaxed text-faint">
        Missed questions come back on a spaced schedule. Saved privately on
        this device.
      </p>
    </section>
  );
}
