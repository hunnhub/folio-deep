"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  ExerciseAnswers,
  ExerciseMode,
  LessonExercise,
} from "@/lib/exercise-types";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  FlagIcon,
  RotateCcwIcon,
  SparklesIcon,
  TargetIcon,
  XCircleIcon,
} from "@/components/learn-icons";
import {
  answerIsReady,
  answerLabel,
  correctAnswerLabel,
  questionFeedback,
  scoreExercise,
  scoreQuestion,
} from "./exercise-utils";

const CONFETTI_COLORS = [
  "#e0875c",
  "#2f7e63",
  "#f2c14e",
  "#6c8ebf",
  "#b85c7a",
];

type BreakdownFilter = "all" | "missed" | "flagged";

export function ExerciseResults({
  answers,
  durationSeconds,
  exercise,
  flagged,
  mode,
  onRestart,
  onRetake,
  onReviewFirstMissed,
  onReviewQuestion,
  variantTitle,
}: {
  answers: ExerciseAnswers;
  durationSeconds?: number;
  exercise: LessonExercise;
  flagged: Set<string>;
  mode: ExerciseMode;
  onRestart: () => void;
  onRetake: () => void;
  onReviewFirstMissed: () => void;
  onReviewQuestion: (index: number) => void;
  variantTitle: string;
}) {
  const [filter, setFilter] = useState<BreakdownFilter>("all");

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const score = scoreExercise(exercise, answers);
  const passed = score.percent >= exercise.passingScorePercent;
  const missed = exercise.questions
    .map((question, index) =>
      scoreQuestion(question, answers[question.id]).correct ? -1 : index
    )
    .filter((index) => index >= 0);
  const flaggedIndexes = exercise.questions
    .map((question, index) => (flagged.has(question.id) ? index : -1))
    .filter((index) => index >= 0);
  const unansweredCount = exercise.questions.filter(
    (question) => !answerIsReady(question, answers[question.id])
  ).length;
  const pointsShort = Math.max(
    0,
    Math.ceil((exercise.passingScorePercent / 100) * score.possible) - score.earned
  );

  const visibleIndexes = useMemo(() => {
    if (filter === "missed") return new Set(missed);
    if (filter === "flagged") return new Set(flaggedIndexes);
    return new Set(exercise.questions.map((_, index) => index));
  }, [exercise.questions, filter, flaggedIndexes, missed]);

  const summary = passed
    ? score.percent === 100
      ? "A perfect run. Every answer was right."
      : `You cleared the ${exercise.passingScorePercent}% pass mark.`
    : `You were ${pointsShort} ${pointsShort === 1 ? "point" : "points"} short of the ${exercise.passingScorePercent}% pass mark.${
        unansweredCount > 0
          ? ` ${unansweredCount} ${unansweredCount === 1 ? "question was" : "questions were"} left unanswered.`
          : ""
      }`;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-6 lg:py-12">
      <section className="relative rounded-xl border border-line-strong bg-paper p-6 shadow-[0_18px_45px_rgba(31,30,27,0.06)] sm:p-8">
        <p className="label">
          Results · {variantTitle} · {mode === "timed" ? "timed test" : "practice"}
        </p>

        <div className="mt-6 grid gap-8 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="relative mx-auto sm:mx-0">
            <ScoreRing
              passed={passed}
              percent={score.percent}
              targetPercent={exercise.passingScorePercent}
            />
            {passed && <ConfettiBurst />}
          </div>

          <div>
            <h1 className="text-balance font-display text-3xl font-semibold leading-tight sm:text-4xl">
              {passed ? "Ready for the next lesson" : "Review, then go again"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              {summary}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile
                icon={<CheckCircleIcon className="h-4 w-4" />}
                label="Correct"
                value={`${score.correctCount} of ${exercise.questions.length}`}
              />
              <StatTile
                icon={<TargetIcon className="h-4 w-4" />}
                label="Points"
                value={`${score.earned} of ${score.possible}`}
              />
              {typeof durationSeconds === "number" && (
                <StatTile
                  icon={<ClockIcon className="h-4 w-4" />}
                  label="Time"
                  value={formatDuration(durationSeconds)}
                />
              )}
              <StatTile
                icon={<FlagIcon className="h-4 w-4" />}
                label="Flagged"
                value={String(flaggedIndexes.length)}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {missed.length > 0 && (
            <button
              type="button"
              onClick={onReviewFirstMissed}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90"
            >
              Review missed answers
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            Retake this set
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            Choose another set
          </button>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold">
            Question by question
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter questions">
            <FilterTab
              active={filter === "all"}
              label={`Everything (${exercise.questions.length})`}
              onClick={() => setFilter("all")}
            />
            <FilterTab
              active={filter === "missed"}
              disabled={missed.length === 0}
              label={`Missed (${missed.length})`}
              onClick={() => setFilter("missed")}
            />
            <FilterTab
              active={filter === "flagged"}
              disabled={flaggedIndexes.length === 0}
              label={`Flagged (${flaggedIndexes.length})`}
              onClick={() => setFilter("flagged")}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4">
          {exercise.questions.map((question, index) => {
            if (!visibleIndexes.has(index)) return null;
            const answer = answers[question.id];
            const itemScore = scoreQuestion(question, answer);
            const feedback = questionFeedback(question, answer);
            const skipped = !answerIsReady(question, answer);
            return (
              <article
                key={question.id}
                className="rounded-xl border border-line bg-paper p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="label flex items-center gap-2 text-[0.58rem]">
                      Question {index + 1}
                      {flagged.has(question.id) && (
                        <span className="inline-flex items-center gap-1 text-faint">
                          <FlagIcon className="h-3 w-3" />
                          flagged
                        </span>
                      )}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-semibold leading-tight">
                      {question.title ?? question.prompt}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      itemScore.correct
                        ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
                        : "border-accent bg-surface text-muted"
                    }`}
                  >
                    {itemScore.correct ? (
                      <CheckCircleIcon className="h-3.5 w-3.5" />
                    ) : (
                      <XCircleIcon className="h-3.5 w-3.5" />
                    )}
                    {itemScore.correct
                      ? "Correct"
                      : skipped
                        ? "Skipped"
                        : "Needs review"}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-lg border border-line bg-surface/45 p-3">
                    <p className="label text-[0.55rem] text-faint">Your answer</p>
                    <p className="mt-1 leading-relaxed text-muted">
                      {answerLabel(question, answer)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-line bg-surface/45 p-3">
                    <p className="label text-[0.55rem] text-faint">
                      Correct answer
                    </p>
                    <p className="mt-1 leading-relaxed text-ink">
                      {correctAnswerLabel(question)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 text-sm leading-relaxed text-muted">
                  <p className="font-medium text-ink">{feedback.headline}</p>
                  {feedback.detail && <p className="mt-1">{feedback.detail}</p>}
                  <p className="mt-1">{feedback.explanation}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onReviewQuestion(index)}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  Reopen this question
                  <ArrowRightIcon className="h-3 w-3" />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ScoreRing({
  passed,
  percent,
  targetPercent,
}: {
  passed: boolean;
  percent: number;
  targetPercent: number;
}) {
  const [drawn, setDrawn] = useState(false);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (drawn ? percent : 0) / 100);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth="9"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none ${
            passed ? "text-[#2f7e63] dark:text-[#9ed7be]" : "text-accent"
          }`}
        />
        {/* The svg is rotated -90deg, so 0% sits at the 3 o'clock point of the viewBox. */}
        <line
          x1="108"
          y1="60"
          x2="116"
          y2="60"
          stroke="var(--faint)"
          strokeWidth="2"
          transform={`rotate(${targetPercent * 3.6} 60 60)`}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className="font-display text-3xl font-semibold leading-none">
            {percent}%
          </p>
          <p className="label mt-1.5 text-[0.55rem] text-faint">
            target {targetPercent}%
          </p>
        </div>
      </div>
      {passed && (
        <SparklesIcon className="absolute -right-1 -top-1 h-5 w-5 text-accent" />
      )}
    </div>
  );
}

function ConfettiBurst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 18 }, (_, index) => {
        const angle = (Math.PI * 2 * index) / 18;
        const distance = 58 + ((index * 37) % 46);
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance - 18,
          rotation: (index * 83) % 260,
          delay: index * 10,
          color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        };
      }),
    []
  );

  return (
    <span aria-hidden className="exercise-confetti">
      {pieces.map((piece, index) => (
        <span
          key={index}
          style={
            {
              "--x": `${piece.x.toFixed(1)}px`,
              "--y": `${piece.y.toFixed(1)}px`,
              "--r": `${piece.rotation}deg`,
              "--delay": `${piece.delay}ms`,
              "--color": piece.color,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface/45 p-3">
      <p className="label flex items-center gap-1.5 text-[0.55rem] text-faint">
        {icon}
        {label}
      </p>
      <p className="mt-1.5 font-display text-lg font-semibold text-ink">
        {value}
      </p>
    </div>
  );
}

function FilterTab({
  active,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "border-accent bg-accent text-paper"
          : "border-line text-muted enabled:cursor-pointer enabled:hover:border-line-strong enabled:hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
}
