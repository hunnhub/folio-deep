import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  exerciseHref,
  getLessonExercise,
} from "@/lib/exercises";
import { guides } from "@/lib/site";
import { ExerciseFocusChrome } from "@/components/exercises/exercise-focus-chrome";
import { ExerciseRunner } from "@/components/exercises/exercise-runner";
import { ExamRoom } from "@/components/exam-room/exam-room";
import "../../../exam-room.css";
import { getAccessibleLessonWithContext } from "@/lib/learn-access";

type Props = { params: Promise<{ course: string; lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course, lesson } = await params;
  const ctx = await getAccessibleLessonWithContext(course, lesson);
  const exercise = getLessonExercise(course, lesson);
  if (!ctx || !exercise) return {};

  return {
    title: `${exercise.title} · Exercise · ${ctx.course.title}`,
    description: exercise.description,
    alternates: { canonical: exerciseHref(course, lesson) },
    openGraph: {
      type: "article",
      siteName: guides.name,
      title: `${exercise.title} · Exercise`,
      description: exercise.description,
      url: exerciseHref(course, lesson),
    },
    ...(ctx.course.status === "private"
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}

export default async function ExercisePage({ params }: Props) {
  const { course, lesson } = await params;
  const ctx = await getAccessibleLessonWithContext(course, lesson);
  const exercise = getLessonExercise(course, lesson);
  if (!ctx || !exercise) notFound();

  const backHref = `/learn/${course}/${lesson}`;

  return (
    <div className="exercise-focus-root min-h-dvh bg-paper">
      <ExerciseFocusChrome />
      <noscript>
        <div className="mx-auto max-w-xl px-5 py-10">
          <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">
            This exercise needs JavaScript so it can check answers and show
            explanations.
          </p>
          <Link href={backHref} className="link mt-4 inline-block">
            Back to lesson
          </Link>
        </div>
      </noscript>
      {exercise.examRoom ? (
        <ExamRoom
          backHref={backHref}
          courseTitle={ctx.course.title}
          exercise={exercise}
          room={exercise.examRoom}
        />
      ) : (
        <ExerciseRunner
          backHref={backHref}
          courseTitle={ctx.course.title}
          exercise={exercise}
          lessonTitle={ctx.lesson.title}
        />
      )}
    </div>
  );
}
