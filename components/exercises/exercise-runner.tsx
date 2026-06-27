"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useMemo, useState, useEffect } from "react";
import type {
  ExerciseAnswer,
  ExerciseAnswers,
  ExerciseMode,
  ExerciseQuestion,
  ExerciseVariant,
  LessonExercise,
} from "@/lib/exercise-types";
import { ExerciseQuestionCard } from "./exercise-question-card";
import { ExerciseResults } from "./exercise-results";
import {
  answerIsReady,
  answerLabel,
  correctAnswerLabel,
  emptyAnswerFor,
  scoreExercise,
  scoreQuestion,
} from "./exercise-utils";
import { useExerciseAttempts } from "./use-exercise-attempts";

type ExerciseStage = "setup" | "active" | "results";

type RunnerSettings = {
  mode: ExerciseMode;
  feedback: "manual" | "after-submit";
  timed: boolean;
};

type ActiveExercise = LessonExercise & {
  activeVariantId: string;
  activeVariantTitle: string;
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
  const variants = useMemo(() => exerciseVariants(exercise), [exercise]);
  const [stage, setStage] = useState<ExerciseStage>("setup");
  const [settings, setSettings] = useState<RunnerSettings | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0].id);
  const [activeVariantId, setActiveVariantId] = useState(variants[0].id);
  const [answers, setAnswers] = useState<ExerciseAnswers>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set());
  const [checkedQuestions, setCheckedQuestions] = useState<Set<string>>(
    () => new Set()
  );
  const [reviewing, setReviewing] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [attemptSaved, setAttemptSaved] = useState(false);
  const { attempts, hydrated, recordAttempt } = useExerciseAttempts(
    exercise.courseSlug,
    exercise.lessonSlug
  );

  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const activeVariant =
    variants.find((variant) => variant.id === activeVariantId) ?? selectedVariant;
  const activeExercise = useMemo<ActiveExercise>(
    () => ({
      ...exercise,
      questions: activeVariant.questions,
      estimatedMinutes: activeVariant.estimatedMinutes ?? exercise.estimatedMinutes,
      timeLimitMinutes:
        activeVariant.timeLimitMinutes ?? exercise.timeLimitMinutes,
      activeVariantId: activeVariant.id,
      activeVariantTitle: activeVariant.title,
    }),
    [activeVariant, exercise]
  );
  const currentQuestion = activeExercise.questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const answeredCount = useMemo(
    () =>
      activeExercise.questions.filter((question) =>
        answerIsReady(question, answers[question.id])
      ).length,
    [activeExercise.questions, answers]
  );
  const score = useMemo(
    () => scoreExercise(activeExercise, answers),
    [activeExercise, answers]
  );
  const missedIndexes = useMemo(
    () =>
      activeExercise.questions
        .map((question, index) =>
          scoreQuestion(question, answers[question.id]).correct ? -1 : index
        )
        .filter((index) => index >= 0),
    [activeExercise.questions, answers]
  );
  const currentChecked = currentQuestion
    ? checkedQuestions.has(currentQuestion.id)
    : false;
  const showFeedback = reviewing || currentChecked || stage === "results";

  const finish = useCallback(() => {
    if (attemptSaved || !settings) {
      setStage("results");
      return;
    }

    const durationSeconds = startedAt
      ? Math.max(0, Math.round((Date.now() - startedAt) / 1000))
      : 0;

    recordAttempt({
      courseSlug: exercise.courseSlug,
      lessonSlug: exercise.lessonSlug,
      exerciseTitle: exercise.title,
      variantId: activeExercise.activeVariantId,
      variantTitle: activeExercise.activeVariantTitle,
      mode: settings.mode,
      durationSeconds,
      scorePercent: score.percent,
      earned: score.earned,
      possible: score.possible,
      correctCount: score.correctCount,
      questionCount: activeExercise.questions.length,
      passed: score.percent >= exercise.passingScorePercent,
      flaggedCount: flagged.size,
    });

    setAttemptSaved(true);
    setReviewing(false);
    setStage("results");
  }, [
    activeExercise.activeVariantId,
    activeExercise.activeVariantTitle,
    activeExercise.questions.length,
    attemptSaved,
    exercise.courseSlug,
    exercise.lessonSlug,
    exercise.passingScorePercent,
    exercise.title,
    flagged.size,
    recordAttempt,
    score.correctCount,
    score.earned,
    score.percent,
    score.possible,
    settings,
    startedAt,
  ]);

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
          finish();
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [finish, reviewing, secondsLeft, settings?.timed, stage]);

  function start(mode: ExerciseMode) {
    const timed = mode === "timed";
    const variant = selectedVariant;
    setActiveVariantId(variant.id);
    setSettings({
      mode,
      timed,
      feedback: timed ? "after-submit" : "manual",
    });
    setAnswers({});
    setCurrentIndex(0);
    setFlagged(new Set());
    setCheckedQuestions(new Set());
    setReviewing(false);
    setAttemptSaved(false);
    setStartedAt(Date.now());
    setSecondsLeft(timed ? (variant.timeLimitMinutes ?? exercise.timeLimitMinutes ?? 10) * 60 : null);
    setStage("active");
  }

  function updateAnswer(questionId: string, answer: ExerciseAnswer) {
    setAnswers((current) => ({ ...current, [questionId]: answer }));
    if (settings?.feedback === "manual" && !reviewing) {
      setCheckedQuestions((current) => {
        if (!current.has(questionId)) return current;
        const next = new Set(current);
        next.delete(questionId);
        return next;
      });
    }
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
    setCurrentIndex(
      Math.max(0, Math.min(index, activeExercise.questions.length - 1))
    );
  }

  function checkCurrentAnswer() {
    if (!currentQuestion || !answerIsReady(currentQuestion, currentAnswer)) return;
    setCheckedQuestions((current) => new Set(current).add(currentQuestion.id));
  }

  function reviewQuestion(index: number) {
    setCurrentIndex(index);
    setReviewing(true);
    setStage("active");
  }

  function reviewNextMissed() {
    const next =
      missedIndexes.find((index) => index > currentIndex) ?? missedIndexes[0];
    if (typeof next === "number") goTo(next);
  }

  if (stage === "setup") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-6 sm:px-6 lg:py-10">
        <ExerciseTopBar backHref={backHref} courseTitle={courseTitle} />

        <main className="grid flex-1 gap-8 py-10 lg:grid-cols-[1fr_22rem] lg:items-start">
          <section>
            <p className="label">{exercise.level} exercise</p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {exercise.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
              {exercise.description}
            </p>
            <p className="label mt-6 text-faint">
              {variants.length} versions · {exercise.passingScorePercent}% target
            </p>

            <VariantPicker
              selectedVariantId={selectedVariantId}
              variants={variants}
              onSelect={setSelectedVariantId}
            />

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

            <AttemptHistory attempts={attempts} hydrated={hydrated} />
          </section>

          <aside className="grid gap-3 lg:sticky lg:top-8">
            <ModeButton
              description="Answer freely. Use Check answer when you want an explanation."
              label="Practice"
              meta="Untimed"
              onClick={() => start("practice")}
            />
            <ModeButton
              description="Countdown on. Explanations wait until the results screen."
              label="Timed test"
              meta={`${selectedVariant.timeLimitMinutes ?? exercise.timeLimitMinutes ?? 10} min`}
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
        exercise={activeExercise}
        flagged={flagged}
        mode={settings?.mode ?? "practice"}
        onRestart={() => setStage("setup")}
        onReviewQuestion={reviewQuestion}
        onReviewFirstMissed={() =>
          reviewQuestion(missedIndexes[0] ?? 0)
        }
        variantTitle={activeExercise.activeVariantTitle}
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
                className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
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
            <p className="mt-2 text-xs text-muted">
              {activeExercise.activeVariantTitle}
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${Math.round(
                    (answeredCount / activeExercise.questions.length) * 100
                  )}%`,
                }}
              />
            </div>
            <p className="mt-3 text-xs text-muted">
              {answeredCount}/{activeExercise.questions.length} answered ·{" "}
              {score.percent}%
            </p>

            <div className="mt-5 grid grid-cols-5 gap-2 lg:grid-cols-4">
              {activeExercise.questions.map((question, index) => {
                const answered = answerIsReady(question, answers[question.id]);
                const active = index === currentIndex;
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Question ${index + 1}`}
                    className={`relative grid h-9 cursor-pointer place-items-center rounded-md border text-xs font-medium transition-colors ${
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
          {reviewing && currentQuestion && (
            <ReviewBanner
              answer={currentAnswer}
              missedCount={missedIndexes.length}
              onBack={() => setStage("results")}
              onNextMissed={reviewNextMissed}
              question={currentQuestion}
            />
          )}

          {currentQuestion && (
            <ExerciseQuestionCard
              answer={currentAnswer ?? emptyAnswerFor(currentQuestion)}
              current
              flagged={flagged.has(currentQuestion.id)}
              glossary={exercise.glossary}
              index={currentIndex}
              onAnswerChange={(answer) =>
                updateAnswer(currentQuestion.id, answer)
              }
              onToggleFlag={() => toggleFlag(currentQuestion.id)}
              question={currentQuestion}
              showFeedback={showFeedback}
              total={activeExercise.questions.length}
            />
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors enabled:cursor-pointer enabled:hover:border-line-strong enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <div className="flex flex-wrap gap-3 sm:justify-end">
              {settings?.feedback === "manual" && !reviewing && currentQuestion && (
                <button
                  type="button"
                  onClick={checkCurrentAnswer}
                  disabled={!answerIsReady(currentQuestion, currentAnswer)}
                  className="rounded-full border border-line-strong px-5 py-2 text-sm font-medium text-ink transition-colors enabled:cursor-pointer enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {currentChecked ? "Checked" : "Check answer"}
                </button>
              )}

              {currentIndex < activeExercise.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goTo(currentIndex + 1)}
                  className="cursor-pointer rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  className="cursor-pointer rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Submit
                </button>
              )}
              {currentIndex < activeExercise.questions.length - 1 && !reviewing && (
                <button
                  type="button"
                  onClick={finish}
                  className="cursor-pointer rounded-full border border-line-strong px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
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

function exerciseVariants(
  exercise: LessonExercise
): [ExerciseVariant, ...ExerciseVariant[]] {
  return [
    {
      id: "version-1",
      title: "Version 1",
      description: "Original mixed practice from this lesson.",
      estimatedMinutes: exercise.estimatedMinutes,
      timeLimitMinutes: exercise.timeLimitMinutes,
      questions: exercise.questions,
    },
    ...(exercise.variants ?? []),
  ];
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

function VariantPicker({
  onSelect,
  selectedVariantId,
  variants,
}: {
  onSelect: (id: string) => void;
  selectedVariantId: string;
  variants: ExerciseVariant[];
}) {
  return (
    <section className="mt-8">
      <p className="label mb-3 text-[0.62rem]">Choose a version</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {variants.map((variant) => {
          const active = selectedVariantId === variant.id;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelect(variant.id)}
              aria-pressed={active}
              className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                active
                  ? "border-accent bg-surface text-ink"
                  : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              <span className="font-display text-lg font-semibold">
                {variant.title}
              </span>
              <span className="mt-1 block text-xs leading-relaxed">
                {variant.description ?? "A fresh set of article questions."}
              </span>
              <span className="label mt-3 block text-[0.55rem] text-faint">
                {variant.questions.length} questions ·{" "}
                {variant.estimatedMinutes ?? 10} min
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AttemptHistory({
  attempts,
  hydrated,
}: {
  attempts: ReturnType<typeof useExerciseAttempts>["attempts"];
  hydrated: boolean;
}) {
  const recent = attempts.slice(0, 4);

  return (
    <section className="mt-8 rounded-xl border border-line bg-paper p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label text-[0.62rem]">Attempt history</p>
          <p className="mt-1 text-sm text-muted">
            Saved privately in this browser.
          </p>
        </div>
        <span className="label rounded-full border border-line px-2 py-1 text-[0.55rem] text-faint">
          {hydrated ? `${attempts.length} saved` : "Loading"}
        </span>
      </div>

      {hydrated && recent.length > 0 ? (
        <ol className="mt-4 grid gap-3">
          {recent.map((attempt) => (
            <li
              key={attempt.id}
              className="grid gap-2 rounded-lg border border-line bg-surface/45 p-3 sm:grid-cols-[1fr_auto] sm:items-center"
            >
              <div>
                <p className="text-sm font-medium text-ink">
                  {attempt.variantTitle} · {attempt.mode}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {new Date(attempt.completedAt).toLocaleString()} ·{" "}
                  {formatDuration(attempt.durationSeconds)}
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  attempt.passed
                    ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
                    : "border-accent bg-paper text-muted"
                }`}
              >
                {attempt.scorePercent}%
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-lg border border-line bg-surface/45 p-3 text-sm text-muted">
          No attempts yet. Your completed tests will appear here.
        </p>
      )}
    </section>
  );
}

function ReviewBanner({
  answer,
  missedCount,
  onBack,
  onNextMissed,
  question,
}: {
  answer: ExerciseAnswer | undefined;
  missedCount: number;
  onBack: () => void;
  onNextMissed: () => void;
  question: ExerciseQuestion;
}) {
  const score = scoreQuestion(question, answer);

  return (
    <section className="mb-5 rounded-xl border border-line-strong bg-surface/45 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="label text-[0.62rem]">Detailed review</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight">
            {score.correct ? "This answer is correct" : "This answer needs review"}
          </h2>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-paper p-3">
              <p className="label text-[0.55rem] text-faint">Your answer</p>
              <p className="mt-1 text-muted">{answerLabel(question, answer)}</p>
            </div>
            <div className="rounded-lg border border-line bg-paper p-3">
              <p className="label text-[0.55rem] text-faint">Correct answer</p>
              <p className="mt-1 text-ink">{correctAnswerLabel(question)}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {missedCount > 0 && (
            <button
              type="button"
              onClick={onNextMissed}
              className="cursor-pointer rounded-full border border-line-strong px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Next review item
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer rounded-full bg-ink px-3 py-1.5 text-xs text-paper transition-opacity hover:opacity-90"
          >
            Results
          </button>
        </div>
      </div>
    </section>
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
      className="group cursor-pointer rounded-xl border border-line bg-paper p-5 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_45px_rgba(31,30,27,0.07)]"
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

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
}
