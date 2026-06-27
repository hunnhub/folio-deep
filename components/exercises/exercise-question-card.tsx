"use client";

import type {
  ExerciseAnswer,
  ExerciseGlossaryTerm,
  ExerciseQuestion,
} from "@/lib/exercise-types";
import {
  answerIsReady,
  feedbackFor,
  scoreQuestion,
} from "./exercise-utils";
import { TextWithHints } from "./text-with-hints";

export function ExerciseQuestionCard({
  answer,
  current,
  flagged,
  glossary,
  index,
  onAnswerChange,
  onToggleFlag,
  question,
  showFeedback,
  total,
}: {
  answer: ExerciseAnswer | undefined;
  current: boolean;
  flagged: boolean;
  glossary?: ExerciseGlossaryTerm[];
  index: number;
  onAnswerChange: (answer: ExerciseAnswer) => void;
  onToggleFlag: () => void;
  question: ExerciseQuestion;
  showFeedback: boolean;
  total: number;
}) {
  const ready = answerIsReady(question, answer);
  const score = ready ? scoreQuestion(question, answer) : null;

  return (
    <article
      className={`rounded-xl border bg-paper p-5 shadow-[0_18px_45px_rgba(31,30,27,0.05)] sm:p-7 ${
        current ? "border-line-strong" : "border-line"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="label text-[0.62rem]">
            Question {index + 1} of {total}
            {question.skill ? ` · ${question.skill}` : ""}
          </p>
          {question.title && (
            <h2 className="mt-3 font-display text-2xl font-semibold leading-tight">
              {question.title}
            </h2>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleFlag}
          aria-pressed={flagged}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            flagged
              ? "border-accent bg-accent text-paper"
              : "border-line text-muted hover:border-line-strong hover:text-ink"
          }`}
        >
          {flagged ? "Flagged" : "Flag"}
        </button>
      </div>

      {question.context && (
        <p className="mt-5 rounded-lg border border-line bg-surface/55 p-4 text-sm leading-relaxed text-muted">
          <TextWithHints glossary={glossary} text={question.context} />
        </p>
      )}

      <p className="mt-6 text-xl leading-relaxed text-ink">
        <TextWithHints glossary={glossary} text={question.prompt} />
      </p>

      <div className="mt-6">
        {renderQuestionControl(
          question,
          answer,
          onAnswerChange,
          showFeedback,
          glossary
        )}
      </div>

      {showFeedback && ready && score && (
        <div
          className={`mt-6 rounded-lg border p-4 ${
            score.correct
              ? "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]"
              : "border-accent bg-surface text-muted"
          }`}
        >
          <p className="text-sm font-semibold text-ink">
            {score.correct ? "Correct" : "Review this"}
          </p>
          <p className="mt-2 text-sm leading-relaxed">{feedbackFor(question, answer)}</p>
        </div>
      )}
    </article>
  );
}

function renderQuestionControl(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined,
  onAnswerChange: (answer: ExerciseAnswer) => void,
  showFeedback: boolean,
  glossary?: ExerciseGlossaryTerm[]
) {
  if (question.type === "single-choice") {
    const selected =
      answer?.type === "single-choice" ? answer.optionId : undefined;

    return (
      <div className="grid gap-3">
        {question.options.map((option) => {
          const active = selected === option.id;
          const correct = option.id === question.correctOptionId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() =>
                onAnswerChange({ type: "single-choice", optionId: option.id })
              }
              className={optionClassName(active, showFeedback, correct)}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-xs font-semibold">
                {option.id.toUpperCase()}
              </span>
              <TextWithHints
                glossary={glossary}
                interactive={false}
                text={option.text}
              />
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "multi-choice") {
    const selected =
      answer?.type === "multi-choice"
        ? new Set<string>(answer.optionIds)
        : new Set<string>();

    return (
      <div className="grid gap-3">
        {question.options.map((option) => {
          const active = selected.has(option.id);
          const correct = question.correctOptionIds.includes(option.id);
          return (
            <label
              key={option.id}
              className={optionClassName(active, showFeedback, correct)}
            >
              <input
                type="checkbox"
                checked={active}
                onChange={() => {
                  const next = new Set(selected);
                  if (next.has(option.id)) next.delete(option.id);
                  else next.add(option.id);
                  onAnswerChange({
                    type: "multi-choice",
                    optionIds: [...next],
                  });
                }}
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <TextWithHints
                glossary={glossary}
                interactive={false}
                text={option.text}
              />
            </label>
          );
        })}
      </div>
    );
  }

  if (question.type === "fill-blank") {
    const value = answer?.type === "fill-blank" ? answer.value : "";
    return (
      <label className="block">
        <span className="label mb-2 block text-[0.62rem]">Your answer</span>
        <input
          value={value}
          onChange={(event) =>
            onAnswerChange({ type: "fill-blank", value: event.target.value })
          }
          placeholder={question.placeholder ?? "Type the missing article"}
          className="h-12 w-full rounded-lg border border-line bg-paper px-4 text-lg text-ink outline-none transition-colors placeholder:text-faint focus:border-accent"
        />
      </label>
    );
  }

  const selected = answer?.type === "matching" ? answer.pairs : {};
  return (
    <div className="grid gap-3">
      {question.pairs.map((pair) => (
        <label
          key={pair.id}
          className="grid gap-2 rounded-lg border border-line bg-surface/45 p-3 sm:grid-cols-[1fr_13rem] sm:items-center"
        >
          <TextWithHints
            className="font-medium text-ink"
            glossary={glossary}
            interactive={false}
            text={pair.left}
          />
          <select
            value={selected[pair.id] ?? ""}
            onChange={(event) =>
              onAnswerChange({
                type: "matching",
                pairs: { ...selected, [pair.id]: event.target.value },
              })
            }
            className="h-11 cursor-pointer rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors focus:border-accent"
          >
            <option value="">Choose</option>
            {question.pairs.map((option) => (
              <option key={option.id} value={option.id}>
                {option.right}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}

function optionClassName(
  active: boolean,
  showFeedback: boolean,
  correct: boolean
): string {
  if (showFeedback && correct) {
    return "flex w-full cursor-pointer items-start gap-3 rounded-lg border border-[#2f7e63] bg-[#edf7f1] p-4 text-left text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]";
  }

  if (showFeedback && active && !correct) {
    return "flex w-full cursor-pointer items-start gap-3 rounded-lg border border-accent bg-surface p-4 text-left text-muted";
  }

  if (active) {
    return "flex w-full cursor-pointer items-start gap-3 rounded-lg border border-accent bg-surface p-4 text-left text-ink";
  }

  return "flex w-full cursor-pointer items-start gap-3 rounded-lg border border-line bg-paper p-4 text-left text-muted transition-colors hover:border-line-strong hover:text-ink";
}
