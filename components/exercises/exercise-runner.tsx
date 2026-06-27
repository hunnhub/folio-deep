"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import type {
  ExerciseAnswer,
  ExerciseAnswers,
  ExerciseMode,
  LessonExercise,
} from "@/lib/exercise-types";
import { ExerciseQuestionCard } from "./exercise-question-card";
import { ExerciseResults } from "./exercise-results";
import {
  answerIsReady,
  emptyAnswerFor,
  scoreExercise,
} from "./exercise-utils";

type ExerciseStage = "setup" | "active" | "results";

type RunnerSettings = {
  mode: ExerciseMode;
  feedback: "instant" | "after-submit";
  timed: boolean;
};

export function ExerciseRunner({
  backHref,
  courseTitle,
  exercise,
  lessonTitle,
}: {
  backHref: string;
  courseTitle: string;
  exercise: LessonExercise;
  lessonTitle: string;
}) {
  const [stage, setStage] = useState<ExerciseStage>("setup");
  const [settings, setSettings] = useState<RunnerSettings | null>(null);
  const [answers, setAnswers] = useState<ExerciseAnswers>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());
  const [reviewing, setReviewing] = useState(false);

  const currentQuestion = exercise.questions[currentIndex];
  const answeredCount = useMemo(
    () =>
      exercise.questions.filter((question) =>
        answerIsReady(question, answers[question.id])
      ).length,
    [answers, exercise.questions]
  );
  const score = useMemo(() => scoreExercise(exercise, answers), [answers, exercise]);
  const showFeedback =
    reviewing || settings?.feedback === "instant" || stage === "results";

  useEffect(() => {
    if (
      stage !== "active" ||
      reviewing ||
      !settings?.timed ||
      secondsLeft === null
    ) {
      return;
    }

    if (secondsLeft <= 0) return;

    const id = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value === null) return value;
        if (value <= 1) {
          window.clearInterval(id);
          setStage("results");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [reviewing, secondsLeft, settings?.timed, stage]);

  function start(mode: ExerciseMode) {
    const timed = mode === "timed";
    setSettings({
      mode,
      timed,
      feedback: timed ? "after-submit" : "instant",
    });
    setAnswers({});
    setCurrentIndex(0);
    setFlagged(new Set());
    setReviewing(false);
    setSecondsLeft(timed ? (exercise.timeLimitMinutes ?? 10) * 60 : null);
    setStage("active");
  }

  function updateAnswer(questionId: string, answer: ExerciseAnswer) {
    setAnswers((current) => ({ ...current, [questionId]: answer }));
  }

  function toggleFlag(questionId: string) {
    setFlagged((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  function goTo(index: number) {
    setCurrentIndex(Math.max(0, Math.min(index, exercise.questions.length - 1)));
  }

  function submit() {
    setReviewing(false);
    setStage("results");
  }

  function reviewQuestion(index: number) {
    setCurrentIndex(index);
    setReviewing(true);
    setStage("active");
  }

  if (stage === "setup") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6 sm:px-6 lg:py-10">
        <ExerciseTopBar backHref={backHref} courseTitle={courseTitle} />

        <main className="grid flex-1 gap-8 py-10 lg:grid-cols-[1fr_22rem] lg:items-center">
          <section>
            <p className="label">{exercise.level} exercise</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {exercise.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
              {exercise.description}
            </p>
            <p className="label mt-6 text-faint">
              {exercise.questions.length} questions · {exercise.estimatedMinutes} min ·{" "}
              {exercise.passingScorePercent}% target
            </p>

            {exercise.sourceBasis && exercise.sourceBasis.length > 0 && (
              <div className="mt-8 rounded-xl border border-line bg-surface/45 p-5">
                <p className="label text-[0.62rem]">Exam-style boundary</p>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                  {exercise.sourceBasis.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <aside className="grid gap-3">
            <ModeButton
              description="No countdown. Explanations appear as soon as you answer."
              label="Practice"
              meta="Untimed"
              onClick={() => start("practice")}
            />
            <ModeButton
              description="Countdown on. Explanations wait until the results screen."
              label="Timed test"
              meta={`${exercise.timeLimitMinutes ?? 10} min`}
              onClick={() => start("timed")}
            />
          </aside>
        </main>
      </div>
    );
  }

  if (stage === "results") {
    return (
      <ExerciseResults
        answers={answers}
        exercise={exercise}
        flagged={flagged}
        onRestart={() => setStage("setup")}
        onReviewQuestion={reviewQuestion}
      />
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 py-5 sm:px-6 lg:py-8">
      <ExerciseTopBar
        backHref={backHref}
        courseTitle={courseTitle}
        rightSlot={
          <>
            {settings?.timed && secondsLeft !== null && !reviewing && (
              <span className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm font-medium text-ink">
                {formatTime(secondsLeft)}
              </span>
            )}
            {reviewing && (
              <button
                type="button"
                onClick={() => setStage("results")}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                Back to results
              </button>
            )}
          </>
        }
      />

      <main className="mt-8 grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="label text-[0.58rem]">{lessonTitle}</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${Math.round(
                    (answeredCount / exercise.questions.length) * 100
                  )}%`,
                }}
              />
            </div>
            <p className="mt-3 text-xs text-muted">
              {answeredCount}/{exercise.questions.length} answered · {score.percent}%
            </p>

            <div className="mt-5 grid grid-cols-5 gap-2 lg:grid-cols-4">
              {exercise.questions.map((question, index) => {
                const answered = answerIsReady(question, answers[question.id]);
                const active = index === currentIndex;
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Question ${index + 1}`}
                    className={`relative grid h-9 place-items-center rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? "border-accent bg-accent text-paper"
                        : answered
                          ? "border-line-strong bg-surface text-ink"
                          : "border-line text-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {index + 1}
                    {flagged.has(question.id) && (
                      <span
                        aria-hidden
                        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent-strong"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <section>
          <ExerciseQuestionCard
            answer={answers[currentQuestion.id] ?? emptyAnswerFor(currentQuestion)}
            current
            flagged={flagged.has(currentQuestion.id)}
            index={currentIndex}
            onAnswerChange={(answer) => updateAnswer(currentQuestion.id, answer)}
            onToggleFlag={() => toggleFlag(currentQuestion.id)}
            question={currentQuestion}
            showFeedback={showFeedback}
            total={exercise.questions.length}
          />

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors enabled:hover:border-line-strong enabled:hover:text-ink disabled:opacity-40"
            >
              Previous
            </button>

            <div className="flex flex-wrap gap-3 sm:justify-end">
              {currentIndex < exercise.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goTo(currentIndex + 1)}
                  className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Submit
                </button>
              )}
              {currentIndex < exercise.questions.length - 1 && (
                <button
                  type="button"
                  onClick={submit}
                  className="rounded-full border border-line-strong px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  Finish now
                </button>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function ExerciseTopBar({
  backHref,
  courseTitle,
  rightSlot,
}: {
  backHref: string;
  courseTitle: string;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line pb-4">
      <Link
        href={backHref}
        className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
      >
        <span aria-hidden>&lt;-</span> {courseTitle}
      </Link>
      <div className="flex items-center gap-2">{rightSlot}</div>
    </header>
  );
}

function ModeButton({
  description,
  label,
  meta,
  onClick,
}: {
  description: string;
  label: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-xl border border-line bg-paper p-5 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_45px_rgba(31,30,27,0.07)]"
    >
      <span className="label text-[0.58rem] text-faint">{meta}</span>
      <span className="mt-2 block font-display text-2xl font-semibold text-ink">
        {label}
      </span>
      <span className="mt-2 block text-sm leading-relaxed text-muted">
        {description}
      </span>
      <span
        aria-hidden
        className="mt-4 block text-accent transition-transform duration-200 group-hover:translate-x-1"
      >
        -&gt;
      </span>
    </button>
  );
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
