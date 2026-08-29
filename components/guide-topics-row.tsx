"use client";

import Link from "next/link";
import { useTopicProgress } from "@/lib/use-topic-progress";
import { ListIcon } from "@/components/learn-icons";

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
}: {
  href: string;
  title: string;
  description: string;
  storageKey: string;
  total: number;
}) {
  const { completed, hydrated } = useTopicProgress(storageKey);
  // Ticks from an earlier revision of the checklist can outlive their item, so
  // clamp rather than ever showing a count above the total.
  const done = Math.min(completed.length, total);

  return (
    <Link
      href={href}
      className="group grid gap-2 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
    >
      <span className="label flex items-center justify-between text-faint sm:block sm:w-6">
        <ListIcon aria-hidden className="h-3.5 w-3.5" />
        <span className="sm:hidden">
          {hydrated ? `${done}/${total}` : `${total} topics`}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block break-words font-display text-lg leading-snug text-ink transition-colors group-hover:text-accent">
          {title}
        </span>
        <span className="mt-0.5 block break-words text-sm leading-relaxed text-muted">
          {description}
        </span>
      </span>
      <span className="label hidden shrink-0 text-faint sm:block">
        {hydrated ? `${done}/${total} covered` : `${total} topics`}
      </span>
    </Link>
  );
}
