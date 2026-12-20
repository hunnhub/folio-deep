import Link from "next/link";
import type { Course } from "@/lib/courses";
import { ArrowRightIcon } from "@/components/learn-icons";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

/**
 * A single guide, shown as a card with its cover plate on top. Used on the
 * Learn index and the home page. Course covers can be private data URLs, so a
 * plain <img> is the right tool here. When a guide has no cover, a quiet
 * placeholder stands in.
 *
 * Private courses render in development or for an authorized production
 * request, so the status chip is also a reminder that the guide is unreleased.
 */
function PrivateChip({ label }: { label: string }) {
  return (
    <span className="label absolute left-3 top-3 z-10 rounded-full border border-line-strong bg-paper/90 px-2.5 py-1 text-[0.6rem] text-ink">
      {label}
    </span>
  );
}

export function GuideCard({
  course,
  headingLevel = "h2",
  compact = false,
  locale = "en",
}: {
  course: Course;
  headingLevel?: "h2" | "h3";
  compact?: boolean;
  /** Language of the card's labels; the guide itself is always English. */
  locale?: Locale;
}) {
  const Heading = headingLevel;
  const t = getDictionary(locale).guides;
  const lessons = course.lessonCount === 1 ? t.lesson : t.lessons;
  const contentLang = locale === "en" ? undefined : "en";

  if (compact) {
    return (
      <Link
        href={`/learn/${course.slug}`}
        className="group grid overflow-hidden rounded-xl border border-line bg-paper transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface/20 hover:shadow-[0_14px_34px_rgba(31,30,27,0.07)]"
      >
        <div className="p-3 pb-0">
          <div className="relative aspect-[2.05/1] w-full overflow-hidden rounded-lg border border-line bg-surface">
            {course.status === "private" && <PrivateChip label={t.private} />}
            {course.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- static SVG plate; next/image blocks SVG and offers no benefit here
              <img
                src={course.cover}
                alt=""
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.018]"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xl text-faint">
                *
              </div>
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-col px-5 pb-5 pt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="label text-[0.58rem] text-faint">
              {course.lessonCount} {lessons}
            </span>
            <span className="label rounded-full border border-line bg-surface/45 px-2 py-1 text-[0.56rem] text-faint">
              {course.totalReadingTime} {t.min}
            </span>
          </div>

          <Heading
            lang={contentLang}
            className="font-display text-[1.28rem] font-semibold leading-tight text-ink transition-colors group-hover:text-accent"
          >
            {course.title}
          </Heading>
          <p
            lang={contentLang}
            className="mt-2 overflow-hidden text-sm leading-6 text-muted [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]"
          >
            {course.description}
          </p>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
            <span className="label text-[0.58rem] text-faint">{t.open}</span>
            <ArrowRightIcon
              aria-hidden
              className="h-4 w-4 text-accent transition-transform duration-200 group-hover:translate-x-1"
            />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/learn/${course.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line transition-colors hover:border-line-strong"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-line bg-surface">
        {course.status === "private" && <PrivateChip label={t.private} />}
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
          {course.lessonCount} {lessons}
          {!compact && ` · ${course.sections.length} ${t.sections}`} ·{" "}
          {course.totalReadingTime} {t.min}
        </p>
      </div>
    </Link>
  );
}
