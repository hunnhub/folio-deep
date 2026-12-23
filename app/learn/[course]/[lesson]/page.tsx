import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../../ai-engineering-intro-labs.css";
import "../../ai-history-lab.css";
import "../../ai-request-flow.css";
import "../../agent-memory-map.css";
import "../../agent-memory-lab.css";
import "../../token-unit-lab.css";
import "../../tokenizer-anatomy.css";
import "../../bpe-lab.css";
import "../../subword-algorithms.css";
import "../../tokenizer-evaluation.css";
import "../../visual-kit.css";
import "../../cloud-kit.css";
import { renderMarkdown, collectHeadings } from "@/lib/markdown";
import { exerciseHref, getLessonExerciseSummary, readExamRoom } from "@/lib/exercises";
import { guides } from "@/lib/site";
import {
  breadcrumbSchema,
  graph,
  lessonSchema,
} from "@/lib/structured-data";
import { JsonLd } from "@/components/json-ld";
import { getCourseChecklist } from "@/lib/course-checklist";
import { CourseSidebar } from "@/components/course-sidebar";
import { CourseNavDrawer } from "@/components/course-nav-drawer";
import { CourseLessonShell } from "@/components/course-lesson-shell";
import { LessonComplete } from "@/components/lesson-complete";
import { LessonPager } from "@/components/lesson-pager";
import { ExerciseLaunchCard } from "@/components/exercises/exercise-launch-card";
import { CodeCopyEnhancer } from "@/components/code-copy";
import { CodeTabsEnhancer } from "@/components/code-tabs";
import { MermaidDiagrams } from "@/components/mermaid-diagrams";
import { ArticleMediaViewer } from "@/components/article-media-viewer";
import { ReadingProgress } from "@/components/reading-progress";
import { ArticleHighlighter } from "@/components/article-highlighter";
import { RecallRevealEnhancer } from "@/components/recall-reveal";
import { LessonCheckEnhancer } from "@/components/lesson-check";
import { PronunciationPracticeEnhancer } from "@/components/pronunciation-practice";
import { AgentConceptLabEnhancer } from "@/components/agent-concept-lab";
import { AiEngineeringIntroLabsEnhancer } from "@/components/ai-engineering-intro-labs";
import { AiHistoryLabEnhancer } from "@/components/ai-history-lab";
import { AgentMemoryLabEnhancer } from "@/components/agent-memory-lab";
import { TokenUnitLabEnhancer } from "@/components/token-unit-lab";
import { TokenizerAnatomyLabsEnhancer } from "@/components/tokenizer-anatomy-labs";
import { BpeLabsEnhancer } from "@/components/bpe-labs";
import { SubwordAlgorithmLabsEnhancer } from "@/components/subword-algorithm-labs";
import { TokenizerEvaluationLabsEnhancer } from "@/components/tokenizer-evaluation-labs";
import { VisualKitEnhancer } from "@/components/visual-kit";
import { usesVisualKit } from "@/lib/lesson-blocks/visual-kit";
import { CloudKitEnhancer } from "@/components/cloud-kit";
import { usesCloudKit } from "@/lib/lesson-blocks/cloud-kit";
import { getAccessibleLessonWithContext } from "@/lib/learn-access";
import { LessonBookmark } from "@/components/lesson-bookmark";
import { lessonLabel } from "@/lib/lesson-number";

type Props = { params: Promise<{ course: string; lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course, lesson } = await params;
  const ctx = await getAccessibleLessonWithContext(course, lesson);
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
      siteName: guides.name,
      title: `${ctx.lesson.title} · ${ctx.course.title}`,
      description,
      url,
    },
    ...(ctx.course.status === "private"
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}

export default async function LessonPage({ params }: Props) {
  const { course, lesson } = await params;
  const ctx = await getAccessibleLessonWithContext(course, lesson);
  if (!ctx) notFound();

  const { course: data, lesson: current, prev, next, index, total } = ctx;
  const exercise = getLessonExerciseSummary(course, lesson);
  const headings = collectHeadings(current.content);
  const sidebarExercise = exercise
    ? {
        href: exerciseHref(course, lesson),
        questionCount: exercise.questionCount,
        estimatedMinutes:
          exercise.examRoom && exercise.timeLimitMinutes
            ? exercise.timeLimitMinutes
            : exercise.estimatedMinutes,
        exam: Boolean(exercise.examRoom),
      }
    : null;
  const html = await renderMarkdown(current.content);
  const hasAgentConceptLab =
    current.content.includes("```agent-system-map") ||
    current.content.includes("```agent-loop") ||
    current.content.includes("```agent-core-map") ||
    current.content.includes("```agent-model-lab");
  const hasAiEngineeringIntroLab =
    current.content.includes("```ai-system-map") ||
    current.content.includes("```next-token-lab");
  const hasAiHistoryLab = current.content.includes("ai-history-lab");
  const hasAgentMemoryLab = current.content.includes("```agent-memory-lab");
  const hasTokenUnitLab = current.content.includes("```token-unit-lab");
  const hasTokenizerAnatomyLab =
    current.content.includes("```tokenizer-pipeline") ||
    current.content.includes("```normalization-lab") ||
    current.content.includes("```token-boundary-lab");
  const hasBpeLab =
    current.content.includes("```bpe-trainer") ||
    current.content.includes("```bpe-encoder") ||
    current.content.includes("```bpe-bytes");
  const hasSubwordAlgorithmLab =
    current.content.includes("```tokenizer-showdown") ||
    current.content.includes("```merge-scoring") ||
    current.content.includes("```segmentation-search");
  const hasTokenizerEvaluationLab =
    current.content.includes("```tokenizer-bench") ||
    current.content.includes("```vocab-curve") ||
    current.content.includes("```vocab-surgery");

  const hasVisualKit = usesVisualKit(current.content);
  const hasCloudKit = usesCloudKit(current.content);
  // Guides run as exam prep keep a mistake bank and a readiness meter.
  const hasMistakeBank = Boolean(readExamRoom(course));
  const reviewHref = hasMistakeBank ? `/learn/${course}/review` : null;

  const lessonMeta = {
    number: current.number,
    readingTime: current.readingTime,
  };
  const currentLabel = lessonLabel(current.number);

  const topicsHref = getCourseChecklist(course)
    ? `/learn/${course}/topics`
    : null;

  const sidebar = (
    <CourseSidebar
      courseSlug={data.slug}
      courseTitle={data.title}
      sections={data.sections}
      lessonCount={data.lessonCount}
      headings={headings}
      exercise={sidebarExercise}
      topicsHref={topicsHref}
      reviewHref={reviewHref}
      current={lessonMeta}
    />
  );

  return (
    <>
      <JsonLd
        data={graph(
          lessonSchema(data, current, { index, total }),
          breadcrumbSchema([
            { name: guides.name, path: guides.path },
            { name: data.title, path: `/learn/${course}` },
            { name: current.title, path: `/learn/${course}/${lesson}` },
          ])
        )}
      />
      <ReadingProgress />
      <LessonBookmark courseSlug={data.slug} lessonSlug={current.slug} />

      <CourseNavDrawer position={{ number: current.number }}>
        <CourseSidebar
          courseSlug={data.slug}
          courseTitle={data.title}
          sections={data.sections}
          lessonCount={data.lessonCount}
          exercise={sidebarExercise}
          topicsHref={topicsHref}
          reviewHref={reviewHref}
          current={lessonMeta}
          variant="drawer"
        />
      </CourseNavDrawer>

      <CourseLessonShell sidebar={sidebar}>
        <article className="mx-auto max-w-3xl py-10 lg:py-16">
            <header>
              <p className="label">
                {current.section}
                {currentLabel ? ` · ${currentLabel}` : ""}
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
            <CodeTabsEnhancer />
            <MermaidDiagrams />
            <ArticleMediaViewer />
            <RecallRevealEnhancer />
            <LessonCheckEnhancer />
            {hasAiHistoryLab ? <AiHistoryLabEnhancer /> : null}
            {hasAiEngineeringIntroLab ? (
              <AiEngineeringIntroLabsEnhancer />
            ) : null}
            {hasAgentMemoryLab ? <AgentMemoryLabEnhancer /> : null}
            {hasTokenUnitLab ? <TokenUnitLabEnhancer /> : null}
            {hasTokenizerAnatomyLab ? <TokenizerAnatomyLabsEnhancer /> : null}
            {hasBpeLab ? <BpeLabsEnhancer /> : null}
            {hasSubwordAlgorithmLab ? <SubwordAlgorithmLabsEnhancer /> : null}
            {hasTokenizerEvaluationLab ? (
              <TokenizerEvaluationLabsEnhancer />
            ) : null}
            {hasAgentConceptLab ? <AgentConceptLabEnhancer /> : null}
            {hasVisualKit ? <VisualKitEnhancer /> : null}
            {hasCloudKit ? (
              <CloudKitEnhancer
                bank={hasMistakeBank ? { course, lesson: current.slug } : null}
              />
            ) : null}
            <PronunciationPracticeEnhancer glossary={exercise?.glossary ?? []} />
            <ArticleHighlighter storageKey={`learn/${course}/${lesson}`} />

            {exercise && <ExerciseLaunchCard exercise={exercise} />}

            <LessonComplete courseSlug={data.slug} lessonSlug={current.slug} />

            <LessonPager
              courseSlug={data.slug}
              lessonSlug={current.slug}
              prev={
                prev
                  ? { href: `/learn/${course}/${prev.slug}`, title: prev.title }
                  : null
              }
              next={
                next
                  ? { href: `/learn/${course}/${next.slug}`, title: next.title }
                  : null
              }
            />
        </article>
      </CourseLessonShell>
    </>
  );
}
