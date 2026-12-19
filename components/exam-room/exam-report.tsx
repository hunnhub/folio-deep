"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  ExamRoomConfig,
  ExerciseQuestion,
  LessonExercise,
} from "@/lib/exercise-types";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FlagIcon,
  RotateCcwIcon,
} from "@/components/learn-icons";
import {
  answerIsReady,
  answerLabel,
  correctAnswerLabel,
  scoreExercise,
  scoreQuestion,
} from "@/components/exercises/exercise-utils";
import { LETTERS, domainOf, formatClock, type ExamResult } from "./exam-store";

/**
 * The score report, laid out like the real one: pass or not, the score
 * against the pass mark, then each domain marked "Meets competencies" or
 * "Needs improvement", and finally every question with every option
 * explained.
 */

type Filter = "all" | "wrong" | "flagged" | "blank";

type DomainRow = {
  code: string;
  title: string;
  total: number;
  correct: number;
  tasks: Array<{ task: string; total: number; correct: number }>;
};

export function ExamReport({
  backHref,
  exercise,
  onRetake,
  questions,
  result,
  reviewHref,
  room,
  variantTitle,
}: {
  backHref: string;
  exercise: LessonExercise;
  onRetake: () => void;
  questions: ExerciseQuestion[];
  result: ExamResult;
  /** The guide's review page, where wrong answers wait in the mistake bank. */
  reviewHref?: string;
  room: ExamRoomConfig;
  variantTitle?: string;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const score = scoreExercise({ ...exercise, questions }, result.answers);
  const pass = exercise.passingScorePercent;
  const passed = score.percent >= pass;
  const flagged = useMemo(() => new Set(result.flagged), [result.flagged]);

  const marks = useMemo(
    () =>
      questions.map((q) => ({
        correct: scoreQuestion(q, result.answers[q.id]).correct,
        blank: !answerIsReady(q, result.answers[q.id]),
      })),
    [questions, result.answers]
  );

  const domains = useMemo<DomainRow[]>(() => {
    const rows = new Map<string, DomainRow>();
    const taskRows = new Map<string, Map<string, { total: number; correct: number }>>();
    questions.forEach((q, i) => {
      const { domain, task } = domainOf(q);
      const title =
        room.domains.find((d) => d.code === domain)?.title ?? (domain === "Other" ? "Other" : "");
      const row = rows.get(domain) ?? { code: domain, title, total: 0, correct: 0, tasks: [] };
      row.total += 1;
      if (marks[i].correct) row.correct += 1;
      rows.set(domain, row);
      const tasks = taskRows.get(domain) ?? new Map();
      const t = tasks.get(task) ?? { total: 0, correct: 0 };
      t.total += 1;
      if (marks[i].correct) t.correct += 1;
      tasks.set(task, t);
      taskRows.set(domain, tasks);
    });
    const order = room.domains.map((d) => d.code);
    return [...rows.values()]
      .map((row) => ({
        ...row,
        tasks: [...(taskRows.get(row.code) ?? new Map()).entries()]
          .map(([task, t]) => ({ task, ...t }))
          .sort((a, b) => a.task.localeCompare(b.task, undefined, { numeric: true })),
      }))
      .sort((a, b) => {
        const ia = order.indexOf(a.code);
        const ib = order.indexOf(b.code);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      });
  }, [marks, questions, room.domains]);

  const wrongCount = marks.filter((m) => !m.correct).length;
  const bankedCount = marks.filter((m) => !m.correct && !m.blank).length;
  const blankCount = marks.filter((m) => m.blank).length;
  const finished = new Date(result.finishedAt);

  const tabs: Array<[Filter, string, number]> = [
    ["all", "All", questions.length],
    ["wrong", "Wrong", wrongCount],
    ["flagged", "Flagged", flagged.size],
    ["blank", "Unanswered", blankCount],
  ];

  return (
    <div className="er-report">
      <header className="er-top er-top--report">
        <div className="er-top__id">
          <span className="er-top__exam">{room.examName}</span>
          <span className="er-top__set">
            Score report · {exercise.title}
            {variantTitle ? ` · ${variantTitle}` : ""}
          </span>
        </div>
        <div className="er-top__meta">
          <span className="er-top__date">
            {finished.toLocaleString(undefined, {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </header>

      <main className="er-report__body">
        <section className="er-verdict" data-pass={passed ? "" : undefined}>
          <div className="er-verdict__main">
            <p className="er-eyebrow">Result</p>
            <h1 className="er-verdict__word">{passed ? "Pass" : "Not yet"}</h1>
            <p className="er-verdict__line">
              {score.correctCount} of {questions.length} correct.{" "}
              {passed
                ? score.percent === 100
                  ? "A perfect set."
                  : `You cleared the ${pass}% pass mark.`
                : `The pass mark is ${pass}%, so ${Math.max(
                    1,
                    Math.ceil((pass / 100) * questions.length) - score.correctCount
                  )} more correct would have passed.`}
            </p>
            {result.timedOut && (
              <p className="er-verdict__note">
                Time ran out. Unanswered questions counted as wrong.
              </p>
            )}
          </div>

          <ScoreDial percent={score.percent} pass={pass} passed={passed} />

          <div className="er-scale" style={{ "--score": score.percent, "--pass": pass } as React.CSSProperties}>
            <div className="er-scale__track">
              <span className="er-scale__fill" />
              <span className="er-scale__mark">
                <span>Pass {pass}%</span>
              </span>
            </div>
            <div className="er-scale__ends" aria-hidden="true">
              <span>0</span>
              <span>100</span>
            </div>
          </div>

          <dl className="er-verdict__facts">
            <div>
              <dt>Score</dt>
              <dd>{score.percent}%</dd>
            </div>
            <div>
              <dt>Time used</dt>
              <dd>
                {formatClock(result.usedSeconds)}
                <small> of {formatClock(result.limitSeconds)}</small>
              </dd>
            </div>
            <div>
              <dt>Unanswered</dt>
              <dd>{blankCount}</dd>
            </div>
            <div>
              <dt>Flagged</dt>
              <dd>{flagged.size}</dd>
            </div>
          </dl>
        </section>

        {reviewHref && bankedCount > 0 && (
          <Link href={reviewHref} className="er-banked">
            <RotateCcwIcon className="er-icon" />
            <span>
              <b>
                {bankedCount} wrong {bankedCount === 1 ? "answer is" : "answers are"} now in your
                mistake bank.
              </b>{" "}
              {bankedCount === 1 ? "It comes" : "They come"} back tomorrow morning, and
              this set counts toward your exam readiness.
            </span>
            <ArrowRightIcon className="er-icon er-banked__go" />
          </Link>
        )}

        <section className="er-panel">
          <h2 className="er-panel__title">Performance by {room.sectionLabel.toLowerCase()}</h2>
          <p className="er-panel__lead">
            The real score report marks each {room.sectionLabel.toLowerCase()} the same
            way: you either meet the competencies or need improvement. Here the line is
            the {pass}% pass mark.
          </p>
          <ul className="er-domains">
            {domains.map((row, i) => {
              const percent = Math.round((row.correct / row.total) * 100);
              const ok = percent >= pass;
              return (
                <li key={row.code} className="er-domain" style={{ "--i": i } as React.CSSProperties}>
                  <div className="er-domain__head">
                    <span className="er-domain__name">
                      {/^\d+$/.test(row.code) && (
                        <span className="er-domain__code">
                          {room.sectionLabel} {row.code}
                        </span>
                      )}
                      {row.title || row.code}
                    </span>
                    <span className="er-badge" data-ok={ok ? "" : undefined}>
                      {ok ? "Meets competencies" : "Needs improvement"}
                    </span>
                  </div>
                  <div className="er-domain__bar" style={{ "--p": percent, "--pass": pass } as React.CSSProperties}>
                    <span />
                  </div>
                  <p className="er-domain__meta">
                    <b>
                      {row.correct} of {row.total}
                    </b>{" "}
                    correct
                    {row.tasks.length > 0 &&
                      row.tasks.map((t) => (
                        <span key={t.task} className="er-domain__task">
                          Task {t.task}: {t.correct}/{t.total}
                        </span>
                      ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="er-panel">
          <div className="er-panel__row">
            <h2 className="er-panel__title">Every question, explained</h2>
            <div className="er-filters" role="group" aria-label="Show">
              {tabs.map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  disabled={count === 0 && key !== "all"}
                  onClick={() => setFilter(key)}
                >
                  {label} <span>{count}</span>
                </button>
              ))}
            </div>
          </div>

          <ol className="er-answers">
            {questions.map((q, i) => {
              const mark = marks[i];
              if (filter === "wrong" && mark.correct) return null;
              if (filter === "flagged" && !flagged.has(q.id)) return null;
              if (filter === "blank" && !mark.blank) return null;
              return (
                <li key={q.id}>
                  <AnswerItem
                    answer={result.answers[q.id]}
                    correct={mark.correct}
                    blank={mark.blank}
                    flagged={flagged.has(q.id)}
                    index={i}
                    question={q}
                  />
                </li>
              );
            })}
          </ol>
        </section>

        <div className="er-report__actions">
          <button type="button" className="er-btn er-btn--primary er-btn--big" onClick={onRetake}>
            <RotateCcwIcon className="er-btn__icon" />
            Take it again
          </button>
          <Link href={backHref} className="er-btn er-btn--quiet">
            <ArrowLeftIcon className="er-btn__icon" />
            Back to the lesson
          </Link>
        </div>
      </main>
    </div>
  );
}

function AnswerItem({
  answer,
  blank,
  correct,
  flagged,
  index,
  question,
}: {
  answer: ExamResult["answers"][string] | undefined;
  blank: boolean;
  correct: boolean;
  flagged: boolean;
  index: number;
  question: ExerciseQuestion;
}) {
  const choice = question.type === "single-choice" || question.type === "multi-choice";
  const picked =
    question.type === "single-choice"
      ? answer?.type === "single-choice" && answer.optionId
        ? [answer.optionId]
        : []
      : question.type === "multi-choice" && answer?.type === "multi-choice"
        ? answer.optionIds
        : [];
  const right =
    question.type === "single-choice"
      ? [question.correctOptionId]
      : question.type === "multi-choice"
        ? question.correctOptionIds
        : [];
  const { task } = domainOf(question);

  return (
    <details className="er-ans" data-ok={correct ? "" : undefined} open={!correct}>
      <summary className="er-ans__sum">
        <span className="er-ans__n">{index + 1}</span>
        <span className="er-ans__icon" aria-label={correct ? "Correct" : blank ? "Unanswered" : "Wrong"}>
          {correct ? <CheckIcon className="er-icon" /> : <CrossIcon />}
        </span>
        <span className="er-ans__stem">{question.title ?? question.prompt}</span>
        <span className="er-ans__tags">
          {flagged && <FlagIcon className="er-ans__flag" aria-label="Flagged" />}
          {question.skill && <span className="er-ans__task">Task {task}</span>}
        </span>
      </summary>

      <div className="er-ans__body">
        {question.context && <p className="er-ans__context">{question.context}</p>}
        <p className="er-ans__prompt">{question.prompt}</p>
        {blank && <p className="er-ans__blank">You left this one unanswered.</p>}

        {choice ? (
          <ul className="er-ans__opts">
            {question.options.map((option, i) => {
              const isRight = right.includes(option.id);
              const isPicked = picked.includes(option.id);
              return (
                <li
                  key={option.id}
                  className="er-ans__opt"
                  data-right={isRight ? "" : undefined}
                  data-picked={isPicked ? "" : undefined}
                >
                  <span className="er-ans__key">{LETTERS[i]}</span>
                  <div className="er-ans__copy">
                    <p className="er-ans__text">{option.text}</p>
                    {option.feedback && <p className="er-ans__why">{option.feedback}</p>}
                  </div>
                  <span className="er-ans__tagline">
                    {isRight && isPicked
                      ? "Your answer · correct"
                      : isRight
                        ? "Correct answer"
                        : isPicked
                          ? "Your answer"
                          : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="er-ans__pair">
            <p>
              <span>Your answer</span>
              {answerLabel(question, answer)}
            </p>
            <p>
              <span>Correct answer</span>
              {correctAnswerLabel(question)}
            </p>
          </div>
        )}

        <p className="er-ans__expl">
          <span>The rule</span>
          {question.explanation}
        </p>
      </div>
    </details>
  );
}

export function ScoreDial({
  display,
  label = "score",
  pass,
  passed,
  percent,
}: {
  /** Shown in the middle instead of the percent, e.g. when there is no score yet. */
  display?: string;
  label?: string;
  pass: number;
  passed: boolean;
  percent: number;
}) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="er-dial" data-pass={passed ? "" : undefined} style={{ "--p": percent } as React.CSSProperties}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="er-dial__track" cx="60" cy="60" r={r} />
        <circle
          className="er-dial__fill"
          cx="60"
          cy="60"
          r={r}
          strokeDasharray={c}
          style={{ "--c": c } as React.CSSProperties}
        />
        <line
          className="er-dial__pass"
          x1="100"
          y1="60"
          x2="112"
          y2="60"
          transform={`rotate(${pass * 3.6} 60 60)`}
        />
      </svg>
      <p className="er-dial__value">
        <b>{display ?? `${percent}%`}</b>
        <span>{label}</span>
      </p>
    </div>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="er-icon">
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  );
}
