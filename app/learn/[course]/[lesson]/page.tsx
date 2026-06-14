import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllCourseLessonParams,
  getLessonWithContext,
} from "@/lib/courses";
import { renderMarkdown } from "@/lib/markdown";
import { site } from "@/lib/site";
import { CourseSidebar } from "@/components/course-sidebar";
import { LessonComplete } from "@/components/lesson-complete";
import { CodeCopyEnhancer } from "@/components/code-copy";
import { MermaidDiagrams } from "@/components/mermaid-diagrams";
import { ReadingProgress } from "@/components/reading-progress";
import { ArticleHighlighter } from "@/components/article-highlighter";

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
    `${ctx.lesson.title}, part of the ${ctx.course.title} course.`;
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
  const { course, lesson } = await params;
  const ctx = getLessonWithContext(course, lesson);
  if (!ctx) notFound();

  const { course: data, lesson: current, prev, next, index, total } = ctx;
  const html = await renderMarkdown(current.content);

  const sidebar = (
    <CourseSidebar
      courseSlug={data.slug}
      courseTitle={data.title}
      sections={data.sections}
      lessonCount={data.lessonCount}
    />
  );

  return (
    <>
      <ReadingProgress />

      <div className="mx-auto flex max-w-[105rem] flex-col lg:flex-row">
        <aside className="hidden shrink-0 lg:block lg:w-[18rem] lg:border-r lg:border-line">
          <div className="scrollbar-slim sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto px-6 py-10">
            {sidebar}
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-5 sm:px-8 lg:px-12 xl:px-16">
          <article className="mx-auto max-w-3xl py-10 lg:py-16">
            <details className="group mb-8 rounded-xl border border-line lg:hidden">
              <summary className="label flex cursor-pointer items-center justify-between px-4 py-3">
                Course contents
                <span aria-hidden className="transition-transform group-open:rotate-180">
                  ⌄
                </span>
              </summary>
              <div className="border-t border-line p-4">{sidebar}</div>
            </details>

            <header>
              <p className="label">
                {current.section} · Lesson {index + 1} of {total}
              </p>
              <h1 className="mt-4 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-[2.5rem]">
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
            <ArticleHighlighter storageKey={`learn/${course}/${lesson}`} />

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
