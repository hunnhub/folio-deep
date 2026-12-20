"use client";

import { useRef, useState } from "react";
import type {
  ExerciseAnswer,
  ExerciseGlossaryTerm,
  ExerciseQuestion,
  FillBlankQuestion,
  SortQuestion,
} from "@/lib/exercise-types";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  FlagIcon,
  InfoIcon,
  SpeakerIcon,
  XCircleIcon,
} from "@/components/learn-icons";
import { canUseSpeechSynthesis, speakGermanText } from "@/lib/german-speech";
import type { FeedbackTone, QuestionFeedback } from "./exercise-utils";
import { distinctAcceptedAnswers, questionFeedback } from "./exercise-utils";
import { GermanCharPad } from "./german-char-pad";
import { TextWithHints } from "./text-with-hints";

const CORRECT_SURFACE =
  "border-[#2f7e63] bg-[#edf7f1] text-[#225d49] dark:bg-[#153127] dark:text-[#9ed7be]";

export function ExerciseQuestionCard({
  answer,
  current,
  flagged,
  german = false,
  glossary,
  index,
  onAnswerChange,
  onRequestCheck,
  onToggleFlag,
  question,
  showFeedback,
  total,
}: {
  answer: ExerciseAnswer | undefined;
  current: boolean;
  flagged: boolean;
  german?: boolean;
  glossary?: ExerciseGlossaryTerm[];
  index: number;
  onAnswerChange: (answer: ExerciseAnswer) => void;
  onRequestCheck?: () => void;
  onToggleFlag: () => void;
  question: ExerciseQuestion;
  showFeedback: boolean;
  total: number;
}) {
  const feedback = showFeedback ? questionFeedback(question, answer) : null;

  return (
    <article
      className={`rounded-xl border bg-paper p-5 shadow-[0_18px_45px_rgba(31,30,27,0.05)] sm:p-7 ${
        current ? "border-line-strong" : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label text-[0.62rem]">
            Question {index + 1} of {total}
          </p>
          {question.skill && (
            <span className="label mt-2 inline-block rounded-full border border-line bg-surface/55 px-2.5 py-1 text-[0.55rem] text-muted">
              {question.skill}
            </span>
          )}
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
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            flagged
              ? "border-accent bg-accent text-paper"
              : "border-line text-muted hover:border-line-strong hover:text-ink"
          }`}
        >
          <FlagIcon className="h-3.5 w-3.5" />
          {flagged ? "Flagged" : "Flag for later"}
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
          german,
          glossary,
          onRequestCheck
        )}
      </div>

      {feedback && <FeedbackPanel feedback={feedback} />}
    </article>
  );
}

function FeedbackPanel({ feedback }: { feedback: QuestionFeedback }) {
  const surface =
    feedback.tone === "correct"
      ? CORRECT_SURFACE
      : feedback.tone === "unanswered"
        ? "border-line-strong bg-surface/55 text-muted"
        : "border-accent bg-surface/55 text-muted";

  return (
    <div
      aria-live="polite"
      className={`exercise-feedback-in mt-6 rounded-xl border p-4 sm:p-5 ${surface}`}
    >
      <div className="flex items-start gap-3">
        {toneIcon(
          feedback.tone,
          `mt-0.5 h-5 w-5 shrink-0 ${
            feedback.tone === "correct" ? "" : "text-accent"
          }`
        )}
        <div className="min-w-0">
          <p
            className={`text-sm font-semibold ${
              feedback.tone === "correct" ? "" : "text-ink"
            }`}
          >
            {feedback.headline}
          </p>
          {feedback.detail && (
            <p className="mt-1.5 text-sm leading-relaxed">{feedback.detail}</p>
          )}
          <p className="mt-2 text-sm leading-relaxed">{feedback.explanation}</p>
        </div>
      </div>
    </div>
  );
}

function toneIcon(tone: FeedbackTone, className: string) {
  if (tone === "correct") return <CheckCircleIcon className={className} />;
  if (tone === "close") return <AlertCircleIcon className={className} />;
  if (tone === "unanswered") return <InfoIcon className={className} />;
  return <XCircleIcon className={className} />;
}

function renderQuestionControl(
  question: ExerciseQuestion,
  answer: ExerciseAnswer | undefined,
  onAnswerChange: (answer: ExerciseAnswer) => void,
  showFeedback: boolean,
  german: boolean,
  glossary?: ExerciseGlossaryTerm[],
  onRequestCheck?: () => void
) {
  if (question.type === "single-choice") {
    const selected =
      answer?.type === "single-choice" ? answer.optionId : undefined;

    return (
      <div className="grid gap-3" role="radiogroup" aria-label="Answer options">
        {question.options.map((option) => {
          const active = selected === option.id;
          const correct = option.id === question.correctOptionId;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() =>
                onAnswerChange({ type: "single-choice", optionId: option.id })
              }
              className={optionClassName(active, showFeedback, correct)}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-xs font-semibold">
                {option.id.toUpperCase()}
              </span>
              <TextWithHints
                className="min-w-0 flex-1"
                glossary={glossary}
                interactive={false}
                text={option.text}
              />
              <OptionStateMark
                active={active}
                correct={correct}
                showFeedback={showFeedback}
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
          const missed = showFeedback && correct && !active;
          return (
            <label
              key={option.id}
              className={`${optionClassName(active, showFeedback, correct)} ${
                missed ? "border-dashed" : ""
              }`}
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
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
                  active
                    ? "border-current bg-current/10"
                    : "border-line-strong bg-paper"
                }`}
              >
                {active && <CheckIcon className="h-4 w-4" />}
              </span>
              <TextWithHints
                className="min-w-0 flex-1"
                glossary={glossary}
                interactive={false}
                text={option.text}
              />
              <OptionStateMark
                active={active}
                correct={correct}
                showFeedback={showFeedback}
              />
            </label>
          );
        })}
        {!showFeedback && question.correctOptionIds.length > 1 && (
          <p className="label text-[0.58rem] text-faint">
            More than one answer is correct here.
          </p>
        )}
      </div>
    );
  }

  if (question.type === "fill-blank") {
    return (
      <FillBlankControl
        answer={answer}
        german={german}
        onAnswerChange={onAnswerChange}
        onRequestCheck={onRequestCheck}
        question={question}
        showFeedback={showFeedback}
      />
    );
  }

  if (question.type === "sort") {
    return (
      <SortControl
        key={question.id}
        answer={answer}
        onAnswerChange={onAnswerChange}
        question={question}
        showFeedback={showFeedback}
      />
    );
  }

  const selected = answer?.type === "matching" ? answer.pairs : {};
  return (
    <div className="grid gap-3">
      {question.pairs.map((pair) => {
        const chosenId = selected[pair.id] ?? "";
        const pairCorrect = chosenId === pair.id;
        const marked = showFeedback && Boolean(chosenId);
        return (
          <div
            key={pair.id}
            className={`rounded-lg border p-3 transition-colors ${
              marked
                ? pairCorrect
                  ? CORRECT_SURFACE
                  : "border-accent bg-surface/45"
                : "border-line bg-surface/45"
            }`}
          >
            <label className="grid gap-2 sm:grid-cols-[1fr_13rem] sm:items-center">
              <span className="flex min-w-0 items-center gap-2">
                {marked &&
                  (pairCorrect ? (
                    <CheckCircleIcon className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircleIcon className="h-4 w-4 shrink-0 text-accent" />
                  ))}
                <TextWithHints
                  className="font-medium text-ink"
                  glossary={glossary}
                  interactive={false}
                  text={pair.left}
                />
              </span>
              <select
                value={chosenId}
                onChange={(event) =>
                  onAnswerChange({
                    type: "matching",
                    pairs: { ...selected, [pair.id]: event.target.value },
                  })
                }
                className="h-11 cursor-pointer rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none transition-colors focus:border-accent"
              >
                <option value="">Choose a match</option>
                {question.pairs.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.right}
                  </option>
                ))}
              </select>
            </label>
            {marked && !pairCorrect && (
              <p className="mt-2 text-xs leading-relaxed">
                The right match is <strong>{pair.right}</strong>.
                {pair.explanation ? ` ${pair.explanation}` : ""}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OptionStateMark({
  active,
  correct,
  showFeedback,
}: {
  active: boolean;
  correct: boolean;
  showFeedback: boolean;
}) {
  if (!showFeedback) return null;

  if (correct) {
    return (
      <span className="ml-auto flex shrink-0 items-center gap-1.5 self-center">
        {!active && (
          <span className="label text-[0.55rem]">
            {`Right answer`}
          </span>
        )}
        <CheckCircleIcon className="h-4.5 w-4.5" />
      </span>
    );
  }

  if (active) {
    return (
      <XCircleIcon className="ml-auto h-4.5 w-4.5 shrink-0 self-center text-accent" />
    );
  }

  return null;
}

function optionClassName(
  active: boolean,
  showFeedback: boolean,
  correct: boolean
): string {
  const base =
    "flex w-full cursor-pointer items-start gap-3 rounded-lg border p-4 text-left transition-colors";

  if (showFeedback && correct) {
    return `${base} ${CORRECT_SURFACE}`;
  }

  if (showFeedback && active && !correct) {
    return `${base} border-accent bg-surface text-ink`;
  }

  if (showFeedback) {
    return `${base} border-line bg-paper text-muted opacity-70`;
  }

  if (active) {
    return `${base} border-accent bg-surface text-ink`;
  }

  return `${base} border-line bg-paper text-muted hover:border-line-strong hover:text-ink`;
}

function FillBlankControl({
  answer,
  german,
  onAnswerChange,
  onRequestCheck,
  question,
  showFeedback,
}: {
  answer: ExerciseAnswer | undefined;
  german: boolean;
  onAnswerChange: (answer: ExerciseAnswer) => void;
  onRequestCheck?: () => void;
  question: FillBlankQuestion;
  showFeedback: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const value = answer?.type === "fill-blank" ? answer.value : "";
  const feedback = showFeedback ? questionFeedback(question, answer) : null;
  const setValue = (next: string) =>
    onAnswerChange({ type: "fill-blank", value: next });
  const isBuilder = Boolean(
    question.builder && question.tokens && question.tokens.length > 0
  );

  return (
    <div>
      {(question.dictation || question.builder) && question.speech && (
        <DictationPlayer text={question.speech} />
      )}

      {isBuilder ? (
        <WordOrderControl
          disabled={showFeedback}
          onChange={setValue}
          tokens={question.tokens ?? []}
          value={value}
        />
      ) : (
        <label className="block">
          <span className="label mb-2 block text-[0.62rem]">Your answer</span>
          <span className="relative block">
            <input
              ref={inputRef}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && onRequestCheck) {
                  event.preventDefault();
                  onRequestCheck();
                }
              }}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={question.placeholder ?? "Type your answer"}
              className={`h-12 w-full rounded-lg border bg-paper px-4 text-lg text-ink outline-none transition-colors placeholder:text-faint focus:border-accent ${
                feedback
                  ? feedback.tone === "correct"
                    ? "border-[#2f7e63] pr-11"
                    : "border-accent pr-11"
                  : "border-line"
              }`}
            />
            {feedback && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {feedback.tone === "correct" ? (
                  <CheckCircleIcon className="h-5 w-5 text-[#2f7e63] dark:text-[#9ed7be]" />
                ) : (
                  <XCircleIcon className="h-5 w-5 text-accent" />
                )}
              </span>
            )}
          </span>
        </label>
      )}

      {german && !isBuilder && !showFeedback && (
        <GermanCharPad inputRef={inputRef} value={value} onChange={setValue} />
      )}

      {!feedback && onRequestCheck && !isBuilder && (
        <p className="label mt-2 text-[0.58rem] text-faint">
          Press Enter to check your answer.
        </p>
      )}

      {feedback && feedback.tone !== "correct" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="label text-[0.58rem] text-faint">Accepted:</span>
          {distinctAcceptedAnswers(question.acceptedAnswers).map((accepted) => (
            <span
              key={accepted}
              className="rounded-full border border-line bg-surface/55 px-2.5 py-1 text-xs font-medium text-ink"
            >
              {accepted}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The stimulus for a dictation blank: a German sentence spoken aloud, at normal
 * or slow speed. The sentence text is never shown here, so the ear does the
 * work; the accepted answer is revealed only after the learner checks.
 */
function DictationPlayer({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);

  if (!canUseSpeechSynthesis()) {
    return (
      <p className="mb-5 rounded-lg border border-line bg-surface/55 p-3 text-sm leading-relaxed text-muted">
        This browser cannot play audio, so there is no sound to type from. You
        can still read the sentence once you check your answer.
      </p>
    );
  }

  const play = (rate: number) => {
    const controller = speakGermanText(text, {
      rate,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (controller) setSpeaking(true);
  };

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => play(0.9)}
          aria-pressed={speaking}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90"
        >
          <SpeakerIcon className="h-4 w-4" />
          {speaking ? "Playing..." : "Play audio"}
        </button>
        <button
          type="button"
          onClick={() => play(0.55)}
          className="cursor-pointer rounded-full border border-line px-3.5 py-2 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          Slower
        </button>
      </div>
      <p className="label mt-2 text-[0.58rem] text-faint">
        Listen, then type what you hear. Umlauts count.
      </p>
    </div>
  );
}

/**
 * A sentence builder: the words arrive as tiles and the learner taps them into
 * order. The arrangement is derived entirely from the assembled string (the
 * fill-blank value), so there is no separate state to fall out of sync when the
 * question changes, and duplicate words are handled by consuming one tile per
 * placed word in the fixed shuffle order.
 */
function WordOrderControl({
  disabled,
  onChange,
  tokens,
  value,
}: {
  disabled: boolean;
  onChange: (next: string) => void;
  tokens: string[];
  value: string;
}) {
  const placed = value.trim().length > 0 ? value.trim().split(/\s+/) : [];

  const remaining = new Map<string, number>();
  for (const word of placed) {
    remaining.set(word, (remaining.get(word) ?? 0) + 1);
  }
  const bank = tokens
    .map((token, index) => ({ token, index }))
    .filter(({ token }) => {
      const count = remaining.get(token) ?? 0;
      if (count > 0) {
        remaining.set(token, count - 1);
        return false;
      }
      return true;
    });

  return (
    <div>
      <span className="label mb-2 block text-[0.62rem]">Your sentence</span>
      <div className="flex min-h-[3.25rem] flex-wrap items-center gap-2 rounded-lg border border-line bg-surface/40 p-3">
        {placed.length === 0 ? (
          <span className="text-sm text-faint">
            Tap the words below to build the sentence.
          </span>
        ) : (
          placed.map((word, position) => (
            <button
              key={`${word}-${position}`}
              type="button"
              disabled={disabled}
              aria-label={`Remove ${word}`}
              onClick={() =>
                onChange(placed.filter((_, index) => index !== position).join(" "))
              }
              className="cursor-pointer rounded-md border border-line-strong bg-paper px-3 py-1.5 text-base text-ink transition-colors enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-default"
            >
              {word}
            </button>
          ))
        )}
      </div>

      {!disabled && (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            {bank.length === 0 ? (
              <span className="text-sm text-faint">
                Every word is placed. Check your answer, or tap a word above to move it.
              </span>
            ) : (
              bank.map(({ token, index }) => (
                <button
                  key={`${token}-${index}`}
                  type="button"
                  aria-label={`Add ${token}`}
                  onClick={() => onChange([...placed, token].join(" "))}
                  className="cursor-pointer rounded-md border border-line bg-paper px-3 py-1.5 text-base text-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  {token}
                </button>
              ))
            )}
          </div>
          {placed.length > 0 && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="label mt-3 cursor-pointer text-[0.58rem] text-faint transition-colors hover:text-ink"
            >
              Clear and start over
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A gender sorter (or any bucket sort): tap a word to pick it up, tap a column
 * to drop it in. Picking up a word already in a column returns it so it can be
 * moved straight to another. Placements live in the answer; only the transient
 * "held" highlight is local, and the control is keyed by question id so it never
 * carries a held word across to another question.
 */
function SortControl({
  answer,
  onAnswerChange,
  question,
  showFeedback,
}: {
  answer: ExerciseAnswer | undefined;
  onAnswerChange: (answer: ExerciseAnswer) => void;
  question: SortQuestion;
  showFeedback: boolean;
}) {
  const [heldId, setHeldId] = useState<string | null>(null);
  const placements = answer?.type === "sort" ? answer.placements : {};

  const setPlacements = (next: Record<string, string>) =>
    onAnswerChange({ type: "sort", placements: next });

  const unplaced = question.items.filter((item) => !placements[item.id]);

  function holdItem(itemId: string) {
    if (showFeedback) return;
    if (placements[itemId]) {
      const next = { ...placements };
      delete next[itemId];
      setPlacements(next);
      setHeldId(itemId);
      return;
    }
    setHeldId((current) => (current === itemId ? null : itemId));
  }

  function dropInBucket(bucketId: string) {
    if (showFeedback || !heldId) return;
    setPlacements({ ...placements, [heldId]: bucketId });
    setHeldId(null);
  }

  return (
    <div>
      <span className="label mb-2 block text-[0.62rem]">Words to sort</span>
      <div className="flex min-h-[3.25rem] flex-wrap items-center gap-2 rounded-lg border border-line bg-surface/40 p-3">
        {unplaced.length === 0 ? (
          <span className="text-sm text-faint">Every word is sorted.</span>
        ) : (
          unplaced.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={showFeedback}
              aria-pressed={heldId === item.id}
              onClick={() => holdItem(item.id)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-base transition-colors disabled:cursor-default ${
                heldId === item.id
                  ? "border-accent bg-surface text-ink ring-2 ring-accent/40"
                  : "border-line-strong bg-paper text-ink hover:border-accent hover:text-accent"
              }`}
            >
              {item.text}
            </button>
          ))
        )}
      </div>

      <div
        className={`mt-3 grid gap-3 ${
          question.buckets.length <= 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
        }`}
      >
        {question.buckets.map((bucket) => {
          const inBucket = question.items.filter(
            (item) => placements[item.id] === bucket.id
          );
          const armed = Boolean(heldId) && !showFeedback;
          return (
            <div
              key={bucket.id}
              className="rounded-xl border border-line bg-surface/45 p-3"
            >
              <button
                type="button"
                disabled={!armed}
                onClick={() => dropInBucket(bucket.id)}
                className={`w-full rounded-lg border px-3 py-2 text-center font-display text-lg font-semibold transition-colors ${
                  armed
                    ? "cursor-pointer border-accent bg-paper text-accent hover:bg-accent hover:text-paper"
                    : "border-line bg-paper/60 text-ink"
                }`}
              >
                {bucket.label}
              </button>

              <div className="mt-2 grid gap-2">
                {inBucket.length === 0 ? (
                  <p className="px-1 py-2 text-center text-xs text-faint">
                    {armed ? "Tap to drop here" : "Empty"}
                  </p>
                ) : (
                  inBucket.map((item) => {
                    const correct = item.bucketId === bucket.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={showFeedback}
                        aria-label={`Move ${item.text}`}
                        onClick={() => holdItem(item.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-base transition-colors disabled:cursor-default ${
                          showFeedback
                            ? correct
                              ? CORRECT_SURFACE
                              : "border-accent bg-surface text-ink"
                            : "cursor-pointer border-line-strong bg-paper text-ink hover:border-accent hover:text-accent"
                        }`}
                      >
                        {showFeedback &&
                          (correct ? (
                            <CheckCircleIcon className="h-4 w-4 shrink-0" />
                          ) : (
                            <XCircleIcon className="h-4 w-4 shrink-0 text-accent" />
                          ))}
                        {item.text}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!showFeedback && (
        <p className="label mt-3 text-[0.58rem] text-faint">
          Tap a word, then tap a column. Tap a sorted word to move it.
        </p>
      )}
    </div>
  );
}
