"use client";

import Link from "next/link";
import type { ReviewCard } from "@/lib/review-deck";
import { isDue, isMature } from "@/lib/srs";
import {
  NEW_CARDS_PER_DAY,
  useReviewSchedule,
} from "@/lib/use-review-schedule";
import { ArrowRightIcon, LayersIcon } from "@/components/learn-icons";

/**
 * The review call to action on a course overview. It reads the same
 * device-local schedule the review screen writes, so the "due" count is live
 * and honest: a signal of what is ready, not a pressure to keep a streak.
 */
export function ReviewEntry({
  courseSlug,
  deck,
  reviewHref,
}: {
  courseSlug: string;
  deck: ReviewCard[];
  reviewHref: string;
}) {
  const { state, hydrated, todayIntroCount } = useReviewSchedule(courseSlug);

  const now = new Date();
  let due = 0;
  let seen = 0;
  let mature = 0;
  for (const card of deck) {
    const stored = state.cards[card.id];
    if (!stored) continue;
    seen += 1;
    if (isDue(stored, now)) due += 1;
    if (isMature(stored)) mature += 1;
  }

  const remainingNew = Math.max(0, NEW_CARDS_PER_DAY - todayIntroCount);
  const newAvailable = Math.min(remainingNew, deck.length - seen);
  const waiting = due + newAvailable;

  const headline = !hydrated
    ? "Vocabulary review"
    : waiting > 0
      ? `${waiting} ${waiting === 1 ? "card" : "cards"} ready`
      : "You are all caught up";

  return (
    <div className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="label flex items-center justify-between">
        <span>Daily review</span>
        <span className="inline-flex items-center gap-1 text-faint">
          <LayersIcon className="h-3.5 w-3.5" />
          {deck.length} words
        </span>
      </div>

      <p className="mt-2 font-display text-lg text-ink">{headline}</p>

      {hydrated && (
        <p className="mt-1 text-xs text-muted">
          {due} due
          {newAvailable > 0 ? ` · ${newAvailable} new today` : ""}
          {mature > 0 ? ` · ${mature} in memory` : ""}
        </p>
      )}

      <Link
        href={reviewHref}
        className="group mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper transition-opacity hover:opacity-90"
      >
        {waiting > 0 ? "Start review" : "Open review"}
        <ArrowRightIcon
          aria-hidden
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
        />
      </Link>

      <p className="mt-3 text-xs text-faint">
        Spaced repetition. Saved privately on this device.
      </p>
    </div>
  );
}
