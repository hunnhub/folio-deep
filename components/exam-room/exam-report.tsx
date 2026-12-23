"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { ExamRoomConfig, ExerciseQuestion, LessonExercise } from "@/lib/exercise-types";
import { ArrowLeftIcon, CheckIcon, FlagIcon } from "@/components/learn-icons";
import {
  answerIsReady,
  answerLabel,
  correctAnswerLabel,
  scoreExercise,
  scoreQuestion,
} from "@/components/exercises/exercise-utils";
import { CrossIcon } from "./exam-icons";
import { selectedIds } from "./exam-question";
import { isChoice, isComplete } from "./exam-question";
import { LETTERS, domainOf, formatMinutes, formatSpan, formatWhen, type ExamResult } from "./exam-store";

/**
 * The score report, laid out like a printed one: the result, a table by
 * domain, how the time was used, and then every question with every option
 * explained.
 */

type Filter = "all" | "wrong" | "flagged" | "blank";

type Row = {
  q: ExerciseQuestion;
  n: number;
  correct: boolean;
  blank: boolean;
  flagged: boolean;
  /** Seconds on the screen, when the exam recorded them. */
  seconds: number | null;
};

export function ExamReport({
  backHref,
  earlier,
  exercise,
  onRetake,
  questions,
  result,
  reviewHref,
  room,
  variantTitle,
}: {
  backHref: string;
  /** Scores of earlier attempts, newest first, for the scale. */
  earlier: number[];
  exercise: LessonExercise;
  onRetake: () => void;
  questions: ExerciseQuestion[];
  result: ExamResult;
  /** The guide's review page, where wrong answers wait in the mistake bank. */
  reviewHref: string;
  room: ExamRoomConfig;
  variantTitle?: string;
}) {
  const score = scoreExercise({ ...exercise, questions }, result.answers);
  const pass = exercise.passingScorePercent;
  const passed = score.percent >= pass;
  const total = questions.length;

  const rows = useMemo<Row[]>(() => {
    const flagged = new Set(result.flagged);
    const spent = result.spent;
    return questions.map((q, i) => ({
      q,
      n: i + 1,
      correct: scoreQuestion(q, result.answers[q.id]).correct,
      blank: !answerIsReady(q, result.answers[q.id]),
      flagged: flagged.has(q.id),
      seconds: spent ? Math.round((spent[q.id] ?? 0) / 1000) : null,
    }));
  }, [questions, result]);

  const wrong = rows.filter((r) => !r.correct).length;
  const [filter, setFilter] = useState<Filter>(wrong > 0 ? "wrong" : "all");
  const list = useRef<HTMLOListElement>(null);

  const blank = rows.filter((r) => r.blank).length;
  const partly = rows.filter(
    (r) => !r.blank && isChoice(r.q) && !isComplete(r.q, result.answers[r.q.id])
  ).length;
  const banked = wrong - blank;

  /** Opens one question in the list, from a bar of the time chart. */
  function show(n: number) {
    if (filter !== "all") setFilter("all");
    window.setTimeout(() => {
      const item = list.current?.querySelector<HTMLDetailsElement>(`[data-n="${n}"]`);
      if (!item) return;
      item.open = true;
      item.scrollIntoView({ block: "start" });
      item.querySelector("summary")?.focus({ preventScroll: true });
    }, 0);
  }

  return (
    <div className="er-doc">
      <nav className="er-doc__nav">
        <Link href={backHref}>
          <ArrowLeftIcon className="er-icon" />
          Back to the lesson
        </Link>
        <button type="button" className="er-link" onClick={onRetake}>
          Take it again
        </button>
      </nav>

      <main className="er-report">
        <header className="er-report__head">
          <p>
            {room.examName}
            <br />
            {exercise.title}
            {variantTitle ? `, ${variantTitle.toLowerCase()}` : ""}, {formatWhen(result.finishedAt)}
          </p>
          <h1>Score report</h1>
        </header>

        <section className="er-result" data-pass={passed ? "" : undefined} aria-label="Result">
          <p className="er-result__word">
            <span>{passed ? "Pass" : "Not passed"}</span> <b>{score.percent}%</b>
          </p>
          <p className="er-result__line">
            {score.correctCount} of {total} right.{" "}
            {`You needed ${Math.ceil((pass / 100) * total)}.`}
            {result.timedOut && " Time ran out, and open questions counted as wrong."}
          </p>
          <Scale earlier={earlier} pass={pass} percent={score.percent} />
        </section>

        <dl className="er-list er-report__facts">
          <div>
            <dt>Time used</dt>
            <dd>
              {formatMinutes(result.usedSeconds)} of {formatMinutes(result.limitSeconds)}
            </dd>
          </div>
          <div>
            <dt>Unanswered</dt>
            <dd>
              {[blank > 0 && `${blank}`, partly > 0 && `${partly} only partly answered`]
                .filter(Boolean)
                .join(", ") || "None"}
            </dd>
          </div>
          <FlagFact rows={rows} />
          <ChangeFact questions={questions} result={result} />
          {result.guess && (
            <div>
              <dt>Your guess</dt>
              <dd>{describeGuess(result.guess, score.percent)}</dd>
            </div>
          )}
          {result.away && result.away.count > 0 && (
            <div>
              <dt>Left the exam</dt>
              <dd>
                {result.away.count === 1 ? "Once" : `${result.away.count} times`}, for{" "}
                {formatSpan(result.away.seconds)} in total. On the real day, that can end the exam
              </dd>
            </div>
          )}
          {banked > 0 && (
            <div>
              <dt>Mistake bank</dt>
              <dd>
                {banked} wrong {banked === 1 ? "answer comes" : "answers come"} back the next
                morning on the <Link href={reviewHref}>review page</Link>
              </dd>
            </div>
          )}
        </dl>

        <DomainTable pass={pass} room={room} rows={rows} />
        <TimeSection onOpen={show} result={result} rows={rows} />

        <section aria-labelledby="er-questions">
          <div className="er-report__row">
            <h2 id="er-questions">Every question, explained</h2>
            <FilterTabs filter={filter} onFilter={setFilter} rows={rows} />
          </div>
          <ol className="er-answers" ref={list}>
            {rows
              .filter(
                (r) =>
                  filter === "all" ||
                  (filter === "wrong" && !r.correct) ||
                  (filter === "flagged" && r.flagged) ||
                  (filter === "blank" && r.blank)
              )
              .map((row) => (
                <li key={row.q.id}>
                  <AnswerItem answer={result.answers[row.q.id]} row={row} />
                </li>
              ))}
          </ol>
        </section>

        <div className="er-report__end">
          <button type="button" className="er-btn er-btn--primary" onClick={onRetake}>
            Take it again
          </button>
          <Link href={backHref} className="er-btn">
            Back to the lesson
          </Link>
        </div>
      </main>
    </div>
  );
}

/* ── The result ─────────────────────────────────────────────────────────── */

/** 0 to 100 percent with the pass mark, this attempt, and the ones before it. */
function Scale({ earlier, pass, percent }: { earlier: number[]; pass: number; percent: number }) {
  const at = (value: number) => ({ "--at": value }) as React.CSSProperties;
  return (
    <div
      className="er-scale"
      role="img"
      aria-label={`${percent}% on a scale to 100%. The pass mark is ${pass}%.${
        earlier.length > 0 ? ` Earlier attempts: ${earlier.map((p) => `${p}%`).join(", ")}.` : ""
      }`}
    >
      <span className="er-scale__line" />
      <span className="er-scale__fill" style={at(percent)} />
      <span className="er-scale__pass" style={at(pass)}>
        <span>Pass mark {pass}%</span>
      </span>
      {earlier.map((value, i) => (
        <span key={i} className="er-scale__old" style={at(value)} />
      ))}
      <span className="er-scale__now" style={at(percent)} />
      {earlier.length > 0 && (
        <span className="er-scale__note">Hollow dots are your earlier attempts</span>
      )}
    </div>
  );
}

function FlagFact({ rows }: { rows: Row[] }) {
  const flagged = rows.filter((r) => r.flagged);
  const right = flagged.filter((r) => r.correct).length;
  return (
    <div>
      <dt>Flagged</dt>
      <dd>
        {flagged.length === 0
          ? "None"
          : flagged.length === 1
            ? `1, answered ${right === 1 ? "right" : "wrong"}`
            : `${flagged.length}, ${
                right === 0 ? "none" : right === flagged.length ? "all" : right
              } of them right`}
      </dd>
    </div>
  );
}

/** Whether going back and changing answers helped. */
function ChangeFact({ questions, result }: { questions: ExerciseQuestion[]; result: ExamResult }) {
  const first = result.first;
  if (!first) return null;
  let better = 0;
  let worse = 0;
  let same = 0;
  for (const q of questions) {
    const before = first[q.id];
    if (!before) continue;
    const after = result.answers[q.id];
    const key = (a: typeof after) => [...selectedIds(q, a)].sort().join();
    const changed =
      q.type === "single-choice" || q.type === "multi-choice"
        ? key(before) !== key(after)
        : JSON.stringify(before) !== JSON.stringify(after);
    if (!changed) continue;
    const was = scoreQuestion(q, before).correct;
    const is = scoreQuestion(q, after).correct;
    if (!was && is) better += 1;
    else if (was && !is) worse += 1;
    else same += 1;
  }
  const kinds = [
    better > 0 && `${better} from wrong to right`,
    worse > 0 && `${worse} from right to wrong`,
    same > 0 && `${same} from wrong to wrong`,
  ].filter(Boolean);
  return (
    <div>
      <dt>Changed answers</dt>
      <dd>{kinds.length === 0 ? "None after leaving a question" : kinds.join(", ")}</dd>
    </div>
  );
}

function describeGuess([low, high]: [number, number], percent: number): string {
  const range = low === 0 ? "under 60%" : high === 100 ? "90% or more" : `${low} to ${high}%`;
  const verdict =
    percent > high ? "better than you felt" : percent < low ? "lower than you felt" : "right on";
  return `You expected ${range}. The score is ${verdict}`;
}

/* ── By domain ──────────────────────────────────────────────────────────── */

function DomainTable({ pass, room, rows }: { pass: number; room: ExamRoomConfig; rows: Row[] }) {
  const domains = useMemo(() => {
    const map = new Map<string, { rows: Row[]; tasks: Map<string, Row[]> }>();
    for (const row of rows) {
      const { domain, task } = domainOf(row.q);
      const entry = map.get(domain) ?? { rows: [], tasks: new Map<string, Row[]>() };
      entry.rows.push(row);
      entry.tasks.set(task, [...(entry.tasks.get(task) ?? []), row]);
      map.set(domain, entry);
    }
    const order = room.domains.map((d) => d.code);
    const rank = (code: string) => (order.includes(code) ? order.indexOf(code) : order.length);
    return [...map.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]))
      .map(([code, entry]) => ({
        code,
        title: room.domains.find((d) => d.code === code)?.title,
        right: entry.rows.filter((r) => r.correct).length,
        total: entry.rows.length,
        tasks: [...entry.tasks.entries()]
          .map(([task, items]) => ({
            task,
            right: items.filter((r) => r.correct).length,
            total: items.length,
          }))
          .sort((a, b) => a.task.localeCompare(b.task, undefined, { numeric: true })),
      }));
  }, [room.domains, rows]);
  const label = room.sectionLabel;

  return (
    <section aria-labelledby="er-domains">
      <h2 id="er-domains">By {label.toLowerCase()}</h2>
      <table className="er-table er-table--domains">
        <thead>
          <tr>
            <th scope="col">{label}</th>
            <th scope="col">Right</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          {domains.map((d) => {
            const percent = Math.round((d.right / d.total) * 100);
            return (
              <tr key={d.code}>
                <th scope="row">
                  {d.title ? `${d.code}. ${d.title}` : d.code}
                  {d.tasks.length > 0 && d.title && (
                    <span className="er-table__sub">
                      {d.tasks.map((t) => (
                        <span key={t.task} data-low={t.right / t.total < pass / 100 ? "" : undefined}>
                          Task {t.task}: {t.right}/{t.total}
                        </span>
                      ))}
                    </span>
                  )}
                </th>
                <td>
                  <span className="er-meter" style={{ "--p": percent, "--pass": pass } as React.CSSProperties}>
                    <span />
                  </span>
                  {d.right} of {d.total}
                </td>
                <td>{percent >= pass ? "Meets competencies" : <b>Needs improvement</b>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="er-note">
        The two results use the wording of a real score report. Here the line between them is the{" "}
        {pass}% pass mark.
      </p>
    </section>
  );
}

/* ── How the time was used ──────────────────────────────────────────────── */

function TimeSection({
  onOpen,
  result,
  rows,
}: {
  onOpen: (n: number) => void;
  result: ExamResult;
  rows: Row[];
}) {
  const [at, setAt] = useState<number | null>(null);
  const timed = rows.filter((r) => r.seconds !== null);
  if (timed.length === 0 || timed.every((r) => r.seconds === 0)) return null;

  const plan = result.limitSeconds / rows.length;
  const longest = Math.max(...timed.map((r) => r.seconds ?? 0));
  const step = [30, 60, 120, 300, 600, 1200].find((s) => longest / s <= 4) ?? 3600;
  const top = Math.max(step, Math.ceil(Math.max(longest, plan * 1.15) / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const mean = (items: Row[]) =>
    items.length === 0
      ? null
      : items.reduce((sum, r) => sum + (r.seconds ?? 0), 0) / items.length;
  const right = mean(timed.filter((r) => r.correct));
  const wrong = mean(timed.filter((r) => !r.correct && !r.blank));
  const slow = [...timed]
    .sort((a, b) => (b.seconds ?? 0) - (a.seconds ?? 0))
    .slice(0, 3)
    .map((r) => r.n)
    .sort((a, b) => a - b);
  const active = at === null ? null : rows[at];

  return (
    <section aria-labelledby="er-time">
      <h2 id="er-time">How you used the time</h2>
      <p>
        {right !== null && `A right answer took you ${formatSpan(right)} on average`}
        {right !== null && wrong !== null && `, a wrong one ${formatSpan(wrong)}`}
        {right === null && wrong !== null && `A wrong answer took you ${formatSpan(wrong)} on average`}
        {(right !== null || wrong !== null) && ". "}
        {rows.length > 3 && `Questions ${slow[0]}, ${slow[1]} and ${slow[2]} took the longest.`}
      </p>

      <figure className="er-time">
        <figcaption>
          <span>
            <i data-kind="right" /> Right
          </span>
          <span>
            <i data-kind="wrong" /> Wrong or unanswered
          </span>
          <span>
            <i data-kind="plan" /> Plan, {formatSpan(plan)}
          </span>
          <span className="er-time__read" aria-live="off">
            {active
              ? `Question ${active.n}: ${formatSpan(active.seconds ?? 0)}, ${stateOf(active).toLowerCase()}`
              : "Select a bar to open its question"}
          </span>
        </figcaption>
        <div className="er-time__plot" onPointerLeave={() => setAt(null)}>
          <div className="er-time__grid" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} style={{ "--at": (t / top) * 100 } as React.CSSProperties}>
                {t === 0 ? "0" : t < 60 ? `${t} s` : `${t / 60} min`}
              </span>
            ))}
          </div>
          <div className="er-time__bars">
            {rows.map((r, i) => (
              <button
                key={r.q.id}
                type="button"
                data-kind={r.correct ? "right" : "wrong"}
                aria-label={`Question ${r.n}, ${formatSpan(r.seconds ?? 0)}, ${stateOf(r).toLowerCase()}`}
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
                onBlur={() => setAt(null)}
                onClick={() => onOpen(r.n)}
                style={{ "--h": ((r.seconds ?? 0) / top) * 100 } as React.CSSProperties}
              >
                <span />
              </button>
            ))}
            <span
              className="er-time__plan"
              style={{ "--at": (plan / top) * 100 } as React.CSSProperties}
            />
          </div>
          <div className="er-time__axis" aria-hidden="true">
            {rows.map((r) => (
              <span key={r.q.id}>
                {r.n === 1 || r.n % (rows.length > 30 ? 10 : 5) === 0 ? r.n : ""}
              </span>
            ))}
          </div>
        </div>
      </figure>

      {result.pace && result.pace.length > 0 && (
        <table className="er-table er-table--pace">
          <thead>
            <tr>
              <th scope="col">On the clock</th>
              <th scope="col">Answered</th>
              <th scope="col">The plan</th>
            </tr>
          </thead>
          <tbody>
            {result.pace.map((p) => (
              <tr key={p.left}>
                <th scope="row">{Math.round(p.left / 60)} minutes left</th>
                <td>
                  <b>{p.answered}</b>
                </td>
                <td>{p.plan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const stateOf = (row: Row) => (row.correct ? "Right" : row.blank ? "Unanswered" : "Wrong");

/* ── Every question ─────────────────────────────────────────────────────── */

function FilterTabs({
  filter,
  onFilter,
  rows,
}: {
  filter: Filter;
  onFilter: (filter: Filter) => void;
  rows: Row[];
}) {
  const tabs: Array<[Filter, string, number]> = [
    ["wrong", "Wrong", rows.filter((r) => !r.correct).length],
    ["flagged", "Flagged", rows.filter((r) => r.flagged).length],
    ["blank", "Unanswered", rows.filter((r) => r.blank).length],
    ["all", "All", rows.length],
  ];
  return (
    <div className="er-filters" role="group" aria-label="Show">
      {tabs
        .filter(([key, , count]) => key === "all" || count > 0)
        .map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => onFilter(key)}
          >
            {label} ({count})
          </button>
        ))}
    </div>
  );
}

function AnswerItem({
  answer,
  row,
}: {
  answer: ExamResult["answers"][string] | undefined;
  row: Row;
}) {
  const { q, blank, correct } = row;
  const picked = selectedIds(q, answer);
  const right =
    q.type === "single-choice"
      ? [q.correctOptionId]
      : q.type === "multi-choice"
        ? q.correctOptionIds
        : [];

  return (
    <details className="er-ans" data-ok={correct ? "" : undefined} data-n={row.n}>
      <summary>
        <span className="er-ans__n">{row.n}</span>
        <span className="er-ans__stem">{q.prompt}</span>
        <span className="er-ans__meta">
          {row.flagged && <FlagIcon className="er-icon" aria-label="Flagged" />}
          {row.seconds !== null && row.seconds > 0 && <span>{formatSpan(row.seconds)}</span>}
          <b>{stateOf(row)}</b>
        </span>
      </summary>

      <div className="er-ans__body">
        {q.context && <p>{q.context}</p>}
        {blank && <p>You left this one unanswered.</p>}
        {q.type === "single-choice" || q.type === "multi-choice" ? (
          <ul className="er-ans__opts">
            {q.options.map((option, i) => {
              const isRight = right.includes(option.id);
              const isPicked = picked.includes(option.id);
              return (
                <li
                  key={option.id}
                  data-right={isRight ? "" : undefined}
                  data-picked={isPicked ? "" : undefined}
                >
                  <span className="er-ans__icon">
                    {isRight ? <CheckIcon className="er-icon" /> : isPicked ? <CrossIcon /> : null}
                  </span>
                  <span className="er-ans__key">{LETTERS[i]}.</span>
                  <div>
                    <p className="er-ans__text">
                      {option.text}
                      {(isRight || isPicked) && (
                        <span>
                          {isRight && isPicked
                            ? "Right, and your answer"
                            : isRight
                              ? "Right answer"
                              : "Your answer"}
                        </span>
                      )}
                    </p>
                    {option.feedback && <p className="er-ans__why">{option.feedback}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <dl className="er-list">
            <div>
              <dt>Your answer</dt>
              <dd>{answerLabel(q, answer)}</dd>
            </div>
            <div>
              <dt>Right answer</dt>
              <dd>{correctAnswerLabel(q)}</dd>
            </div>
          </dl>
        )}
        <p className="er-ans__rule">
          <b>Remember:</b> {q.explanation}
        </p>
      </div>
    </details>
  );
}
