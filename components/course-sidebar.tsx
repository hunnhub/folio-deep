"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CourseSection } from "@/lib/courses";
import { useCourseProgress } from "@/lib/use-course-progress";

export function CourseSidebar({
  courseSlug,
  courseTitle,
  sections,
  lessonCount,
  variant = "rail",
}: {
  courseSlug: string;
  courseTitle: string;
  sections: CourseSection[];
  lessonCount: number;
  /** "rail" is the compact desktop sidebar; "drawer" has roomier tap targets. */
  variant?: "rail" | "drawer";
}) {
  const pathname = usePathname();
  const { completed, hydrated, isComplete } = useCourseProgress(courseSlug);
  const drawer = variant === "drawer";

  const slugs = sections.flatMap((s) => s.lessons.map((l) => l.slug));
  const done = completed.filter((s) => slugs.includes(s)).length;
  const pct = lessonCount > 0 ? Math.round((done / lessonCount) * 100) : 0;

  let counter = 0;

  return (
    <div>
      <Link
        href={`/learn/${courseSlug}`}
        className="label inline-flex items-center gap-1.5 text-[0.6rem] transition-colors hover:text-ink"
      >
        <span aria-hidden>←</span> {courseTitle}
      </Link>

      {/* Compact progress: a hairline bar with the count tucked beside it. */}
      <div className="mt-4 flex items-center gap-2.5">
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

      <nav aria-label="Guide contents" className="mt-7 space-y-6">
        {sections.map((section) => (
          <div key={section.name}>
            <p className="label mb-1.5 text-[0.58rem] text-faint">
              {section.name}
            </p>
            <ul className="-mx-2">
              {section.lessons.map((lesson) => {
                const number = ++counter;
                const href = `/learn/${courseSlug}/${lesson.slug}`;
                const active = pathname === href;
                const finished = isComplete(lesson.slug);
                return (
                  <li key={lesson.slug}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-baseline gap-2.5 rounded-md leading-snug transition-colors ${
                        drawer ? "px-2.5 py-2.5 text-[0.9rem]" : "px-2 py-1.5 text-[0.8rem]"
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
                        className={`shrink-0 font-mono tabular-nums ${
                          drawer ? "w-5 text-[0.68rem]" : "w-5 text-[0.62rem]"
                        } ${
                          finished ? "text-accent" : "text-faint"
                        }`}
                      >
                        {finished ? "✓" : String(number).padStart(2, "0")}
                      </span>
                      <span className={active ? "font-medium" : undefined}>
                        {lesson.title}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
