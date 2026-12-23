"use client";

import Link from "next/link";
import { useTopicProgress } from "@/lib/use-topic-progress";
import { ListIcon } from "@/components/learn-icons";
import { PendingTitle } from "@/components/link-pending";

/**
 * The pinned "Topics" row that opens a guide's checklist. It sits above the
 * lesson sections on the guide overview and reads the same localStorage key the
 * checklist itself writes, so the count here and the meter there never diverge.
 */
export function GuideTopicsRow({
  href,
  title,
  description,
  storageKey,
  total,
  writing,
  itemNoun = "topic",
}: {
  href: string;
  title: string;
  description: string;
  storageKey: string;
  total: number;
  /** For a guide still being written: how many of its lessons exist yet. */
  writing?: { written: number; linked: number };
  /** Singular word for one line, as the checklist names it. */
  itemNoun?: string;
}) {
  const { completed, hydrated } = useTopicProgress(storageKey);
  // Ticks from an earlier revision of the checklist can outlive their item, so
  // clamp rather than ever showing a count above the total.
  const done = Math.min(completed.length, total);

  const plural = (n: number) => `${itemNoun}${n === 1 ? "" : "s"}`;
  const covered = hydrated
    ? `${done} of ${total} ${plural(total)} covered`
    : `${total} ${plural(total)}`;
  const count =
    writing && writing.linked > 0 && writing.written < writing.linked
      ? `${covered}, lessons written for ${writing.written} so far`
      : covered;

  // Same row shape as a lesson: a marker in the gutter, then the title with
  // the description and the count stacked beneath it.
  return (
    <Link
      href={href}
      className="group grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3 py-4 sm:grid-cols-[2.25rem_minmax(0,1fr)] sm:gap-x-4"
    >
      <span className="text-faint">
        <ListIcon aria-hidden className="h-4 w-4 translate-y-0.5" />
      </span>
      <span className="min-w-0">
        <PendingTitle className="block break-words font-display text-[1.05rem] font-semibold leading-snug text-ink transition-colors group-hover:text-accent sm:text-lg">
          {title}
        </PendingTitle>
        <span className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-muted sm:line-clamp-none">
          {description}
        </span>
        <span className="mt-2 block text-sm text-faint">{count}.</span>
      </span>
    </Link>
  );
}
