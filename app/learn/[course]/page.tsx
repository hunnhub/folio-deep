import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  countChecklistItems,
  countWrittenItems,
  getCourseChecklist,
} from "@/lib/course-checklist";
import { getCourseTracker } from "@/lib/course-tracker";
import { getReviewDeck } from "@/lib/review-deck";
import { CourseOverviewProgress } from "@/components/course-overview-progress";
import { CourseTopicTracker } from "@/components/course-topic-tracker";
import { GuideTopicsRow } from "@/components/guide-topics-row";
import { PendingTitle } from "@/components/link-pending";
import { ReviewEntry } from "@/components/review/review-entry";
import { ExamReviewEntry } from "@/components/review/exam-review-entry";
import { readExamRoom } from "@/lib/exercises";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/lib/site";
import {
  breadcrumbSchema,
  courseSchema,
  graph,
} from "@/lib/structured-data";
import { ArrowLeftIcon } from "@/components/learn-icons";
import { getAccessibleCourse } from "@/lib/learn-access";
import { PlayGameCard } from "@/components/oop-game/play-game-card";

type Props = { params: Promise<{ course: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  if (!data) return {};
  return {
    title: data.title,
    description: data.description,
    alternates: { canonical: `/learn/${course}` },
    openGraph: {
      type: "website",
      siteName: guides.name,
      title: `${data.title} · ${guides.name}`,
      description: data.description,
      url: `/learn/${course}`,
    },
    ...(data.status === "private"
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}

export default async function CoursePage({ params }: Props) {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  if (!data) notFound();
  const checklist = getCourseChecklist(course);
  const tracker = getCourseTracker(course);
  const reviewDeck = getReviewDeck(course, {
    includePrivate: data.status === "private",
  });
  const examRoom = readExamRoom(course);

  let counter = 0;

  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 ${
        tracker ? "max-w-6xl" : "max-w-4xl"
      }`}
    >
      <JsonLd
        data={graph(
          courseSchema(data),
          breadcrumbSchema([
            { name: guides.name, path: guides.path },
            { name: data.title, path: `/learn/${course}` },
          ])
        )}
      />

      <header className="grid gap-8 border-b border-line py-12 sm:py-20 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-12">
        <div className="min-w-0">
          <Link
            href="/learn"
            className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" /> All guides
          </Link>
          <h1 className="mt-6 break-words text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
            {data.title}
          </h1>
          <p className="mt-4 max-w-2xl text-balance font-serif text-base leading-relaxed text-muted sm:text-lg">
            {data.description}
          </p>
          <p className="label mt-6 break-words text-faint">
            {data.lessonCount} lessons · {data.sections.length} sections ·{" "}
            {data.totalReadingTime} min read
          </p>
        </div>

        <div className="space-y-4">
          <CourseOverviewProgress
            courseSlug={data.slug}
            lessons={data.lessons.map((l) => ({ slug: l.slug, title: l.title }))}
          />
          {examRoom && (
            <ExamReviewEntry
              courseSlug={data.slug}
              reviewHref={`/learn/${course}/review`}
              room={examRoom}
            />
          )}
          {reviewDeck.length > 0 && (
            <ReviewEntry
              courseSlug={data.slug}
              deck={reviewDeck}
              reviewHref={`/learn/${course}/review`}
            />
          )}
        </div>
      </header>

      {course === "oop-java" && <PlayGameCard />}

      {/* Pinned first, above the tracker and every lesson: the syllabus comes
          before the teaching, and it must not move between guides. */}
      {checklist && (
        <section aria-labelledby="guide-topics" className="max-w-4xl py-10">
          <h2 id="guide-topics" className="label mb-3">
            Topics
          </h2>
          <ol className="border-t border-line">
            <li className="border-b border-line">
              <GuideTopicsRow
                href={`/learn/${course}/topics`}
                title={checklist.title}
                description={checklist.description}
                storageKey={checklist.storageKey}
                total={countChecklistItems(checklist)}
                writing={countWrittenItems(checklist)}
                itemNoun={checklist.itemNoun}
              />
            </li>
          </ol>
        </section>
      )}

      {tracker && <CourseTopicTracker courseSlug={data.slug} tracker={tracker} />}

      <div className="max-w-4xl space-y-10 py-10 sm:py-12">
        {data.sections.map((section) => (
          <section key={section.name}>
            <h2 className="label mb-3">{section.name}</h2>
            <ol className="border-t border-line">
              {section.lessons.map((lesson) => {
                const number = ++counter;
                return (
                  <li key={lesson.slug} className="border-b border-line">
                    <Link
                      href={`/learn/${course}/${lesson.slug}`}
                      className="group grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:gap-x-4"
                    >
                      <span className="label text-faint sm:w-6">
                        {String(number).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <PendingTitle className="block break-words font-display text-lg leading-snug text-ink transition-colors group-hover:text-accent">
                          {lesson.title}
                        </PendingTitle>
                        {lesson.description && (
                          <span className="mt-1 line-clamp-2 break-words text-sm leading-relaxed text-muted sm:line-clamp-none">
                            {lesson.description}
                          </span>
                        )}
                        <span className="label mt-2 block text-faint sm:hidden">
                          {lesson.readingTime} min
                        </span>
                      </span>
                      <span className="label hidden shrink-0 text-faint sm:block">
                        {lesson.readingTime} min
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
