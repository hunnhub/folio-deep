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
import { GuideCover } from "@/components/shelf/guide-cover";
import { CourseLessonList } from "@/components/shelf/course-lesson-list";
import {
  toShelfGuide,
  writtenSentence,
  type PlannedLesson,
} from "@/lib/guide-shelf";
import { readingTimePhrase } from "@/lib/guide-progress";
import { formatLessonNumber } from "@/lib/lesson-number";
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
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LockIcon,
} from "@/components/learn-icons";
import { getAccessibleCourse } from "@/lib/learn-access";
import { PlayGameCard } from "@/components/oop-game/play-game-card";
import "../guides-shelf.css";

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
  const guide = toShelfGuide(data);
  const hasReview = Boolean(examRoom) || reviewDeck.length > 0;
  const reading = readingTimePhrase(data.totalReadingTime);
  // With a curriculum doc the planned lessons are listed one by one at the
  // end, so the empty parts of meta.json would only repeat them.
  const plannedSections = guide.planned === null ? guide.plannedSections : [];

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

      <header className="max-w-4xl pb-10 pt-8 sm:pb-12 sm:pt-12">
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" /> All guides
        </Link>

        <div className="mt-8 grid gap-8 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
          <GuideCover
            src={data.cover}
            eager
            className="hidden sm:block"
          />
          <div className="min-w-0">
            <h1 className="break-words text-balance font-display text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-[2.6rem]">
              {data.title}
            </h1>
            <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted sm:text-lg">
              {data.description}
            </p>
            <p className="mt-4 max-w-2xl text-pretty text-[0.95rem] leading-relaxed text-muted">
              {writtenSentence(guide)}.{" "}
              {reading.charAt(0).toUpperCase() + reading.slice(1)} of reading.
            </p>
            {data.status === "private" && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-faint">
                <LockIcon className="h-3.5 w-3.5" />
                Private, not released yet
              </p>
            )}
          </div>
        </div>
      </header>

      <div
        className={`grid max-w-4xl gap-x-10 gap-y-8 ${
          hasReview ? "lg:grid-cols-[minmax(0,1fr)_16rem]" : ""
        }`}
      >
        <CourseOverviewProgress
          courseSlug={data.slug}
          lessons={guide.lessons}
          upcoming={guide.upcoming}
          written={guide.written}
        />
        {hasReview && (
          <div className="space-y-8 border-t border-line pt-6 lg:border-t-0 lg:pt-4">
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
        )}
      </div>

      {course === "oop-java" && (
        <div className="max-w-4xl">
          <PlayGameCard />
        </div>
      )}

      {/* Pinned first, above the tracker and every lesson: the syllabus comes
          before the teaching, and it must not move between guides. */}
      {checklist && (
        <section aria-labelledby="guide-topics" className="max-w-4xl pt-14">
          <h2
            id="guide-topics"
            className="font-display text-xl font-semibold tracking-tight"
          >
            Topics
          </h2>
          <ol className="mt-3 border-t border-line">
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

      {tracker && (
        <div className="pt-4">
          <CourseTopicTracker courseSlug={data.slug} tracker={tracker} />
        </div>
      )}

      <div className="max-w-4xl py-14">
        <CourseLessonList
          courseSlug={data.slug}
          lessons={guide.lessons}
          sections={data.sections.map((section) => ({
            name: section.name,
            lessons: section.lessons.map((lesson) => ({
              slug: lesson.slug,
              title: lesson.title,
              number: lesson.number,
              readingTime: lesson.readingTime,
              description: lesson.description,
            })),
          }))}
          plannedSections={plannedSections}
        />

        {guide.upcoming.length > 0 && (
          <section aria-labelledby="still-to-write" className="mt-14">
            <h2
              id="still-to-write"
              className="font-display text-xl font-semibold tracking-tight text-muted"
            >
              Still to be written
            </h2>
            <p className="mt-2 max-w-2xl text-pretty text-[0.95rem] leading-relaxed text-muted">
              {upcomingSentence(guide.upcoming)}
            </p>
            <details className="group mt-4 border-t border-line">
              <summary className="flex cursor-pointer list-none items-center gap-2 py-4 text-sm font-medium text-ink transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
                <ArrowRightIcon
                  aria-hidden
                  className="h-3.5 w-3.5 text-faint transition-transform duration-200 group-open:rotate-90"
                />
                See the planned lessons
              </summary>
              <ol className="border-t border-line">
                {guide.upcoming.map((lesson) => (
                  <li
                    key={lesson.number}
                    className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-line py-3 sm:grid-cols-[2.25rem_minmax(0,1fr)] sm:gap-x-4"
                  >
                    <span className="text-sm tabular-nums text-faint">
                      {formatLessonNumber(lesson.number)}
                    </span>
                    <span className="text-[0.95rem] leading-snug text-muted">
                      {lesson.title}
                    </span>
                  </li>
                ))}
              </ol>
            </details>
          </section>
        )}
      </div>
    </div>
  );
}

/** "26 more lessons are planned, lessons 17 to 42." */
function upcomingSentence(upcoming: PlannedLesson[]): string {
  const count = upcoming.length;
  const first = formatLessonNumber(upcoming[0].number);
  const last = formatLessonNumber(upcoming[count - 1].number);
  if (count === 1) return `One more lesson is planned: lesson ${first}.`;
  return `${count} more lessons are planned, lessons ${first} to ${last} in the guide's curriculum.`;
}
