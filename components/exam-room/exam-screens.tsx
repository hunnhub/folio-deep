"use client";

import type { ExamRoomConfig, ExerciseQuestion } from "@/lib/exercise-types";
import { FlagIcon } from "@/components/learn-icons";
import { answerIsReady } from "@/components/exercises/exercise-utils";
import { isComplete } from "./exam-question";
import type { ExamPrefs, ExamSession } from "./exam-store";

/**
 * The exam's other screens, all inside the same bars as the questions: the
 * page before the clock starts, the review screen, the one question between
 * the end of a mock and its report, and the text and colors panel.
 */

/** The first words of a question, enough to recognize it by. */
function excerpt(q: ExerciseQuestion, max = 90): string {
  return q.prompt.length > max ? `${q.prompt.slice(0, max).replace(/\s+\S*$/, "")}…` : q.prompt;
}

/* ── Before the clock starts ────────────────────────────────────────────── */

export function ReadyScreen({
  aids,
  count,
  minutes,
  room,
}: {
  aids: boolean;
  count: number;
  minutes: number;
  room: ExamRoomConfig;
}) {
  return (
    <div className="er-page er-page--text">
      <h1>The clock hasn&apos;t started</h1>
      <p>
        {`You have ${minutes} minutes for ${count} questions once you select Start the clock. `}
        It can&apos;t be paused, and you see no answers before the end. Get your water, silence
        your phone and close the door first.
      </p>
      <p>
        {aids
          ? "Study aids are on: you can cross out options and mark words, and you'll see how your pace compares with the plan."
          : "Study aids are off, so the screen has only what a test center would give you."}
      </p>
      {room.examDay && (
        <>
          <h2>On the real day, this part looks different</h2>
          <ul>
            {room.examDay.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ── The review screen ──────────────────────────────────────────────────── */

export function ReviewScreen({
  answers,
  flagged,
  onOpen,
  questions,
}: {
  answers: ExamSession["answers"];
  flagged: Set<string>;
  onOpen: (index: number) => void;
  questions: ExerciseQuestion[];
}) {
  const incomplete = questions.filter((q) => !isComplete(q, answers[q.id])).length;
  return (
    <div className="er-page">
      <h1>Review screen</h1>
      <p className="er-review__lead">
        {incomplete === 0
          ? "Every question has an answer."
          : `${incomplete} of ${questions.length} questions ${incomplete === 1 ? "is" : "are"} incomplete.`}{" "}
        {flagged.size > 0 && `${flagged.size} flagged for review. `}
        Select a question to open it, or use the buttons below to go through a group.
      </p>
      <ol className="er-items">
        {questions.map((q, i) => {
          const done = isComplete(q, answers[q.id]);
          const started = answerIsReady(q, answers[q.id]);
          const isFlagged = flagged.has(q.id);
          return (
            <li key={q.id}>
              <button
                type="button"
                className="er-item"
                data-open={done ? undefined : ""}
                onClick={() => onOpen(i)}
              >
                <span className="er-item__n">{i + 1}</span>
                <span className="er-item__stem">{excerpt(q)}</span>
                <span className="er-item__flag">
                  {isFlagged && <FlagIcon className="er-icon" aria-label="Flagged" />}
                </span>
                <span className="er-item__state">
                  {done ? "Complete" : started ? "Partly answered" : "Incomplete"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ── Between the end of a mock and its report ───────────────────────────── */

const GUESSES: Array<{ label: string; range: [number, number] }> = [
  { label: "Under 60%", range: [0, 59] },
  { label: "60 to 69%", range: [60, 69] },
  { label: "70 to 79%", range: [70, 79] },
  { label: "80 to 89%", range: [80, 89] },
  { label: "90% or more", range: [90, 100] },
];

export function GuessScreen({
  onGuess,
  timedOut,
}: {
  onGuess: (range?: [number, number]) => void;
  timedOut: boolean;
}) {
  return (
    <div className="er-page er-page--text">
      <h1>{timedOut ? "Time is up. The exam has ended" : "The exam has ended"}</h1>
      <p>
        Your answers are saved. Before you see the result: how many questions do you think you got
        right? The report compares your guess with the score, which tells you how far you can trust
        your feeling on exam day.
      </p>
      <div className="er-guess">
        {GUESSES.map(({ label, range }) => (
          <button key={label} type="button" className="er-btn" onClick={() => onGuess(range)}>
            {label}
          </button>
        ))}
      </div>
      <button type="button" className="er-link" onClick={() => onGuess()}>
        Skip this and open the report
      </button>
    </div>
  );
}

/* ── Text and colors ────────────────────────────────────────────────────── */

const SIZES: Array<[ExamPrefs["size"], string]> = [
  [0, "Normal"],
  [1, "Large"],
  [2, "Largest"],
];
const SCHEMES: Array<[ExamPrefs["scheme"], string]> = [
  [undefined, "Same as the site"],
  ["light", "Black on white"],
  ["cream", "Black on cream"],
  ["dark", "White on black"],
];

export function DisplayPanel({
  onChange,
  prefs,
}: {
  onChange: (prefs: ExamPrefs) => void;
  prefs: ExamPrefs;
}) {
  return (
    <div className="er-display" role="dialog" aria-label="Text and colors">
      <fieldset>
        <legend>Text size</legend>
        {SIZES.map(([size, label]) => (
          <label key={label}>
            <input
              type="radio"
              name="er-size"
              checked={prefs.size === size}
              onChange={() => onChange({ ...prefs, size })}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Colors</legend>
        {SCHEMES.map(([scheme, label]) => (
          <label key={label}>
            <input
              type="radio"
              name="er-scheme"
              checked={prefs.scheme === scheme}
              onChange={() => onChange({ ...prefs, scheme })}
            />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
