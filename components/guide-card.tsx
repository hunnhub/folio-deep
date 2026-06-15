import Link from "next/link";
import type { Course } from "@/lib/courses";

/**
 * A single guide, shown as a card with its cover plate on top. Used on the
 * Learn index and the home page. The cover is an SVG in `public/`, so a plain
 * <img> is the right tool: next/image blocks SVG by default and adds nothing
 * for vector art. When a guide has no cover, a quiet placeholder stands in.
 */
export function GuideCard({
  course,
  headingLevel = "h2",
  compact = false,
}: {
  course: Course;
  headingLevel?: "h2" | "h3";
  compact?: boolean;
}) {
  const Heading = headingLevel;

  return (
    <Link
      href={`/learn/${course.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line transition-colors hover:border-line-strong"
    >
      <div className="aspect-[16/9] w-full overflow-hidden border-b border-line bg-surface">
        {course.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- static SVG plate; next/image blocks SVG and offers no benefit here
          <img
            src={course.cover}
            alt=""
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl text-faint">
            ✳
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <Heading
          className={`font-display font-medium leading-snug text-ink transition-colors group-hover:text-accent ${
            compact ? "text-xl" : "text-2xl"
          }`}
        >
          {course.title}
        </Heading>
        <p
          className={`mt-2 flex-1 leading-relaxed text-muted ${
            compact ? "text-sm" : ""
          }`}
        >
          {course.description}
        </p>
        <p className="label mt-6 text-faint">
          {course.lessonCount} lessons
          {!compact && ` · ${course.sections.length} sections`} ·{" "}
          {course.totalReadingTime} min
        </p>
      </div>
    </Link>
  );
}
