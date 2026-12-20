"use client";

import Link from "next/link";
import type { ExamRoomConfig } from "@/lib/exercise-types";
import { ArrowRightIcon, TargetIcon } from "@/components/learn-icons";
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
      ? "Mistake bank"
      : due > 0
        ? `${due} ${due === 1 ? "question" : "questions"} to review`
        : saved > 0
          ? "Nothing due right now"
          : "No mistakes saved yet";

  return (
    <div className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="label flex items-center justify-between">
        <span>Review</span>
        <span className="inline-flex items-center gap-1 text-faint">
          <TargetIcon className="h-3.5 w-3.5" />
          {saved} saved
        </span>
      </div>

      <p className="mt-2 font-display text-lg text-ink">{headline}</p>

      {ready && (
        <p className="mt-1 text-xs text-muted">
          {ready.estimate === null
            ? ready.answered === 0
              ? "Readiness appears after your first exam simulation."
              : "Readiness needs a few more exam answers."
            : `Readiness ${ready.estimate}% from ${ready.covered} of ${room.domains.length} ${room.sectionLabel.toLowerCase()}s · pass line ${ready.pass}%`}
        </p>
      )}

      <Link
        href={reviewHref}
        className="group mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-opacity hover:opacity-90"
      >
        {due && due > 0 ? "Start review" : "Open review"}
        <ArrowRightIcon
          aria-hidden
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
        />
      </Link>

      <p className="mt-3 text-xs text-faint">
        Missed questions come back on a spaced schedule. Saved privately on this
        device.
      </p>
    </div>
  );
}
