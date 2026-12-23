"use client";

import Link from "next/link";
import type { ProgressLesson } from "@/lib/guide-progress";
import { formatLessonNumber } from "@/lib/lesson-number";
import { CheckIcon } from "@/components/learn-icons";
import { PendingTitle } from "@/components/link-pending";
import { useGuideState } from "./use-guide-state";

export type ListLesson = ProgressLesson & { description?: string };

/**
 * A guide's lessons by section, each under the number the lessons cite it
 * by. Once this browser's progress is read, finished lessons get a check and
 * the lesson the reader is up to gets the bookmark ribbon. Parts that are
 * planned but have no lessons yet are listed at the end as not written.
 */
export function CourseLessonList({
  courseSlug,
  lessons,
  sections,
  plannedSections,
}: {
  courseSlug: string;
  /** Every lesson in reading order, for working out the reader's place. */
  lessons: ProgressLesson[];
  sections: { name: string; lessons: ListLesson[] }[];
  plannedSections: string[];
}) {
  const { state, completed } = useGuideState(courseSlug, lessons);
  const nextSlug =
    state.kind === "reading" || state.kind === "next" ? state.next.slug : null;

  return (
    <div className="space-y-12">
      {sections.map((section, index) => (
        <section key={section.name} aria-labelledby={`part-${index}`}>
          <h2
            id={`part-${index}`}
            className="font-display text-xl font-semibold tracking-tight"
          >
            {section.name}
          </h2>
          <ol className="mt-3 border-t border-line">
            {section.lessons.map((lesson) => {
              const done = completed.has(lesson.slug);
              const isNext = lesson.slug === nextSlug;
              const number = formatLessonNumber(lesson.number);
              return (
                <li
                  key={lesson.slug}
                  className="lesson-row border-b border-line"
                  data-next={isNext ? "true" : undefined}
                >
                  <Link
                    href={`/learn/${courseSlug}/${lesson.slug}`}
                    aria-current={isNext ? "step" : undefined}
                    className="group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-4 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:gap-x-4"
                  >
                    <span className="lesson-row__mark relative text-sm tabular-nums text-faint">
                      {number}
                    </span>
                    <span className="min-w-0">
                      <PendingTitle className="block break-words font-display text-[1.05rem] font-semibold leading-snug text-ink transition-colors group-hover:text-accent sm:text-lg">
                        {lesson.title}
                      </PendingTitle>
                      {lesson.description && (
                        <span className="mt-1 line-clamp-2 block break-words text-sm leading-relaxed text-muted sm:line-clamp-none">
                          {lesson.description}
                        </span>
                      )}
                      {isNext && (
                        <span className="mt-1.5 block text-sm font-medium text-accent">
                          {state.kind === "reading"
                            ? "You were partway through this one"
                            : "Up next for you"}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-sm tabular-nums text-faint">
                      {done && (
                        <>
                          <CheckIcon className="h-3.5 w-3.5 text-accent" />
                          <span className="sr-only">Finished, </span>
                        </>
                      )}
                      {lesson.readingTime} min
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {plannedSections.map((name) => (
        <section key={name} aria-label={`${name}, not written yet`}>
          <h2 className="font-display text-xl font-semibold tracking-tight text-muted">
            {name}
          </h2>
          <p className="mt-3 border-t border-line pt-4 text-sm text-faint">
            Not written yet.
          </p>
        </section>
      ))}
    </div>
  );
}
