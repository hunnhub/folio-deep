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
}: {
  courseSlug: string;
  courseTitle: string;
  sections: CourseSection[];
  lessonCount: number;
}) {
  const pathname = usePathname();
  const { completed, hydrated, isComplete } = useCourseProgress(courseSlug);

  const slugs = sections.flatMap((s) => s.lessons.map((l) => l.slug));
  const done = completed.filter((s) => slugs.includes(s)).length;
  const pct = lessonCount > 0 ? Math.round((done / lessonCount) * 100) : 0;

  return (
    <div>
      <Link
        href={`/learn/${courseSlug}`}
        className="label inline-flex items-start gap-1.5 text-[0.62rem] leading-relaxed transition-colors hover:text-ink"
      >
        <span aria-hidden className="mt-px">←</span> {courseTitle}
      </Link>

      <div className="mt-5">
        <div className="label flex items-center justify-between text-[0.62rem]">
          <span>Progress</span>
          <span className="text-ink">
            {hydrated ? `${done} / ${lessonCount}` : `${lessonCount} lessons`}
          </span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: hydrated ? `${pct}%` : "0%" }}
          />
        </div>
      </div>

      <nav aria-label="Course contents" className="mt-7 space-y-5">
        {sections.map((section) => (
          <div key={section.name}>
            <p className="label mb-2 text-[0.62rem]">{section.name}</p>
            <ul className="space-y-px">
              {section.lessons.map((lesson) => {
                const href = `/learn/${courseSlug}/${lesson.slug}`;
                const active = pathname === href;
                const finished = isComplete(lesson.slug);
                return (
                  <li key={lesson.slug}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-start gap-2.5 rounded-md px-2.5 py-1.5 text-[0.8rem] leading-snug transition-colors ${
                        active
                          ? "bg-surface font-medium text-ink"
                          : "text-muted hover:bg-surface hover:text-ink"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`mt-px grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border text-[0.55rem] leading-none ${
                          finished
                            ? "border-accent bg-accent text-paper"
                            : active
                              ? "border-line-strong"
                              : "border-line"
                        }`}
                      >
                        {finished ? "✓" : ""}
                      </span>
                      <span>{lesson.title}</span>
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
