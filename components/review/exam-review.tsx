"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExamRoomConfig } from "@/lib/exercise-types";
import type { BankQuestion } from "@/lib/question-bank";
import type { ReviewGrade } from "@/lib/srs";
import { lessonOfQuestion } from "@/lib/question-ids";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
} from "@/components/learn-icons";
import { readiness, ENOUGH_ANSWERS } from "./readiness";
import {
  forgetQuestions,
  isDueNow,
  isLearned,
  recordReview,
  useExamLedger,
  useMistakeBank,
  type MistakeBank,
} from "./study-store";

/**
 * The review page of an exam-prep guide: the mistake bank (questions the
 * reader got wrong, back on a spaced schedule) and the readiness meter (their
 * exam-simulation answers per domain, weighted like the real exam). Both read
 * device-local stores (study-store.ts); the questions themselves come fresh
 * from the server, so a corrected question is corrected here too.
 */

type LessonRef = { slug: string; title: string };
type Stage = "home" | "loading" | "session" | "done";
type Turn = { question: BankQuestion; again: boolean };

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const COUNT_WORDS = ["", "ONE", "TWO", "THREE", "FOUR"];
const PRACTICE_CAP = 30;
const VERDICT = /^(correct|wrong|incorrect|not quite)\b/i;

export function ExamReview({
  backHref,
  courseSlug,
  lessons,
  room,
}: {
  backHref: string;
  courseSlug: string;
  lessons: LessonRef[];
  room: ExamRoomConfig;
}) {
  const bank = useMistakeBank(courseSlug);
  const ledger = useExamLedger(courseSlug);
  const [now, setNow] = useState(() => Date.now());
  const [stage, setStage] = useState<Stage>("home");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [position, setPosition] = useState(0);
  const [tally, setTally] = useState({ right: 0, wrong: 0 });
  const [error, setError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Due counts move with the clock; a minute is fine-grained enough.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const entries = useMemo(() => Object.entries(bank?.entries ?? {}), [bank]);
  const dueIds = useMemo(
    () =>
      entries
        .filter(([, entry]) => isDueNow(entry, new Date(now)))
        .map(([id]) => id),
    [entries, now],
  );

  const start = useCallback(
    async (mode: "due" | "all") => {
      if (!bank) return;
      const due = new Set(dueIds);
      const ids =
        mode === "due"
          ? dueIds
          : entries
              .map(([id]) => id)
              .sort((a, b) => Number(due.has(b)) - Number(due.has(a)))
              .slice(0, PRACTICE_CAP);
      if (ids.length === 0) return;

      setStage("loading");
      setError(null);
      const wanted = [...new Set(ids.map(lessonOfQuestion))];
      try {
        const response = await fetch(
          `/learn/${courseSlug}/review/questions?lessons=${encodeURIComponent(wanted.join(","))}`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error(String(response.status));
        const { questions } = (await response.json()) as {
          questions: BankQuestion[];
        };
        const byId = new Map(questions.map((q) => [q.id, q]));
        // A question rewritten or removed since it was missed can't be asked again.
        forgetQuestions(
          courseSlug,
          ids.filter((id) => !byId.has(id)),
        );
        const found = ids
          .map((id) => byId.get(id))
          .filter((q): q is BankQuestion => Boolean(q));
        if (found.length === 0) {
          setStage("home");
          return;
        }
        const ordered = mode === "due" ? shuffle(found) : found;
        setTurns(ordered.map((question) => ({ question, again: false })));
        setPosition(0);
        setTally({ right: 0, wrong: 0 });
        setStage("session");
        window.scrollTo({ top: 0 });
      } catch {
        setError(
          "The questions didn't load. Check your connection and try again.",
        );
        setStage("home");
      }
    },
    [bank, courseSlug, dueIds, entries],
  );

  const answer = useCallback(
    (grade: ReviewGrade) => {
      const turn = turns[position];
      if (!turn) return;
      // A second showing in the same sitting is practice: the schedule already
      // has this question coming back tomorrow.
      if (!turn.again) {
        recordReview(courseSlug, turn.question.id, grade);
        setTally((t) =>
          grade === "again"
            ? { ...t, wrong: t.wrong + 1 }
            : { ...t, right: t.right + 1 },
        );
      }
      const next =
        grade === "again" && !turn.again
          ? [...turns, { question: turn.question, again: true }]
          : turns;
      setTurns(next);
      if (position + 1 >= next.length) {
        setStage("done");
        window.scrollTo({ top: 0 });
      } else {
        setPosition(position + 1);
        topRef.current?.focus({ preventScroll: true });
      }
    },
    [courseSlug, position, turns],
  );

  const top = (
    <nav className="er-doc__nav">
      <Link href={backHref}>
        <ArrowLeftIcon className="er-icon" />
        Back to the guide
      </Link>
      {stage === "session" && (
        <button
          type="button"
          className="er-link"
          onClick={() => setStage("done")}
        >
          End the review
        </button>
      )}
    </nav>
  );

  if (stage === "session") {
    const turn = turns[position];
    const firstShowings = turns.filter((t) => !t.again).length;
    return (
      <div className="er-root rv">
        <div className="er-doc">
          {top}
          <main className="rv-session" ref={topRef} tabIndex={-1}>
            {turn && (
              <ReviewCard
                key={`${turn.question.id}-${position}`}
                again={turn.again}
                count={`${Math.min(position + 1, firstShowings)} of ${firstShowings}`}
                last={position + 1 >= turns.length}
                onAnswer={answer}
                question={turn.question}
              />
            )}
          </main>
        </div>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="er-root rv">
        <div className="er-doc">
          {top}
          <main className="rv-body">
            <DoneCard
              backHref={backHref}
              bank={bank}
              now={now}
              onHome={() => setStage("home")}
              tally={tally}
            />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="er-root rv">
      <div className="er-doc">
        {top}
        <main className="rv-body">
          <BankPanel
            bank={bank}
            dueCount={dueIds.length}
            error={error}
            lessons={lessons}
            loading={stage === "loading"}
            now={now}
            onStart={start}
          />
          <ReadinessPanel ledger={ledger} room={room} />
        </main>
      </div>
    </div>
  );
}

/* ── The mistake bank ─────────────────────────────────────────────────── */

function BankPanel({
  bank,
  dueCount,
  error,
  lessons,
  loading,
  now,
  onStart,
}: {
  bank: MistakeBank | null;
  dueCount: number;
  error: string | null;
  lessons: LessonRef[];
  loading: boolean;
  now: number;
  onStart: (mode: "due" | "all") => void;
}) {
  const entries = Object.values(bank?.entries ?? {});
  const total = entries.length;
  const learned = entries.filter(isLearned).length;
  const upcoming = entries
    .map((entry) => new Date(entry.card.due).getTime())
    .filter((time) => time > now)
    .sort((a, b) => a - b);
  const next = upcoming[0];

  const days = forecast(
    entries.map((e) => e.card.due),
    now,
  );
  const peak = Math.max(1, ...days.map((d) => d.count));

  const byLesson = lessons
    .map((lesson) => {
      const mine = Object.entries(bank?.entries ?? {}).filter(
        ([, entry]) => entry.lesson === lesson.slug,
      );
      return {
        ...lesson,
        saved: mine.length,
        due: mine.filter(([, entry]) => isDueNow(entry, new Date(now))).length,
      };
    })
    .filter((row) => row.saved > 0);

  const headline = !bank
    ? "Mistake bank"
    : dueCount > 0
      ? `${dueCount} ${dueCount === 1 ? "question" : "questions"} due`
      : total > 0
        ? "Nothing due right now"
        : "No mistakes saved yet";

  return (
    <section
      className="rv-bank"
      aria-labelledby="rv-bank-title"
      data-due={dueCount > 0 ? "" : undefined}
    >
      <div className="rv-bank__main">
        <p className="rv-bank__name">Mistake bank</p>
        <h1 id="rv-bank-title">{headline}</h1>
        {bank && total > 0 && (
          <p className="rv-bank__meta">
            {total} saved
            {learned > 0 ? `, ${learned} of them learned` : ""}
            {next ? `. The next one comes ${formatWhen(next, now)}` : ""}.
          </p>
        )}
        <p className="rv-bank__lead">
          Every question you get wrong, in a lesson or an exam simulation, lands
          here and comes back the next morning. Each time you get it right it
          waits longer. Right on two days in a row, and it counts as learned.
        </p>

        {total > 0 && (
          <div className="rv-bank__actions">
            {dueCount > 0 && (
              <button
                type="button"
                className="er-btn er-btn--primary er-btn--big"
                disabled={loading}
                onClick={() => onStart("due")}
              >
                {loading ? "Loading…" : `Review ${dueCount} due`}
              </button>
            )}
            <button
              type="button"
              className="er-btn er-btn--big"
              disabled={loading}
              onClick={() => onStart("all")}
            >
              {loading && dueCount === 0
                ? "Loading…"
                : `Practice ${total > PRACTICE_CAP ? PRACTICE_CAP : `all ${total}`} now`}
            </button>
          </div>
        )}
        {error && (
          <p className="rv-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {bank && total > 0 && (
        <div className="rv-bank__side">
          <figure className="rv-forecast">
            <figcaption>Due in the next seven days</figcaption>
            <ol>
              {days.map((day, i) => (
                <li key={day.label}>
                  <span className="rv-forecast__n">{day.count || ""}</span>
                  <span
                    className="rv-forecast__bar"
                    data-today={i === 0 ? "" : undefined}
                    style={{ "--h": day.count / peak } as React.CSSProperties}
                  />
                  <span className="rv-forecast__day">{day.label}</span>
                </li>
              ))}
            </ol>
          </figure>
          {byLesson.length > 0 && (
            <ul className="rv-lessons">
              {byLesson.map((row) => (
                <li key={row.slug}>
                  <span className="rv-lessons__title">
                    {Number(row.slug.slice(0, 2))}. {row.title}
                  </span>
                  <span className="rv-lessons__count">
                    {row.saved}
                    {row.due > 0 && <b>, {row.due} due</b>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/* ── One question, asked again ────────────────────────────────────────── */

function ReviewCard({
  again,
  count,
  last,
  onAnswer,
  question,
}: {
  again: boolean;
  count: string;
  last: boolean;
  onAnswer: (grade: ReviewGrade) => void;
  question: BankQuestion;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [graded, setGraded] = useState(false);
  const multi = question.choose > 1;
  const correctIds = question.options.filter((o) => o.correct).map((o) => o.id);
  const right =
    graded &&
    picked.length === correctIds.length &&
    picked.every((id) => correctIds.includes(id));

  const pick = useCallback(
    (id: string) => {
      if (graded) return;
      if (!multi) {
        setPicked([id]);
        setGraded(true);
        return;
      }
      setPicked((current) =>
        current.includes(id)
          ? current.filter((x) => x !== id)
          : current.length < question.choose
            ? [...current, id]
            : current,
      );
    },
    [graded, multi, question.choose],
  );

  const ready = multi && picked.length === question.choose;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      if (!graded && index >= 0 && index < question.options.length) {
        event.preventDefault();
        pick(question.options[index].id);
        return;
      }
      if (event.key === "Enter") {
        if (!graded && ready) {
          event.preventDefault();
          setGraded(true);
        } else if (graded && target?.tagName !== "BUTTON") {
          event.preventDefault();
          onAnswer(right ? "good" : "again");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [graded, onAnswer, pick, question.options, ready, right]);

  return (
    <article
      className="rv-card"
      data-state={graded ? (right ? "right" : "wrong") : "open"}
    >
      <div className="rv-card__head">
        <span className="rv-card__count">
          {again ? "Once more" : `Question ${count}`}
        </span>
        <span className="rv-card__from">
          Lesson {Number(question.lesson.slice(0, 2))}, {question.source}
          {question.task ? `, task ${question.task}` : ""}
        </span>
      </div>

      {question.context && (
        <p className="rv-card__context">{question.context}</p>
      )}
      <p className="rv-card__prompt">{question.prompt}</p>
      {multi && (
        <p className="rv-card__choose">
          (Select {COUNT_WORDS[question.choose] ?? question.choose}.){" "}
          {!graded && (
            <span>
              {picked.length} of {question.choose} selected
            </span>
          )}
        </p>
      )}

      <ol className="rv-opts" data-kind={multi ? "multi" : "single"}>
        {question.options.map((option, i) => {
          const isPicked = picked.includes(option.id);
          return (
            <li
              key={option.id}
              className="rv-opt"
              data-picked={isPicked ? "" : undefined}
              data-right={graded && option.correct ? "" : undefined}
              data-wrong={
                graded && isPicked && !option.correct ? "" : undefined
              }
            >
              <button
                type="button"
                className="rv-opt__pick"
                role={multi ? "checkbox" : "radio"}
                aria-checked={isPicked}
                aria-disabled={graded}
                onClick={() => pick(option.id)}
              >
                <span className="rv-opt__key">{LETTERS[i]}.</span>
                <span className="rv-opt__text">{option.text}</span>
                {graded && (option.correct || isPicked) && (
                  <span className="rv-opt__mark" aria-hidden="true">
                    {option.correct ? <CheckIcon className="er-icon" /> : "×"}
                  </span>
                )}
              </button>
              {graded && option.why && (
                <p className="rv-opt__why">
                  {/* Some exam-set explanations already open with the verdict. */}
                  {!VERDICT.test(option.why) && (
                    <b>{option.correct ? "Correct. " : "Wrong. "}</b>
                  )}
                  {option.why}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {!graded && multi && (
        <div className="rv-card__actions">
          <button
            type="button"
            className="er-btn er-btn--primary"
            disabled={!ready}
            onClick={() => setGraded(true)}
          >
            {ready
              ? "Check"
              : `Select ${(COUNT_WORDS[question.choose] ?? "").toLowerCase()}`}
          </button>
        </div>
      )}

      {graded && (
        <div className="rv-card__after">
          <p className="rv-card__verdict" role="status">
            {right
              ? "Right."
              : multi
                ? "Not quite. Multiple-response questions give no partial credit."
                : "Not quite."}
          </p>
          {question.rule && (
            <p className="rv-card__rule">
              <b>Remember:</b>{" "}
              {question.rule}
            </p>
          )}
          <div className="rv-card__actions">
            {right ? (
              again ? (
                <button
                  type="button"
                  className="er-btn er-btn--primary"
                  onClick={() => onAnswer("good")}
                >
                  {last ? "Finish" : "Next"}
                  <ArrowRightIcon className="er-icon" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="er-btn er-btn--primary"
                    onClick={() => onAnswer("good")}
                  >
                    I knew it
                    <ArrowRightIcon className="er-icon" />
                  </button>
                  <button
                    type="button"
                    className="er-btn"
                    onClick={() => onAnswer("hard")}
                  >
                    I guessed
                  </button>
                  <span className="rv-card__hint">
                    A guess comes back sooner.
                  </span>
                </>
              )
            ) : (
              <>
                <button
                  type="button"
                  className="er-btn er-btn--primary"
                  onClick={() => onAnswer("again")}
                >
                  {again ? (last ? "Finish" : "Next") : "Next"}
                  <ArrowRightIcon className="er-icon" />
                </button>
                <span className="rv-card__hint">
                  {again
                    ? "It's back tomorrow morning."
                    : "You'll see it once more at the end, then tomorrow."}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      <p className="rv-keys" aria-hidden="true">
        Keys: A to {LETTERS[question.options.length - 1]} answer, Enter goes on.
      </p>
    </article>
  );
}

function DoneCard({
  backHref,
  bank,
  now,
  onHome,
  tally,
}: {
  backHref: string;
  bank: MistakeBank | null;
  now: number;
  onHome: () => void;
  tally: { right: number; wrong: number };
}) {
  const entries = Object.values(bank?.entries ?? {});
  const tomorrow =
    forecast(
      entries.map((e) => e.card.due),
      now,
    )[1]?.count ?? 0;
  const reviewed = tally.right + tally.wrong;
  return (
    <section className="rv-done">
      <p className="rv-bank__name">Review finished</p>
      <h1>
        {reviewed === 0
          ? "Nothing reviewed this time"
          : `${tally.right} of ${reviewed} right`}
      </h1>
      <p className="rv-done__line">
        {reviewed === 0
          ? "Your schedule is unchanged."
          : `${tally.wrong > 0 ? `${tally.wrong} missed, so ${tally.wrong === 1 ? "it starts" : "they start"} over tomorrow morning. ` : ""}Each right answer pushes a question further out, and two right days in a row mark it learned.`}
        {tomorrow > 0 ? ` Tomorrow: ${tomorrow} due.` : ""}
      </p>
      <div className="rv-bank__actions">
        <button
          type="button"
          className="er-btn er-btn--primary"
          onClick={onHome}
        >
          Back to review
        </button>
        <Link href={backHref} className="er-btn">
          <ArrowLeftIcon className="er-icon" />
          Back to the guide
        </Link>
      </div>
    </section>
  );
}

/* ── Readiness ────────────────────────────────────────────────────────── */

function ReadinessPanel({
  ledger,
  room,
}: {
  ledger: ReturnType<typeof useExamLedger>;
  room: ExamRoomConfig;
}) {
  const label = room.sectionLabel;
  if (!ledger) {
    return <section className="rv-ready" aria-label="Exam readiness" />;
  }
  const r = readiness(ledger, room);
  const total = room.domains.length;

  return (
    <section className="rv-ready" aria-labelledby="rv-ready-title">
      <h2 id="rv-ready-title">Exam readiness</h2>
      {r.estimate !== null && (
        <p
          className="rv-ready__figure"
          data-pass={r.estimate >= r.pass ? "" : undefined}
        >
          <b>{r.estimate}%</b>{" "}
          <span>
            {r.estimate >= r.pass ? "above" : "below"} the {r.pass}% line
            {r.covered < total &&
              `, from ${r.covered} of ${total} ${label.toLowerCase()}s`}
          </span>
        </p>
      )}
      <p className="rv-ready__lead">
        {r.answered === 0
          ? `Finish an exam simulation and your score per ${label.toLowerCase()} shows up here, weighted like the real exam.`
          : `${r.estimate === null ? "Not enough answers for an estimate yet. The table counts" : "This counts"} your latest answer to ${r.answered} exam-simulation ${r.answered === 1 ? "question" : "questions"}. A ${label.toLowerCase()} joins the estimate once it has ${ENOUGH_ANSWERS} answers, weighted by its share of the real exam.`}
      </p>

      <table className="er-table rv-domains">
        <thead>
          <tr>
            <th scope="col">{label}</th>
            <th scope="col">Share of the exam</th>
            <th scope="col">Right</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          {r.domains.map((d) => {
            const ok = d.percent !== null && d.percent >= r.pass;
            return (
              <tr key={d.code}>
                <th scope="row">
                  {d.code}. {d.title}
                </th>
                <td>{d.weight > 0 ? `${d.weight}%` : ""}</td>
                <td>
                  <span
                    className="er-meter"
                    style={
                      {
                        "--p": d.percent ?? 0,
                        "--pass": r.pass,
                      } as React.CSSProperties
                    }
                  >
                    <span />
                  </span>
                  {d.percent === null ? "none" : `${d.correct} of ${d.answered}`}
                </td>
                <td>
                  {d.percent === null ? (
                    "No answers yet"
                  ) : !d.enough ? (
                    `${d.answered} of ${ENOUGH_ANSWERS} answers needed`
                  ) : ok ? (
                    "Meets competencies"
                  ) : (
                    <b>Needs improvement</b>
                  )}
                  {r.focus === d.code && (
                    <span className="er-table__sub">
                      You lose the most points here
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {r.weakTasks.length > 0 && (
        <div className="rv-weak">
          <h3 className="rv-weak__title">Weakest tasks so far</h3>
          <ul>
            {r.weakTasks.map((t) => (
              <li key={t.task}>
                <span className="rv-weak__task">Task {t.task}</span>
                <span
                  className="rv-weak__bar"
                  style={{ "--p": t.percent } as React.CSSProperties}
                />
                <span className="rv-weak__score">
                  {t.correct} of {t.answered}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.answered > 0 && (
        <p className="rv-note">
          AWS scores the exam from 100 to 1,000 and doesn&apos;t publish how
          answers turn into that number, so treat {r.pass}% correct as a rule of
          thumb for the 700 pass mark, not a promise.
        </p>
      )}
    </section>
  );
}

/* ── Helpers ──────────────────────────────────────────────────────────── */

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Due counts for today (overdue included) and the next six days. */
function forecast(
  dues: string[],
  now: number,
): Array<{ label: string; count: number }> {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return {
      end: new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate() + 1,
      ).getTime(),
      label:
        i === 0
          ? "Today"
          : day.toLocaleDateString(undefined, { weekday: "short" }),
      count: 0,
    };
  });
  for (const due of dues) {
    const time = new Date(due).getTime();
    const slot = days.find((d) => time < d.end);
    if (slot) slot.count += 1;
  }
  return days.map(({ label, count }) => ({ label, count }));
}

function formatWhen(time: number, now: number): string {
  const date = new Date(time);
  const today = new Date(now);
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
      ).getTime()) /
      86_400_000,
  );
  const clock = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (days <= 0) return `today at ${clock}`;
  if (days === 1)
    return date.getHours() < 9 ? "tomorrow morning" : `tomorrow at ${clock}`;
  if (days < 7)
    return `on ${date.toLocaleDateString(undefined, { weekday: "long" })}`;
  return `on ${date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
}
