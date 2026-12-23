"use client";

import Link from "next/link";
import { guideState, type ProgressLesson } from "@/lib/guide-progress";
import { lessonLabel } from "@/lib/lesson-number";
import { useCoursesProgress } from "@/lib/use-course-progress";
import { useGuideBookmarks } from "@/lib/use-guide-bookmarks";
import { ArrowRightIcon } from "@/components/learn-icons";
import { PendingDot } from "@/components/link-pending";

export type LeftOffGuide = {
  slug: string;
  title: string;
  lessons: ProgressLesson[];
};

/**
 * "Where you left off", at the top of the shelf for a returning reader: the
 * guide read most recently and the lesson to open, with any other guides in
 * progress listed under it. Built only from this browser's own progress, so
 * it renders nothing on the server and nothing for a first visit.
 */
export function LeftOff({ guides }: { guides: LeftOffGuide[] }) {
  const progress = useCoursesProgress(guides.map((guide) => guide.slug));
  const bookmarks = useGuideBookmarks();

  const open = guides
    .map((guide, order) => ({
      guide,
      order,
      at: bookmarks[guide.slug]?.at ?? 0,
      state: guideState(
        guide.lessons,
        progress[guide.slug] ?? [],
        bookmarks[guide.slug]
      ),
    }))
    .filter(
      ({ state }) => state.kind === "reading" || state.kind === "next"
    )
    .sort((a, b) => b.at - a.at || a.order - b.order);

  if (open.length === 0) return null;
  const [current, ...others] = open;
  const lesson = current.state.next;
  if (!lesson) return null;
  const label = lessonLabel(lesson.number);

  return (
    <section
      aria-labelledby="left-off-title"
      className="left-off relative self-start rounded-lg border border-line-strong bg-card px-5 pb-5 pt-4 sm:px-6"
    >
      <span aria-hidden className="bookmark-ribbon" />
      <h2
        id="left-off-title"
        className="pr-8 text-sm font-medium text-muted"
      >
        Where you left off
      </h2>

      <p className="mt-4 text-sm text-muted">{current.guide.title}</p>
      <p className="mt-1 text-balance font-display text-xl font-semibold leading-snug text-ink">
        {lesson.title}
      </p>
      <p className="mt-1.5 text-sm text-faint">
        {label ? `${label} · ` : ""}
        {lesson.readingTime} min
        {current.state.kind === "reading" ? " · you were partway through" : ""}
      </p>

      <Link
        href={`/learn/${current.guide.slug}/${lesson.slug}`}
        className="desk-button mt-5"
      >
        Continue reading
        <ArrowRightIcon aria-hidden className="h-4 w-4" />
      </Link>

      {others.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="text-sm font-medium text-muted">Also in progress</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {others.map(({ guide, state }) => {
              const next = state.next;
              if (!next) return null;
              const nextLabel = lessonLabel(next.number, { lower: true });
              return (
                <li key={guide.slug}>
                  <Link
                    href={`/learn/${guide.slug}/${next.slug}`}
                    className="link text-ink"
                  >
                    {guide.title}
                    <PendingDot />
                  </Link>
                  <span className="text-faint">
                    {" "}
                    {nextLabel ? `${nextLabel} next` : `${next.title} next`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
