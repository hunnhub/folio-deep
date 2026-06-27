"use client";

import type {
  ExerciseAnswers,
  LessonExercise,
} from "@/lib/exercise-types";
import {
  feedbackFor,
  scoreExercise,
  scoreQuestion,
} from "./exercise-utils";

export function ExerciseResults({
  answers,
  exercise,
  flagged,
  onRestart,
  onReviewQuestion,
}: {
  answers: ExerciseAnswers;
  exercise: LessonExercise;
  flagged: Set<string>;
  onRestart: () => void;
  onReviewQuestion: (index: number) => void;
}) {
  const score = scoreExercise(exercise, answers);
  const passed = score.percent >= exercise.passingScorePercent;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-6 lg:py-12">
      <section className="rounded-xl border border-line-strong bg-paper p-6 shadow-[0_18px_45px_rgba(31,30,27,0.06)] sm:p-8">
        <p className="label">Results</p>
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_16rem] lg:items-end">
          <div>
            <h1 className="font-display text-4xl font-semibold leading-tight">
              {passed ? "Ready for the next pass" : "Review, then try again"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
              Score: {score.earned}/{score.possible} points ·{" "}
              {score.correctCount}/{exercise.questions.length} correct ·{" "}
              {score.percent}%
            </p>
          </div>

          <div className="rounded-lg border border-line bg-surface/45 p-4">
            <p className="label text-[0.6rem]">Target</p>
            <p className="mt-2 font-display text-3xl font-semibold">
              {exercise.passingScorePercent}%
            </p>
            <p className="mt-1 text-xs text-muted">
              Goethe A1-style article practice
            </p>
          </div>
        </div>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${score.percent}%` }}
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90"
          >
            Restart
          </button>
        </div>
      </section>

      <section className="mt-8 grid gap-4">
        {exercise.questions.map((question, index) => {
          const answer = answers[question.id];
          const itemScore = scoreQuestion(question, answer);
          return (
            <article
              key={question.id}
              className="rounded-xl border border-line bg-paper p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="label text-[0.58rem]">
                    Question {index + 1}
                    {flagged.has(question.id) ? " · flagged" : ""}
                  </p>
                  <h2 className="mt-2 font-display text-xl font-semibold leading-tight">
                    {question.title ?? question.prompt}
                  </h2>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    itemScore.correct
                      ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
                      : "border-accent bg-surface text-muted"
                  }`}
                >
                  {itemScore.correct ? "Correct" : "Review"}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-muted">
                {feedbackFor(question, answer)}
              </p>

              <button
                type="button"
                onClick={() => onReviewQuestion(index)}
                className="mt-4 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                Review question
              </button>
            </article>
          );
        })}
      </section>
    </div>
  );
}
