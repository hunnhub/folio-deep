"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ExerciseAnswer,
  ExerciseQuestion,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
} from "@/lib/exercise-types";
import { answerIsReady } from "@/components/exercises/exercise-utils";
import { StrikeIcon } from "./exam-icons";
import { COUNT_WORDS, LETTERS } from "./exam-store";

/** One question on the exam screen: its text, and its options as plain rows. */

export type ChoiceQuestion = SingleChoiceQuestion | MultiChoiceQuestion;
export type Mark = [number, number];

export const isChoice = (q: ExerciseQuestion): q is ChoiceQuestion =>
  q.type === "single-choice" || q.type === "multi-choice";

export const needed = (q: ChoiceQuestion) =>
  q.type === "multi-choice" ? q.correctOptionIds.length : 1;

export function selectedIds(q: ExerciseQuestion, answer: ExerciseAnswer | undefined): string[] {
  if (q.type === "single-choice") {
    return answer?.type === "single-choice" && answer.optionId ? [answer.optionId] : [];
  }
  return answer?.type === "multi-choice" ? answer.optionIds : [];
}

/**
 * Whether the question needs nothing more. One pick on a "Select TWO"
 * question is an answer, but the review screen still lists it as incomplete.
 */
export function isComplete(q: ExerciseQuestion, answer: ExerciseAnswer | undefined): boolean {
  return q.type === "multi-choice"
    ? selectedIds(q, answer).length === needed(q)
    : answerIsReady(q, answer);
}

export function ChoiceView({
  aids,
  answer,
  limitNote,
  marks,
  onMarks,
  onPick,
  onRuleOut,
  question,
  ruledOut,
}: {
  aids: boolean;
  answer: ExerciseAnswer | undefined;
  /** Counts the tries to select more options than the question allows. */
  limitNote: number;
  marks: Mark[];
  onMarks: (marks: Mark[]) => void;
  onPick: (optionId: string) => void;
  onRuleOut: (optionId: string) => void;
  question: ChoiceQuestion;
  ruledOut: string[];
}) {
  const multi = question.type === "multi-choice";
  const need = needed(question);
  const picked = selectedIds(question, answer);
  const stemId = `er-stem-${question.id}`;

  return (
    <section className="er-q" aria-labelledby={stemId}>
      {question.context && <p className="er-q__context">{question.context}</p>}
      <Stem id={stemId} marks={marks} canMark={aids} onMarks={onMarks} text={question.prompt} />
      <div
        className="er-opts"
        role={multi ? "group" : "radiogroup"}
        aria-labelledby={stemId}
        data-kind={multi ? "multi" : "single"}
      >
        {question.options.map((option, i) => {
          const isPicked = picked.includes(option.id);
          const isRuled = aids && ruledOut.includes(option.id);
          return (
            <div
              key={option.id}
              className="er-opt"
              data-picked={isPicked ? "" : undefined}
              data-ruled={isRuled ? "" : undefined}
            >
              <button
                type="button"
                className="er-opt__pick"
                role={multi ? "checkbox" : "radio"}
                aria-checked={isPicked}
                onClick={() => onPick(option.id)}
              >
                <span className="er-opt__ctl" aria-hidden="true" />
                <span className="er-opt__key">{LETTERS[i]}.</span>
                <span className="er-opt__text">{option.text}</span>
              </button>
              {aids && (
                <button
                  type="button"
                  className="er-opt__rule"
                  aria-pressed={isRuled}
                  aria-label={`${isRuled ? "Bring back" : "Cross out"} option ${LETTERS[i]}`}
                  title={`${isRuled ? "Bring back" : "Cross out"} (Shift + ${LETTERS[i]})`}
                  onClick={() => onRuleOut(option.id)}
                >
                  <StrikeIcon />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {multi && (
        <p className="er-q__need" data-warn={limitNote > 0 ? "" : undefined} role="status">
          {limitNote > 0
            ? `This question takes only ${COUNT_WORDS[need]} answers. Clear one to choose another.`
            : `${picked.length} of ${need} selected`}
        </p>
      )}
    </section>
  );
}

/* ── The question's text, which can be marked like paper ────────────────── */

type Pending = { mark: Mark; x: number; y: number };

function Stem({
  canMark,
  id,
  marks,
  onMarks,
  text,
}: {
  canMark: boolean;
  id: string;
  marks: Mark[];
  onMarks: (marks: Mark[]) => void;
  text: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  /* Offer the Mark button once a selection inside the text has settled. */
  useEffect(() => {
    if (!canMark) return;
    let pressed = false;
    let timer = 0;
    const read = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (ref.current) setPending(readSelection(ref.current));
      }, 120);
    };
    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
      read();
    };
    const onSelection = () => {
      if (window.getSelection()?.isCollapsed) setPending(null);
      else if (!pressed) read();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    document.addEventListener("selectionchange", onSelection);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      document.removeEventListener("selectionchange", onSelection);
    };
  }, [canMark]);

  const shown = canMark ? clean(marks, text.length) : [];
  const parts: Array<{ from: number; to: number; at: number }> = [];
  let cursor = 0;
  shown.forEach(([from, to], at) => {
    if (from > cursor) parts.push({ from: cursor, to: from, at: -1 });
    parts.push({ from, to, at });
    cursor = to;
  });
  if (cursor < text.length) parts.push({ from: cursor, to: text.length, at: -1 });

  return (
    <div className="er-stem">
      <p className="er-q__stem" id={id} ref={ref}>
        {parts.map(({ from, to, at }) =>
          at < 0 ? (
            <span key={from}>{text.slice(from, to)}</span>
          ) : (
            <mark
              key={from}
              title="Click to remove the mark"
              onClick={() => onMarks(shown.filter((_, i) => i !== at))}
            >
              {text.slice(from, to)}
            </mark>
          )
        )}
      </p>
      {canMark && pending && (
        <button
          type="button"
          className="er-stem__mark"
          style={{ left: pending.x, top: pending.y }}
          // Keep the selection until the click has been handled.
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            onMarks(clean([...shown, pending.mark], text.length));
            window.getSelection()?.removeAllRanges();
            setPending(null);
          }}
        >
          Mark
        </button>
      )}
    </div>
  );
}

/** Sorted, inside the text, and with touching or overlapping marks joined. */
function clean(marks: Mark[], length: number): Mark[] {
  const out: Mark[] = [];
  for (const [a, b] of [...marks].sort((x, y) => x[0] - y[0])) {
    const from = Math.max(0, a);
    const to = Math.min(length, b);
    if (to <= from) continue;
    const last = out.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
  }
  return out;
}

function readSelection(el: HTMLElement): Pending | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!range.intersectsNode(el)) return null;
  const text = el.textContent ?? "";
  const offsetOf = (node: Node, offset: number) => {
    const before = document.createRange();
    before.selectNodeContents(el);
    before.setEnd(node, offset);
    return before.toString().length;
  };
  // A triple click ends the selection in the next element, so clamp both ends.
  let from = el.contains(range.startContainer)
    ? offsetOf(range.startContainer, range.startOffset)
    : 0;
  let to = el.contains(range.endContainer)
    ? offsetOf(range.endContainer, range.endOffset)
    : text.length;
  while (from < to && /\s/.test(text[from])) from += 1;
  while (to > from && /\s/.test(text[to - 1])) to -= 1;
  if (to <= from) return null;
  const box = el.getBoundingClientRect();
  const first = range.getClientRects()[0] ?? range.getBoundingClientRect();
  const middle = first.left + first.width / 2 - box.left;
  return {
    mark: [from, to],
    x: Math.max(36, Math.min(middle, box.width - 36)),
    y: Math.max(0, first.top - box.top),
  };
}
