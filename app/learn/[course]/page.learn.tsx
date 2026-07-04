import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllCourses, getCourse } from "@/lib/courses";
import { getCourseTracker } from "@/lib/course-tracker";
import { getReviewDeck } from "@/lib/review-deck";
import { CourseOverviewProgress } from "@/components/course-overview-progress";
import { CourseTopicTracker } from "@/components/course-topic-tracker";
import { ReviewEntry } from "@/components/review/review-entry";
import { JsonLd } from "@/components/json-ld";
import { site, absoluteUrl } from "@/lib/site";
import { isLearnOff } from "@/lib/learn-visibility";
import { ArrowLeftIcon } from "@/components/learn-icons";

export const dynamicParams = false;

type Props = { params: Promise<{ course: string }> };

export function generateStaticParams() {
  return getAllCourses().map((course) => ({ course: course.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const data = getCourse(course);
  if (!data) return {};
  return {
    title: data.title,
    description: data.description,
    alternates: { canonical: `/learn/${course}` },
    openGraph: {
      type: "website",
      title: `${data.title} · ${site.name}`,
      description: data.description,
      url: `/learn/${course}`,
    },
  };
}

export default async function CoursePage({ params }: Props) {
  if (isLearnOff()) notFound();

  const { course } = await params;
  const data = getCourse(course);
  if (!data) notFound();
  const tracker = getCourseTracker(course);
  const reviewDeck = getReviewDeck(course);

  let counter = 0;

  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: data.title,
    description: data.description,
    url: absoluteUrl(`/learn/${course}`),
    provider: {
      "@type": "Person",
      name: site.author.name,
      url: site.url,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `PT${data.totalReadingTime}M`,
    },
  };

  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 ${
        tracker ? "max-w-6xl" : "max-w-4xl"
      }`}
    >
      <JsonLd data={courseSchema} />

      <header className="grid gap-8 border-b border-line py-12 sm:py-20 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-12">
        <div className="min-w-0">
          <Link
            href="/learn"
            className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" /> Learn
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
          {reviewDeck.length > 0 && (
            <ReviewEntry
              courseSlug={data.slug}
              deck={reviewDeck}
              reviewHref={`/learn/${course}/review`}
            />
          )}
        </div>
      </header>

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
                      className="group grid gap-2 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4"
                    >
                      <span className="label flex items-center justify-between text-faint sm:block sm:w-6">
                        {String(number).padStart(2, "0")}
                        <span className="sm:hidden">
                          {lesson.readingTime} min
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words font-display text-lg leading-snug text-ink transition-colors group-hover:text-accent">
                          {lesson.title}
                        </span>
                        {lesson.description && (
                          <span className="mt-0.5 block break-words text-sm leading-relaxed text-muted">
                            {lesson.description}
                          </span>
                        )}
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
