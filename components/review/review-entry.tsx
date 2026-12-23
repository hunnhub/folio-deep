"use client";

import Link from "next/link";
import type { ReviewCard } from "@/lib/review-deck";
import { isDue, isMature } from "@/lib/srs";
import {
  NEW_CARDS_PER_DAY,
  useReviewSchedule,
} from "@/lib/use-review-schedule";
import { ArrowRightIcon } from "@/components/learn-icons";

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

  const parts: string[] = [];
  if (hydrated) {
    parts.push(`${due} due now`);
    if (newAvailable > 0) parts.push(`${newAvailable} new today`);
    if (mature > 0) parts.push(`${mature} in long-term memory`);
  }
  const detail = hydrated
    ? `${joinPhrases(parts)}, from ${deck.length} words in this guide.`
    : `${deck.length} words in this guide.`;

  return (
    <section aria-label="Daily review" className="min-w-0">
      <h2 className="text-sm font-medium text-muted">Daily review</h2>
      <p className="mt-2 font-display text-lg font-semibold leading-snug text-ink">
        {headline}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        {detail.charAt(0).toUpperCase() + detail.slice(1)}
      </p>

      <Link
        href={reviewHref}
        className="group mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-accent"
      >
        {waiting > 0 ? "Start review" : "Open review"}
        <ArrowRightIcon
          aria-hidden
          className="h-3.5 w-3.5 text-accent transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </Link>

      <p className="mt-3 text-xs leading-relaxed text-faint">
        Spaced repetition. Saved privately on this device.
      </p>
    </section>
  );
}

/** "a", "a and b", "a, b and c". */
function joinPhrases(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
