import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllCourseLessonParams,
  getLessonWithContext,
} from "@/lib/courses";
import { renderMarkdown, collectHeadings } from "@/lib/markdown";
import { exerciseHref, getLessonExerciseSummary } from "@/lib/exercises";
import { isLearnOff } from "@/lib/learn-visibility";
import { CourseSidebar } from "@/components/course-sidebar";
import { CourseNavDrawer } from "@/components/course-nav-drawer";
import { LessonComplete } from "@/components/lesson-complete";
import { ExerciseLaunchCard } from "@/components/exercises/exercise-launch-card";
import { CodeCopyEnhancer } from "@/components/code-copy";
import { MermaidDiagrams } from "@/components/mermaid-diagrams";
import { ReadingProgress } from "@/components/reading-progress";
import { ArticleHighlighter } from "@/components/article-highlighter";
import { RecallRevealEnhancer } from "@/components/recall-reveal";
import { LessonCheckEnhancer } from "@/components/lesson-check";

export const dynamicParams = false;

type Props = { params: Promise<{ course: string; lesson: string }> };

export function generateStaticParams() {
  return getAllCourseLessonParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course, lesson } = await params;
  const ctx = getLessonWithContext(course, lesson);
  if (!ctx) return {};
  const url = `/learn/${course}/${lesson}`;
  const description =
    ctx.lesson.description ??
    `${ctx.lesson.title}, part of the ${ctx.course.title} guide.`;
  return {
    title: `${ctx.lesson.title} · ${ctx.course.title}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: `${ctx.lesson.title} · ${ctx.course.title}`,
      description,
      url,
    },
  };
}

export default async function LessonPage({ params }: Props) {
  if (isLearnOff()) notFound();

  const { course, lesson } = await params;
  const ctx = getLessonWithContext(course, lesson);
  if (!ctx) notFound();

  const { course: data, lesson: current, prev, next, index, total } = ctx;
  const exercise = getLessonExerciseSummary(course, lesson);
  const headings = collectHeadings(current.content);
  const sidebarExercise = exercise
    ? {
        href: exerciseHref(course, lesson),
        questionCount: exercise.questionCount,
        estimatedMinutes: exercise.estimatedMinutes,
      }
    : null;
  const html = await renderMarkdown(current.content);

  const lessonMeta = {
    index,
    total,
    readingTime: current.readingTime,
  };

  const sidebar = (
    <CourseSidebar
      courseSlug={data.slug}
      courseTitle={data.title}
      sections={data.sections}
      lessonCount={data.lessonCount}
      headings={headings}
      exercise={sidebarExercise}
      current={lessonMeta}
    />
  );

  return (
    <>
      <ReadingProgress />

      <CourseNavDrawer position={{ index, total }}>
        <CourseSidebar
          courseSlug={data.slug}
          courseTitle={data.title}
          sections={data.sections}
          lessonCount={data.lessonCount}
          exercise={sidebarExercise}
          current={lessonMeta}
          variant="drawer"
        />
      </CourseNavDrawer>

      <div className="mx-auto flex max-w-[105rem] flex-col lg:flex-row">
        <aside className="hidden shrink-0 lg:block lg:w-60 lg:border-r lg:border-line">
          <div className="scrollbar-slim sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-5 py-8">
            {sidebar}
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-5 sm:px-8 lg:px-12 xl:px-16">
          <article className="mx-auto max-w-3xl py-10 lg:py-16">
            <header>
              <p className="label">
                {current.section} · Lesson {index + 1} of {total}
              </p>
              <h1 className="mt-4 text-balance font-display text-3xl font-semibold leading-tight tracking-tight sm:text-[2.5rem]">
                {current.title}
              </h1>
              {current.description && (
                <p className="mt-4 text-balance font-serif text-lg leading-relaxed text-muted">
                  {current.description}
                </p>
              )}
              <p className="label mt-5 text-faint">
                {current.readingTime} min read
              </p>
            </header>

            <hr className="rule mt-8" />

            <div
              className="prose mt-10"
              dangerouslySetInnerHTML={{ __html: html }}
            />
            <CodeCopyEnhancer />
            <MermaidDiagrams />
            <RecallRevealEnhancer />
            <LessonCheckEnhancer />
            <ArticleHighlighter storageKey={`learn/${course}/${lesson}`} />

            {exercise && <ExerciseLaunchCard exercise={exercise} />}

            <LessonComplete
              courseSlug={data.slug}
              lessonSlug={current.slug}
              nextHref={next ? `/learn/${course}/${next.slug}` : undefined}
              nextTitle={next?.title}
            />

            {prev && (
              <div className="mt-8">
                <Link
                  href={`/learn/${course}/${prev.slug}`}
                  className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
                >
                  <span aria-hidden>←</span> {prev.title}
                </Link>
              </div>
            )}
          </article>
        </div>
      </div>
    </>
  );
}
