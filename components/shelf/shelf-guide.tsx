import Link from "next/link";
import type { ShelfGuide } from "@/lib/guide-shelf";
import { writtenSentence } from "@/lib/guide-shelf";
import { LockIcon } from "@/components/learn-icons";
import { PendingTitle } from "@/components/link-pending";
import { GuideCover } from "./guide-cover";
import { GuideProgress } from "./guide-progress";

/**
 * One guide on the shelf: its cover, title and description, then where it
 * stands (written versus planned, and this reader's place in it). The title
 * is the link to the guide; the cover repeats it for the pointer only, so a
 * keyboard reader meets each guide once, then its next lesson.
 */
export function ShelfGuideEntry({
  guide,
  eager = false,
}: {
  guide: ShelfGuide;
  eager?: boolean;
}) {
  const hasMorePlanned =
    (guide.planned !== null && guide.written < guide.planned) ||
    guide.plannedSections.length > 0;

  return (
    <li className="shelf-guide grid gap-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-9">
      <Link
        href={guide.href}
        tabIndex={-1}
        aria-hidden
        className="block max-w-md self-start"
      >
        <GuideCover src={guide.cover} eager={eager} />
      </Link>

      <div className="min-w-0">
        <h3 className="text-balance font-display text-[1.4rem] font-semibold leading-tight tracking-tight sm:text-2xl">
          <Link
            href={guide.href}
            className="text-ink transition-colors hover:text-accent"
          >
            <PendingTitle>{guide.title}</PendingTitle>
          </Link>
        </h3>
        {guide.status === "private" && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-faint">
            <LockIcon className="h-3.5 w-3.5" />
            Private, not released yet
          </p>
        )}
        <p className="mt-2 max-w-2xl text-pretty leading-relaxed text-muted">
          {guide.description}
        </p>

        <GuideProgress
          slug={guide.slug}
          lessons={guide.lessons}
          upcoming={guide.upcoming}
          writtenSentence={writtenSentence(guide)}
          hasMorePlanned={hasMorePlanned}
        />
      </div>
    </li>
  );
}
