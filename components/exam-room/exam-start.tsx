"use client";

import Link from "next/link";
import { useState } from "react";
import type { ExamRoomConfig, ExamTool, LessonExercise } from "@/lib/exercise-types";
import { ArrowLeftIcon } from "@/components/learn-icons";
import type { useExerciseAttempts } from "@/components/exercises/use-exercise-attempts";
import { isChoice, isComplete } from "./exam-question";
import {
  formatClock,
  formatMinutes,
  formatWhen,
  limitMinutes,
  type ExamPrefs,
  type ExamResult,
  type ExamSession,
  type examVariants,
} from "./exam-store";

/**
 * The page before an exam: what this set is, the start button, your earlier
 * results, and an honest list of which parts of the room the real test has.
 */

const HERE: Array<[ExamTool, string, string]> = [
  ["clock", "Clock", "Top right. Select it to hide the time"],
  ["flag", "Flag for review", "Top right, or press F"],
  ["move", "Previous and Next", "Bottom left, or the arrow keys"],
  ["review", "Review screen", "After the last question, or whenever you want"],
  ["board", "Whiteboard", "Type or draw, or press W"],
  ["display", "Text size and colors", "Three sizes, four color schemes"],
  ["aids", "Crossing out, marking, pace notes", "Only with study aids on"],
];

type Variants = ReturnType<typeof examVariants>;

export function ExamStart({
  attempts,
  backHref,
  chosenVariant,
  courseTitle,
  exercise,
  hydrated,
  onChooseVariant,
  onDiscard,
  onFinishExpired,
  onOpenReport,
  onPrefs,
  onResume,
  onStart,
  prefs,
  room,
  storedResult,
  storedSession,
  variants,
}: {
  attempts: ReturnType<typeof useExerciseAttempts>["attempts"];
  backHref: string;
  chosenVariant: string;
  courseTitle: string;
  exercise: LessonExercise;
  hydrated: boolean;
  onChooseVariant: (id: string) => void;
  onDiscard: () => void;
  onFinishExpired: (saved: ExamSession) => void;
  onOpenReport: (saved: ExamResult) => void;
  onPrefs: (prefs: ExamPrefs) => void;
  onResume: (saved: ExamSession) => void;
  onStart: (variantId: string) => void;
  prefs: ExamPrefs;
  room: ExamRoomConfig;
  storedResult: ExamResult | null;
  storedSession: ExamSession | null;
  variants: Variants;
}) {
  // Read once: the page re-renders when storage changes, not every second.
  const [openedAt] = useState(() => Date.now());
  const variant = variants.find((v) => v.id === chosenVariant) ?? variants[0];
  const count = variant.questions.length;
  const minutes = limitMinutes(exercise, variant, room);
  const toPass = Math.ceil((exercise.passingScorePercent / 100) * count);

  const savedVariant = variants.find((v) => v.id === storedSession?.variantId);
  const saved = hydrated && storedSession && savedVariant ? storedSession : null;
  const savedLeft = saved ? Math.ceil((saved.deadline - openedAt) / 1000) : 0;
  const savedAnswered =
    saved && savedVariant
      ? savedVariant.questions.filter((q) => isComplete(q, saved.answers[q.id])).length
      : 0;

  return (
    <div className="er-doc">
      <nav className="er-doc__nav">
        <Link href={backHref}>
          <ArrowLeftIcon className="er-icon" />
          {courseTitle}
        </Link>
      </nav>

      <main className="er-start">
        <header className="er-start__head">
          <p className="er-start__exam">{room.examName}</p>
          <h1>{exercise.title}</h1>
          <p>{exercise.description}</p>
        </header>

        <section className="er-start__main" aria-label="This exam">
          <dl className="er-list">
            <div>
              <dt>Questions</dt>
              <dd>
                <b>{count}</b>, {formatOf(variant)}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>
                <b>{minutes} minutes</b>, about {Math.round((minutes * 60) / count)} seconds a
                question
              </dd>
            </div>
            <div>
              <dt>To pass</dt>
              <dd>
                <b>{exercise.passingScorePercent}%</b>, that is {toPass} of {count} right
              </dd>
            </div>
            <div>
              <dt>Answers</dt>
              <dd>Explained after you end the exam, not before</dd>
            </div>
          </dl>

          {variants.length > 1 && !saved && (
            <fieldset className="er-sets">
              <legend>Question set</legend>
              {variants.map((v) => (
                <label key={v.id}>
                  <input
                    type="radio"
                    name="er-set"
                    checked={v.id === variant.id}
                    onChange={() => onChooseVariant(v.id)}
                  />
                  {v.title}, {v.questions.length} questions
                </label>
              ))}
            </fieldset>
          )}

          <label className="er-aids">
            <input
              type="checkbox"
              checked={prefs.aids}
              onChange={(event) => onPrefs({ ...prefs, aids: event.target.checked })}
            />
            <span>
              <b>Study aids</b>
              <span>
                Cross out options and mark words in a question
                {minutes >= 60 ? ", and see how your pace compares with the plan" : ""}. Switch
                them off to rehearse with the bare exam screen.
              </span>
            </span>
          </label>

          {saved && savedLeft > 0 ? (
            <div className="er-start__go">
              <p>
                You have an exam open: {formatClock(savedLeft)} left, {savedAnswered} of{" "}
                {savedVariant?.questions.length} answered. Its clock is still running.
              </p>
              <button
                type="button"
                className="er-btn er-btn--primary er-btn--big"
                onClick={() => onResume(saved)}
              >
                Go back in
              </button>
              <button type="button" className="er-link" onClick={onDiscard}>
                Discard it
              </button>
            </div>
          ) : saved ? (
            <div className="er-start__go">
              <p>Time ran out on the exam you left open.</p>
              <button
                type="button"
                className="er-btn er-btn--primary er-btn--big"
                onClick={() => onFinishExpired(saved)}
              >
                See its report
              </button>
              <button type="button" className="er-link" onClick={onDiscard}>
                Discard it
              </button>
            </div>
          ) : (
            <div className="er-start__go">
              <button
                type="button"
                className="er-btn er-btn--primary er-btn--big"
                onClick={() => onStart(variant.id)}
              >
                Start in full screen
              </button>
              <span>Press Esc to leave full screen. The exam stays open.</span>
            </div>
          )}
        </section>

        <section className="er-start__results" aria-labelledby="er-results">
          <h2 id="er-results">Your results</h2>
          {hydrated && attempts.length > 0 ? (
            <table className="er-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Time used</th>
                  <th scope="col">Score</th>
                </tr>
              </thead>
              <tbody>
                {attempts.slice(0, 6).map((attempt) => (
                  <tr key={attempt.id}>
                    <td>{formatWhen(attempt.completedAt)}</td>
                    <td>{formatMinutes(attempt.durationSeconds)}</td>
                    <td>
                      <b>{attempt.scorePercent}%</b> {attempt.passed ? "passed" : "not passed"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>None yet. They are kept in this browser only.</p>
          )}
          {hydrated && storedResult && (
            <button type="button" className="er-link" onClick={() => onOpenReport(storedResult)}>
              Open the last report
            </button>
          )}
        </section>

        <section className="er-start__more" aria-labelledby="er-screen">
          <h2 id="er-screen">What is on the screen</h2>
          <table className="er-table er-table--tools">
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">In this room</th>
                {room.realScreen && <th scope="col">On the real exam screen</th>}
              </tr>
            </thead>
            <tbody>
              {HERE.map(([tool, name, here]) => (
                <tr key={tool}>
                  <th scope="row">{name}</th>
                  <td>{here}</td>
                  {room.realScreen && <td>{room.realScreen[tool]}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Keys: A to E choose an option, the arrow keys move between questions, F flags, and
            Shift with a letter crosses that option out.
          </p>

          {exercise.sourceBasis && exercise.sourceBasis.length > 0 && (
            <details className="er-sources">
              <summary>Sources for these questions</summary>
              <ul>
                {exercise.sourceBasis.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </main>
    </div>
  );
}

function formatOf(variant: Variants[number]): string {
  if (variant.questions.some((q) => !isChoice(q))) return "of several types";
  const multi = variant.questions.filter((q) => q.type === "multi-choice").length;
  if (multi === 0) return "each with one right answer";
  return `${multi} of them with more than one right answer`;
}
