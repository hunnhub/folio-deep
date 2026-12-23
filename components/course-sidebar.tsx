"use client";

import Link from "next/link";
import { PendingDot } from "@/components/link-pending";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { CourseSection } from "@/lib/courses";
import type { Heading } from "@/lib/markdown";
import { useCourseProgress } from "@/lib/use-course-progress";
import {
  ArrowLeftIcon,
  CheckIcon,
  CircleIcon,
  ClipboardCheckIcon,
  ListIcon,
  RotateCcwIcon,
} from "@/components/learn-icons";
import { useDueCount } from "@/components/review/study-store";
import { formatLessonNumber, lessonLabel } from "@/lib/lesson-number";

type SidebarExercise = {
  href: string;
  questionCount: number;
  estimatedMinutes: number;
  /** The course runs practice sets as exam simulations. */
  exam?: boolean;
};

/**
 * Scroll-spy for the "On this page" contents: returns the id of the section the
 * reader is currently in. We walk the headings in document order and keep the
 * last one whose top has passed the offset, so the active item tracks reading.
 */
function useActiveHeading(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join("|");

  useEffect(() => {
    if (ids.length === 0) return;

    let frame = 0;
    const compute = () => {
      frame = 0;
      const offset = 96; // clears the sticky header
      let current: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - offset <= 0) current = id;
      }
      // Above the first heading, light the first item rather than nothing.
      setActive(current ?? ids[0]);
    };

    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(compute);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scroll", onScroll, true);
      if (frame) cancelAnimationFrame(frame);
    };
    // ids is stable per render; key tracks its contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (ids.length === 0) return null;
  return active && ids.includes(active) ? active : ids[0];
}

/** Nearest ancestor that actually scrolls, so we can follow without DOM coupling. */
function getScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const overflowY = getComputedStyle(node).overflowY;
    const scrollable =
      overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
    if (scrollable && node.scrollHeight > node.clientHeight) return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * Keep the active contents link inside its own scroll area without ever moving
 * the page: nudge only the sidebar's scroll container, and only when the active
 * item has drifted out of view (so reading near the top never jolts the rail).
 */
function followActiveLink(link: HTMLElement) {
  const container = getScrollParent(link);
  if (!container) return;
  const margin = 28;
  const cRect = container.getBoundingClientRect();
  const lRect = link.getBoundingClientRect();
  if (lRect.top < cRect.top + margin) {
    container.scrollTop -= cRect.top + margin - lRect.top;
  } else if (lRect.bottom > cRect.bottom - margin) {
    container.scrollTop += lRect.bottom - (cRect.bottom - margin);
  }
}

export function CourseSidebar({
  courseSlug,
  courseTitle,
  sections,
  lessonCount,
  variant = "rail",
  headings = [],
  exercise = null,
  topicsHref = null,
  reviewHref = null,
  current,
}: {
  courseSlug: string;
  courseTitle: string;
  sections: CourseSection[];
  lessonCount: number;
  /** "rail" is the compact desktop sidebar; "drawer" has roomier tap targets. */
  variant?: "rail" | "drawer";
  /** Headings of the current lesson, for the "On this page" contents. */
  headings?: Heading[];
  /** Practice exercise for the current lesson, if one exists. */
  exercise?: SidebarExercise | null;
  /** Checklist page for this guide, pinned above the lessons when it exists. */
  topicsHref?: string | null;
  /** The mistake bank and readiness page of an exam-prep guide. */
  reviewHref?: string | null;
  /** The current lesson's own number and length, for the header meta. */
  current?: { number: number | null; readingTime: number };
}) {
  const pathname = usePathname();
  const { completed, hydrated, isComplete, setComplete } =
    useCourseProgress(courseSlug);
  const drawer = variant === "drawer";

  const slugs = sections.flatMap((s) => s.lessons.map((l) => l.slug));
  const done = completed.filter((s) => slugs.includes(s)).length;
  const pct = lessonCount > 0 ? Math.round((done / lessonCount) * 100) : 0;

  const currentSlug = pathname?.split("/").filter(Boolean).pop() ?? "";
  const lessonDone = isComplete(currentSlug);

  // The on-this-page contents live on the desktop rail only: in-page anchors
  // inside the mobile drawer would leave it open over the content.
  const showToc = !drawer && headings.length > 0;
  const activeId = useActiveHeading(showToc ? headings.map((h) => h.id) : []);
  const tocRef = useRef<HTMLElement>(null);

  // On long lessons the contents list outgrows the rail; keep the active item
  // in view by scrolling the rail's own container, never the page.
  useEffect(() => {
    if (!activeId || !tocRef.current) return;
    const link = tocRef.current.querySelector<HTMLElement>(
      `[data-toc="${activeId}"]`
    );
    if (link) followActiveLink(link);
  }, [activeId]);

  const currentLabel = current ? lessonLabel(current.number) : null;

  return (
    <div>
      <Link
        href={`/learn/${courseSlug}`}
        className="label inline-flex items-center gap-1.5 text-[0.6rem] transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" /> {courseTitle}
      </Link>

      {current && (
        <p className="label mt-3 text-[0.56rem] text-faint">
          {currentLabel ? `${currentLabel} · ` : ""}
          {current.readingTime} min
        </p>
      )}

      {/* Compact progress: a hairline bar with the count tucked beside it. */}
      <div className="mt-3 flex items-center gap-2.5">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: hydrated ? `${pct}%` : "0%" }}
          />
        </div>
        <span className="label shrink-0 text-[0.58rem] text-faint">
          {hydrated ? `${done}/${lessonCount}` : lessonCount}
        </span>
      </div>

      {showToc && (
        <nav ref={tocRef} aria-label="On this page" className="mt-8">
          <p className="label mb-2.5 text-[0.58rem] text-faint">On this page</p>
          <ul>
            {headings.map((heading) => {
              const active = activeId === heading.id;
              return (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    data-toc={heading.id}
                    aria-current={active ? "true" : undefined}
                    className={`block border-l-2 py-1 text-[0.78rem] leading-snug transition-colors ${
                      heading.depth === 3 ? "pl-5" : "pl-3"
                    } ${
                      active
                        ? "border-accent font-medium text-ink"
                        : "border-line text-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {heading.text}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {exercise && (
        <div className="mt-8">
          <p className="label mb-2.5 text-[0.58rem] text-faint">Practice</p>
          <Link
            href={exercise.href}
            className="group block rounded-md border border-line bg-surface/40 p-3 transition-colors hover:border-accent/50 hover:bg-accent/5"
          >
            <span className="flex items-center gap-2 text-[0.82rem] font-medium text-ink transition-colors group-hover:text-accent">
              <ClipboardCheckIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{exercise.exam ? "Exam simulation" : "Attempt exercise"}</span>
              <PendingDot />
            </span>
            <span className="mt-1.5 block font-mono text-[0.58rem] text-faint">
              {exercise.questionCount} questions · {exercise.estimatedMinutes}{" "}
              min{exercise.exam ? " on the clock" : ""}
            </span>
          </Link>
        </div>
      )}

      <nav aria-label="Guide contents" className="mt-8">
        <p className="label mb-3 text-[0.58rem] text-faint">In this guide</p>
        <div className="space-y-5">
          {/* Pinned first: the syllabus outranks any one lesson. */}
          {topicsHref && (
            <ul className="-mx-2">
              <li>
                <Link
                  href={topicsHref}
                  aria-current={pathname === topicsHref ? "page" : undefined}
                  className={`group relative flex items-start gap-2.5 rounded-md leading-snug transition-colors ${
                    drawer
                      ? "px-2.5 py-2.5 text-[0.9rem]"
                      : "px-2 py-1.5 text-[0.8rem]"
                  } ${
                    pathname === topicsHref
                      ? "bg-surface text-ink"
                      : "text-muted hover:bg-surface/60 hover:text-ink"
                  }`}
                >
                  {pathname === topicsHref && (
                    <span
                      aria-hidden
                      className={`absolute left-0 w-0.5 rounded-full bg-accent ${
                        drawer ? "inset-y-2" : "inset-y-1.5"
                      }`}
                    />
                  )}
                  <span
                    aria-hidden
                    className="grid w-5 shrink-0 place-items-center text-faint"
                  >
                    <ListIcon className="h-3.5 w-3.5" />
                  </span>
                  <span
                    className={
                      pathname === topicsHref ? "font-medium" : undefined
                    }
                  >
                    Topics
                  </span>
                </Link>
              </li>
            </ul>
          )}

          {reviewHref && (
            <ReviewLink
              afterTopics={Boolean(topicsHref)}
              courseSlug={courseSlug}
              drawer={drawer}
              href={reviewHref}
            />
          )}

          {sections.map((section) => (
            <div key={section.name}>
              <p className="mb-1.5 px-2 text-[0.62rem] font-medium uppercase tracking-wider text-faint/80">
                {section.name}
              </p>
              <ul className="-mx-2">
                {section.lessons.map((lesson) => {
                  const number = formatLessonNumber(lesson.number);
                  const href = `/learn/${courseSlug}/${lesson.slug}`;
                  const active = pathname === href;
                  const finished = isComplete(lesson.slug);
                  return (
                    <li key={lesson.slug}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex items-start gap-2.5 rounded-md leading-snug transition-colors ${
                          drawer
                            ? "px-2.5 py-2.5 text-[0.9rem]"
                            : "px-2 py-1.5 text-[0.8rem]"
                        } ${
                          active
                            ? "bg-surface text-ink"
                            : "text-muted hover:bg-surface/60 hover:text-ink"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden
                            className={`absolute left-0 w-0.5 rounded-full bg-accent ${
                              drawer ? "inset-y-2" : "inset-y-1.5"
                            }`}
                          />
                        )}
                        <span
                          aria-hidden
                          className={`grid shrink-0 place-items-center tabular-nums ${
                            drawer ? "w-5 text-[0.68rem]" : "w-5 text-[0.62rem]"
                          } ${finished ? "text-accent" : "text-faint"}`}
                        >
                          {finished ? (
                            <CheckIcon className="h-3.5 w-3.5" />
                          ) : (
                            number
                          )}
                        </span>
                        <span className={active ? "font-medium" : undefined}>
                          {lesson.title}
                          <PendingDot />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {current && (
        <button
          type="button"
          onClick={() => setComplete(currentSlug, !lessonDone)}
          aria-pressed={lessonDone}
          className={`mt-8 flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-[0.78rem] font-medium transition-colors ${
            lessonDone
              ? "border-accent bg-accent text-paper"
              : "border-line-strong text-ink hover:border-accent hover:text-accent"
          }`}
        >
          {lessonDone ? (
            <CheckIcon className="h-3.5 w-3.5" />
          ) : (
            <CircleIcon className="h-3.5 w-3.5" />
          )}
          {lessonDone ? "Lesson complete" : "Mark complete"}
        </button>
      )}
    </div>
  );
}

/**
 * The review page, pinned under Topics, with how many saved questions are due
 * now. The count reads the mistake bank in this browser, so it appears after
 * hydration and stays quiet when nothing is due.
 */
function ReviewLink({
  afterTopics,
  courseSlug,
  drawer,
  href,
}: {
  /** Sits right under the Topics link, as one pinned group. */
  afterTopics: boolean;
  courseSlug: string;
  drawer: boolean;
  href: string;
}) {
  const pathname = usePathname();
  const due = useDueCount(courseSlug);
  const active = pathname === href;
  return (
    <ul className={afterTopics ? "-mx-2 -mt-4" : "-mx-2"}>
      <li>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={`group relative flex items-start gap-2.5 rounded-md leading-snug transition-colors ${
            drawer ? "px-2.5 py-2.5 text-[0.9rem]" : "px-2 py-1.5 text-[0.8rem]"
          } ${active ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink"}`}
        >
          <span aria-hidden className="grid w-5 shrink-0 place-items-center text-faint">
            <RotateCcwIcon className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1">Review</span>
          {due !== null && due > 0 && (
            <span className="shrink-0 rounded-full bg-accent px-1.5 py-px font-mono text-[0.62rem] leading-4 text-paper">
              {due}
              <span className="sr-only"> due</span>
            </span>
          )}
        </Link>
      </li>
    </ul>
  );
}
