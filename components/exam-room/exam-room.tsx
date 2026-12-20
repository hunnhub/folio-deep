"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ExamRoomConfig,
  ExerciseAnswer,
  ExerciseQuestion,
  LessonExercise,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
} from "@/lib/exercise-types";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  FlagIcon,
} from "@/components/learn-icons";
import { ExerciseQuestionCard } from "@/components/exercises/exercise-question-card";
import {
  answerIsReady,
  scoreExercise,
  scoreQuestion,
} from "@/components/exercises/exercise-utils";
import { useExerciseAttempts } from "@/components/exercises/use-exercise-attempts";
import { recordExamAnswers, recordMisses } from "@/components/review/study-store";
import { examQuestionId } from "@/lib/question-ids";
import { ExamReport } from "./exam-report";
import {
  COUNT_WORDS,
  LETTERS,
  domainOf,
  examVariants,
  formatClock,
  isResult,
  isSession,
  limitMinutes,
  removeStored,
  resultKey,
  sessionKey,
  useStored,
  writeStored,
  type ExamResult,
  type ExamSession,
} from "./exam-store";

/**
 * The exam room: every practice set in a course with an `examRoom` config
 * runs like the real test. One briefing, one Begin button, a clock that
 * cannot be paused, no feedback until the exam ends, flags and a review
 * screen, then a score report by domain with every option explained.
 */

type Stage = "brief" | "exam" | "review" | "report";
type ReviewFilter = "all" | "unanswered" | "flagged";
type ChoiceQuestion = SingleChoiceQuestion | MultiChoiceQuestion;

const isChoice = (q: ExerciseQuestion): q is ChoiceQuestion =>
  q.type === "single-choice" || q.type === "multi-choice";

const needed = (q: ChoiceQuestion) =>
  q.type === "multi-choice" ? q.correctOptionIds.length : 1;

function selectedIds(
  q: ChoiceQuestion,
  answer: ExerciseAnswer | undefined,
): string[] {
  if (q.type === "single-choice") {
    return answer?.type === "single-choice" && answer.optionId
      ? [answer.optionId]
      : [];
  }
  return answer?.type === "multi-choice" ? answer.optionIds : [];
}

/** A short excerpt of the stem for the review grid. */
function excerpt(q: ExerciseQuestion, max = 92): string {
  const text = q.prompt.replace(/\s*\((?:Choose|Select) [A-Z]+\.\)\s*$/i, "");
  return text.length > max
    ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…`
    : text;
}

export function ExamRoom({
  backHref,
  courseTitle,
  exercise,
  room,
}: {
  backHref: string;
  courseTitle: string;
  exercise: LessonExercise;
  room: ExamRoomConfig;
}) {
  const variants = useMemo(() => examVariants(exercise), [exercise]);
  const sKey = sessionKey(exercise.courseSlug, exercise.lessonSlug);
  const rKey = resultKey(exercise.courseSlug, exercise.lessonSlug);
  const storedSession = useStored(sKey, isSession);
  const storedResult = useStored(rKey, isResult);
  const { attempts, hydrated, recordAttempt } = useExerciseAttempts(
    exercise.courseSlug,
    exercise.lessonSlug,
  );

  const [stage, setStage] = useState<Stage>("brief");
  const [session, setSession] = useState<ExamSession | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [chosenVariant, setChosenVariant] = useState(variants[0].id);
  const [now, setNow] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [limitNote, setLimitNote] = useState(0);
  const endDialog = useRef<HTMLDialogElement>(null);
  const timeDialog = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLParagraphElement>(null);

  const variantFor = useCallback(
    (id: string) => variants.find((v) => v.id === id) ?? variants[0],
    [variants],
  );
  const activeVariant = variantFor(
    session?.variantId ?? result?.variantId ?? chosenVariant,
  );
  const questions = activeVariant.questions;
  const limit = limitMinutes(exercise, activeVariant, room);
  const inExam = (stage === "exam" || stage === "review") && session !== null;
  const remaining =
    session && now
      ? Math.max(0, Math.ceil((session.deadline - now) / 1000))
      : limit * 60;
  const timeUp =
    inExam && now > 0 && session !== null && now >= session.deadline;

  /* The clock: re-render twice a second while an exam is open. */
  useEffect(() => {
    if (!inExam) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [inExam]);

  /* Dialogs are native <dialog>s, opened from state. */
  useEffect(() => {
    const d = endDialog.current;
    if (!d) return;
    if (confirmEnd && !d.open) d.showModal();
    if (!confirmEnd && d.open) d.close();
  }, [confirmEnd]);
  useEffect(() => {
    const d = timeDialog.current;
    if (!d) return;
    if (timeUp && !d.open) d.showModal();
    if (!timeUp && d.open) d.close();
  }, [timeUp]);

  const commit = useCallback(
    (next: ExamSession) => {
      setSession(next);
      writeStored(sKey, next);
    },
    [sKey],
  );

  function begin(variantId: string) {
    const variant = variantFor(variantId);
    const startedAt = Date.now();
    const next: ExamSession = {
      v: 1,
      variantId: variant.id,
      startedAt,
      deadline: startedAt + limitMinutes(exercise, variant, room) * 60_000,
      index: 0,
      answers: {},
      flagged: [],
      ruledOut: {},
    };
    commit(next);
    setResult(null);
    setDir("next");
    setFilter("all");
    setNow(startedAt);
    setStage("exam");
    window.scrollTo({ top: 0 });
  }

  function resume(saved: ExamSession) {
    setSession(saved);
    setResult(null);
    setNow(Date.now());
    setStage("exam");
    window.scrollTo({ top: 0 });
  }

  function finish(from: ExamSession, timedOut: boolean) {
    const variant = variantFor(from.variantId);
    const finishedAt = Math.min(Date.now(), from.deadline);
    const limitSeconds = limitMinutes(exercise, variant, room) * 60;
    const usedSeconds = Math.min(
      limitSeconds,
      Math.max(0, Math.round((finishedAt - from.startedAt) / 1000)),
    );
    const done: ExamResult = {
      v: 1,
      variantId: variant.id,
      startedAt: from.startedAt,
      finishedAt,
      limitSeconds,
      usedSeconds,
      timedOut,
      answers: from.answers,
      flagged: from.flagged,
    };
    const score = scoreExercise(
      { ...exercise, questions: variant.questions },
      from.answers,
    );
    recordAttempt({
      courseSlug: exercise.courseSlug,
      lessonSlug: exercise.lessonSlug,
      exerciseTitle: exercise.title,
      variantId: variant.id,
      variantTitle: variant.title,
      mode: "exam",
      durationSeconds: usedSeconds,
      scorePercent: score.percent,
      earned: score.earned,
      possible: score.possible,
      correctCount: score.correctCount,
      questionCount: variant.questions.length,
      passed: score.percent >= exercise.passingScorePercent,
      flaggedCount: from.flagged.length,
    });
    // Feed the review page: every answered question goes to the readiness
    // ledger, and every wrong one to the mistake bank. Blanks go to neither.
    const answered = variant.questions.filter((q) => answerIsReady(q, from.answers[q.id]));
    const marked = answered.map((q) => ({
      q,
      id: examQuestionId(exercise.lessonSlug, variant.id, q.id),
      ok: scoreQuestion(q, from.answers[q.id]).correct,
    }));
    recordExamAnswers(
      exercise.courseSlug,
      marked.map(({ q, id, ok }) => ({ id, lesson: exercise.lessonSlug, ...domainOf(q), ok })),
    );
    recordMisses(
      exercise.courseSlug,
      marked
        .filter((m) => !m.ok)
        .map((m) => ({ id: m.id, lesson: exercise.lessonSlug, from: "exam" as const })),
    );
    writeStored(rKey, done);
    removeStored(sKey);
    setConfirmEnd(false);
    setSession(null);
    setResult(done);
    setStage("report");
    window.scrollTo({ top: 0 });
  }

  function discard() {
    removeStored(sKey);
    setSession(null);
  }

  /* ── Moving around ─────────────────────────────────────────────────── */

  const goTo = useCallback(
    (index: number) => {
      if (!session) return;
      const clamped = Math.max(0, Math.min(index, questions.length - 1));
      setDir(clamped >= session.index ? "next" : "prev");
      commit({ ...session, index: clamped });
      setStage("exam");
      setLimitNote(0);
      requestAnimationFrame(() =>
        headingRef.current?.focus({ preventScroll: true }),
      );
      window.scrollTo({ top: 0 });
    },
    [commit, questions.length, session],
  );

  function openReview() {
    setFilter("all");
    setStage("review");
    window.scrollTo({ top: 0 });
  }

  function next() {
    if (!session) return;
    if (session.index >= questions.length - 1) openReview();
    else goTo(session.index + 1);
  }

  const setAnswer = useCallback(
    (questionId: string, answer: ExerciseAnswer) => {
      if (!session) return;
      commit({
        ...session,
        answers: { ...session.answers, [questionId]: answer },
      });
    },
    [commit, session],
  );

  const pick = useCallback(
    (q: ChoiceQuestion, optionId: string) => {
      if (!session || timeUp) return;
      const ruled = session.ruledOut[q.id] ?? [];
      const ruledOut = ruled.includes(optionId)
        ? { ...session.ruledOut, [q.id]: ruled.filter((id) => id !== optionId) }
        : session.ruledOut;
      if (q.type === "single-choice") {
        commit({
          ...session,
          ruledOut,
          answers: {
            ...session.answers,
            [q.id]: { type: "single-choice", optionId },
          },
        });
        return;
      }
      const current = selectedIds(q, session.answers[q.id]);
      const has = current.includes(optionId);
      if (!has && current.length >= needed(q)) {
        setLimitNote((n) => n + 1);
        return;
      }
      setLimitNote(0);
      const optionIds = has
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      commit({
        ...session,
        ruledOut,
        answers: {
          ...session.answers,
          [q.id]: { type: "multi-choice", optionIds },
        },
      });
    },
    [commit, session, timeUp],
  );

  const ruleOut = useCallback(
    (q: ChoiceQuestion, optionId: string) => {
      if (!session || timeUp) return;
      const ruled = session.ruledOut[q.id] ?? [];
      const isRuled = ruled.includes(optionId);
      const nextRuled = isRuled
        ? ruled.filter((id) => id !== optionId)
        : [...ruled, optionId];
      // Ruling out a picked option unpicks it, as crossing it out on paper would.
      const picked = selectedIds(q, session.answers[q.id]);
      let answers = session.answers;
      if (!isRuled && picked.includes(optionId)) {
        answers = {
          ...answers,
          [q.id]:
            q.type === "single-choice"
              ? { type: "single-choice" }
              : {
                  type: "multi-choice",
                  optionIds: picked.filter((id) => id !== optionId),
                },
        };
      }
      commit({
        ...session,
        answers,
        ruledOut: { ...session.ruledOut, [q.id]: nextRuled },
      });
    },
    [commit, session, timeUp],
  );

  const toggleFlag = useCallback(
    (questionId: string) => {
      if (!session || timeUp) return;
      const flagged = session.flagged.includes(questionId)
        ? session.flagged.filter((id) => id !== questionId)
        : [...session.flagged, questionId];
      commit({ ...session, flagged });
    },
    [commit, session, timeUp],
  );

  /* Keyboard: A to E (or 1 to 5) pick, arrows move, F flags. */
  useEffect(() => {
    if (stage !== "exam" || !session) return;
    const q = questions[session.index];
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      const target = event.target as Element | null;
      if (
        target?.closest(
          "input, textarea, select, dialog, [contenteditable=true]",
        )
      )
        return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(session.index - 1);
      } else if (event.key.toLowerCase() === "f") {
        toggleFlag(q.id);
      } else if (isChoice(q)) {
        const key = event.key.toUpperCase();
        const at = /^[1-9]$/.test(key) ? Number(key) - 1 : LETTERS.indexOf(key);
        const option = at >= 0 ? q.options[at] : undefined;
        if (option) {
          event.preventDefault();
          pick(q, option.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // `next` closes over the same session; listing it would re-bind every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, session, questions, goTo, pick, toggleFlag]);

  /* ── Screens ────────────────────────────────────────────────────────── */

  if (stage === "report" && result) {
    return (
      <ExamReport
        backHref={backHref}
        exercise={exercise}
        onRetake={() => begin(result.variantId)}
        questions={variantFor(result.variantId).questions}
        result={result}
        reviewHref={`/learn/${exercise.courseSlug}/review`}
        room={room}
        variantTitle={
          variants.length > 1 ? variantFor(result.variantId).title : undefined
        }
      />
    );
  }

  if (stage === "brief" || !session) {
    return (
      <Briefing
        attempts={attempts}
        backHref={backHref}
        chosenVariant={chosenVariant}
        courseTitle={courseTitle}
        exercise={exercise}
        hydrated={hydrated}
        onBegin={begin}
        onChooseVariant={setChosenVariant}
        onDiscard={discard}
        onFinishExpired={(saved) => finish(saved, true)}
        onOpenReport={(saved) => {
          setResult(saved);
          setStage("report");
          window.scrollTo({ top: 0 });
        }}
        onResume={resume}
        room={room}
        storedResult={storedResult}
        storedSession={storedSession}
        variants={variants}
      />
    );
  }

  const index = Math.min(session.index, questions.length - 1);
  const question = questions[index];
  const answeredCount = questions.filter((q) =>
    answerIsReady(q, session.answers[q.id]),
  ).length;
  const unanswered = questions.length - answeredCount;
  const flaggedSet = new Set(session.flagged);
  const tone = remaining <= 60 ? "critical" : remaining <= 300 ? "low" : "calm";

  return (
    <div className="er" data-stage={stage}>
      <div className="er-head">
        <header className="er-top">
          <div className="er-top__id">
            <span className="er-top__exam">{room.examName}</span>
            <span className="er-top__set">{exercise.title}</span>
          </div>
          <div className="er-top__meta">
            <div
              className="er-clock"
              data-tone={tone}
              role="timer"
              aria-live="off"
            >
              <ClockIcon className="er-clock__icon" />
              <span className="er-clock__label">Time remaining</span>
              <span className="er-clock__time">{formatClock(remaining)}</span>
            </div>
            <div className="er-count">
              {stage === "review" ? (
                <span>Review</span>
              ) : (
                <>
                  <b>{index + 1}</b>
                  <span> of {questions.length}</span>
                </>
              )}
            </div>
            <Link
              className="er-top__exit"
              href={backHref}
              title="Your answers and the clock are saved. The clock keeps running."
            >
              Save and exit
            </Link>
          </div>
        </header>

        <div className="er-track" aria-hidden="true">
          {questions.map((q, i) => (
            <span
              key={q.id}
              data-answered={
                answerIsReady(q, session.answers[q.id]) ? "" : undefined
              }
              data-flagged={flaggedSet.has(q.id) ? "" : undefined}
              data-current={stage === "exam" && i === index ? "" : undefined}
            />
          ))}
        </div>
      </div>

      {stage === "exam" ? (
        <main className="er-body">
          <div className="er-bar">
            <p className="er-bar__q" ref={headingRef} tabIndex={-1}>
              Question {index + 1}
            </p>
            <button
              type="button"
              className="er-flag"
              aria-pressed={flaggedSet.has(question.id)}
              onClick={() => toggleFlag(question.id)}
            >
              <FlagIcon className="er-flag__icon" />
              {flaggedSet.has(question.id)
                ? "Flagged for review"
                : "Flag for review"}
            </button>
          </div>

          <div className="er-stage" key={question.id} data-dir={dir}>
            {isChoice(question) ? (
              <ChoiceView
                answer={session.answers[question.id]}
                limitNote={limitNote}
                onPick={(optionId) => pick(question, optionId)}
                onRuleOut={(optionId) => ruleOut(question, optionId)}
                question={question}
                ruledOut={session.ruledOut[question.id] ?? []}
              />
            ) : (
              <div className="er-legacy">
                <ExerciseQuestionCard
                  answer={session.answers[question.id]}
                  current
                  flagged={flaggedSet.has(question.id)}
                  index={index}
                  onAnswerChange={(answer) => setAnswer(question.id, answer)}
                  onToggleFlag={() => toggleFlag(question.id)}
                  question={question}
                  showFeedback={false}
                  total={questions.length}
                />
              </div>
            )}
          </div>
        </main>
      ) : (
        <ReviewScreen
          answers={session.answers}
          filter={filter}
          flagged={flaggedSet}
          onFilter={setFilter}
          onOpen={goTo}
          questions={questions}
          unanswered={unanswered}
        />
      )}

      <footer className="er-foot">
        <div className="er-foot__inner">
          {stage === "exam" ? (
            <>
              <button
                type="button"
                className="er-btn"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <ArrowLeftIcon className="er-btn__icon" />
                <span className="er-hide-sm">Previous</span>
              </button>
              <button
                type="button"
                className="er-btn er-btn--quiet"
                onClick={openReview}
              >
                <GridIcon />
                <span>
                  Review screen
                  <span className="er-btn__meta">
                    {answeredCount}/{questions.length} answered
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="er-btn er-btn--primary"
                onClick={next}
              >
                {index === questions.length - 1 ? "Go to review" : "Next"}
                <ArrowRightIcon className="er-btn__icon" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="er-btn"
                onClick={() => goTo(index)}
              >
                <ArrowLeftIcon className="er-btn__icon" />
                Back to question {index + 1}
              </button>
              <span className="er-foot__hint">
                Ending the exam locks your answers and opens the score report.
              </span>
              <button
                type="button"
                className="er-btn er-btn--end"
                onClick={() => setConfirmEnd(true)}
              >
                End exam
              </button>
            </>
          )}
        </div>
        {stage === "exam" && (
          <p className="er-keys" aria-hidden="true">
            <kbd>A</kbd> to <kbd>E</kbd> choose · <kbd>←</kbd> <kbd>→</kbd> move
            · <kbd>F</kbd> flag
          </p>
        )}
      </footer>

      <dialog
        ref={endDialog}
        className="er-dialog"
        aria-labelledby="er-end-title"
        onClose={() => setConfirmEnd(false)}
      >
        <p className="er-dialog__eyebrow">End exam</p>
        <h2 id="er-end-title" className="er-dialog__title">
          {unanswered > 0
            ? "Some questions are still unanswered"
            : "Ready to end the exam?"}
        </h2>
        <p className="er-dialog__body">
          {unanswered > 0
            ? `${unanswered} ${unanswered === 1 ? "question is" : "questions are"} unanswered and will count as wrong. A guess costs nothing, so answer every one before you end.`
            : "Every question has an answer."}
          {session.flagged.length > 0 &&
            ` You flagged ${session.flagged.length} ${session.flagged.length === 1 ? "question" : "questions"} to look at again.`}{" "}
          After this, answers can&apos;t change.
        </p>
        <div className="er-dialog__actions">
          <button
            type="button"
            className="er-btn"
            onClick={() => setConfirmEnd(false)}
          >
            Keep working
          </button>
          <button
            type="button"
            className="er-btn er-btn--end"
            onClick={() => finish(session, false)}
          >
            End exam
          </button>
        </div>
      </dialog>

      <dialog
        ref={timeDialog}
        className="er-dialog"
        aria-labelledby="er-time-title"
        onCancel={(event) => event.preventDefault()}
      >
        <p className="er-dialog__eyebrow">Time</p>
        <h2 id="er-time-title" className="er-dialog__title">
          Time is up
        </h2>
        <p className="er-dialog__body">
          The exam has ended, as it would in the test center. Questions you
          didn&apos;t answer count as wrong.
        </p>
        <div className="er-dialog__actions">
          <button
            type="button"
            className="er-btn er-btn--primary"
            onClick={() => finish(session, true)}
          >
            See the score report
          </button>
        </div>
      </dialog>
    </div>
  );
}

/* ── One choice question ────────────────────────────────────────────────── */

function ChoiceView({
  answer,
  limitNote,
  onPick,
  onRuleOut,
  question,
  ruledOut,
}: {
  answer: ExerciseAnswer | undefined;
  limitNote: number;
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
      <p className="er-q__stem" id={stemId}>
        {question.prompt}
      </p>
      {multi && (
        <p
          className="er-q__need"
          data-full={picked.length === need ? "" : undefined}
          data-warn={limitNote > 0 ? "" : undefined}
          key={limitNote}
        >
          {limitNote > 0
            ? `You can select only ${COUNT_WORDS[need]}. Clear one first.`
            : `Select ${COUNT_WORDS[need]}. ${picked.length} of ${need} selected.`}
        </p>
      )}
      <div
        className="er-opts"
        role={multi ? "group" : "radiogroup"}
        aria-labelledby={stemId}
        data-kind={multi ? "multi" : "single"}
      >
        {question.options.map((option, i) => {
          const isPicked = picked.includes(option.id);
          const isRuled = ruledOut.includes(option.id);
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
                <span className="er-opt__key" aria-hidden="true">
                  {LETTERS[i]}
                </span>
                <span className="er-opt__text">
                  <span className="er-sr">{LETTERS[i]}. </span>
                  {option.text}
                </span>
              </button>
              <button
                type="button"
                className="er-opt__rule"
                aria-pressed={isRuled}
                aria-label={
                  isRuled
                    ? `Bring back option ${LETTERS[i]}`
                    : `Rule out option ${LETTERS[i]}`
                }
                title={
                  isRuled ? "Bring this option back" : "Rule out this option"
                }
                onClick={() => onRuleOut(option.id)}
              >
                <StrikeIcon />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ── The review screen ──────────────────────────────────────────────────── */

function ReviewScreen({
  answers,
  filter,
  flagged,
  onFilter,
  onOpen,
  questions,
  unanswered,
}: {
  answers: ExamSession["answers"];
  filter: ReviewFilter;
  flagged: Set<string>;
  onFilter: (filter: ReviewFilter) => void;
  onOpen: (index: number) => void;
  questions: ExerciseQuestion[];
  unanswered: number;
}) {
  const answered = questions.length - unanswered;
  const tabs: Array<[ReviewFilter, string, number]> = [
    ["all", "All", questions.length],
    ["unanswered", "Unanswered", unanswered],
    ["flagged", "Flagged", flagged.size],
  ];

  return (
    <main className="er-body er-review">
      <div className="er-review__head">
        <h1 className="er-review__title">Review your answers</h1>
        <p className="er-review__lead">
          Open any question to check or change it. The clock is still running.
        </p>
      </div>

      <dl className="er-stats">
        <div>
          <dt>Answered</dt>
          <dd>{answered}</dd>
        </div>
        <div data-warn={unanswered > 0 ? "" : undefined}>
          <dt>Unanswered</dt>
          <dd>{unanswered}</dd>
        </div>
        <div>
          <dt>Flagged</dt>
          <dd>{flagged.size}</dd>
        </div>
      </dl>

      <div className="er-filters" role="group" aria-label="Show">
        {tabs.map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            disabled={count === 0 && key !== "all"}
            onClick={() => onFilter(key)}
          >
            {label} <span>{count}</span>
          </button>
        ))}
      </div>

      <ol className="er-grid">
        {questions.map((q, i) => {
          const isAnswered = answerIsReady(q, answers[q.id]);
          const isFlagged = flagged.has(q.id);
          if (filter === "unanswered" && isAnswered) return null;
          if (filter === "flagged" && !isFlagged) return null;
          return (
            <li key={q.id} style={{ "--i": i } as React.CSSProperties}>
              <button
                type="button"
                className="er-tile"
                data-answered={isAnswered ? "" : undefined}
                data-flagged={isFlagged ? "" : undefined}
                onClick={() => onOpen(i)}
              >
                <span className="er-tile__top">
                  <span className="er-tile__n">{i + 1}</span>
                  <span className="er-tile__status">
                    {isAnswered ? "Answered" : "Unanswered"}
                  </span>
                  {isFlagged && (
                    <FlagIcon className="er-tile__flag" aria-label="Flagged" />
                  )}
                </span>
                <span className="er-tile__stem">{excerpt(q)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}

/* ── The briefing ───────────────────────────────────────────────────────── */

function Briefing({
  attempts,
  backHref,
  chosenVariant,
  courseTitle,
  exercise,
  hydrated,
  onBegin,
  onChooseVariant,
  onDiscard,
  onFinishExpired,
  onOpenReport,
  onResume,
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
  onBegin: (variantId: string) => void;
  onChooseVariant: (id: string) => void;
  onDiscard: () => void;
  onFinishExpired: (saved: ExamSession) => void;
  onOpenReport: (saved: ExamResult) => void;
  onResume: (saved: ExamSession) => void;
  room: ExamRoomConfig;
  storedResult: ExamResult | null;
  storedSession: ExamSession | null;
  variants: ReturnType<typeof examVariants>;
}) {
  const variant = variants.find((v) => v.id === chosenVariant) ?? variants[0];
  const minutes = limitMinutes(exercise, variant, room);
  const hasMulti = variant.questions.some((q) => q.type === "multi-choice");
  const hasOther = variant.questions.some((q) => !isChoice(q));
  const format = hasOther
    ? "Mixed question types"
    : hasMulti
      ? "Multiple choice and multiple response"
      : "Multiple choice";
  const paceSeconds = room.pace
    ? Math.round((room.pace.minutes * 60) / room.pace.questions)
    : null;
  // Read once per render; the briefing re-renders when storage changes.
  const [openedAt] = useState(() => Date.now());
  const saved =
    storedSession && variants.some((v) => v.id === storedSession.variantId)
      ? storedSession
      : null;
  const savedLeft = saved ? Math.ceil((saved.deadline - openedAt) / 1000) : 0;
  const savedAnswered = saved
    ? (variants.find((v) => v.id === saved.variantId)?.questions ?? []).filter(
        (q) => answerIsReady(q, saved.answers[q.id]),
      ).length
    : 0;

  const rules: Array<[ReactNode, string]> = [
    [
      <ClockIcon key="c" />,
      `The clock starts when you press Begin and can't be paused. Leaving the page saves your answers, but the clock keeps running, as it would in a test center.`,
    ],
    [
      <EyeOffIcon key="e" />,
      "No answers and no explanations until you end the exam, exactly like the real one.",
    ],
    [
      <FlagIcon key="f" />,
      "Flag any question you want to come back to. The review screen lists every question with its status.",
    ],
    [
      <StrikeIcon key="s" />,
      "Rule out options you are sure are wrong, so the ones left are easier to compare. It's the elimination habit lesson 00 teaches.",
    ],
    [
      <CheckBoxIcon key="b" />,
      hasMulti
        ? "Multiple response questions say how many to select. You need every correct option; there is no partial credit."
        : "Each question has exactly one correct answer.",
    ],
    [
      <BlankIcon key="u" />,
      "An unanswered question counts as wrong and a wrong answer costs nothing extra, so answer every question.",
    ],
  ];

  return (
    <div className="er-brief-wrap">
      <nav className="er-brief__nav">
        <Link href={backHref} className="er-brief__back">
          <ArrowLeftIcon className="er-btn__icon" />
          {courseTitle}
        </Link>
      </nav>

      <main className="er-brief">
        <section className="er-brief__card">
          <p className="er-eyebrow">Exam simulation · {room.examName}</p>
          <h1 className="er-brief__title">{exercise.title}</h1>
          <p className="er-brief__lead">{exercise.description}</p>

          <dl className="er-facts">
            <div>
              <dt>Questions</dt>
              <dd>{variant.questions.length}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{minutes} min</dd>
            </div>
            <div>
              <dt>To pass</dt>
              <dd>{exercise.passingScorePercent}%</dd>
            </div>
            <div className="er-facts__wide">
              <dt>Format</dt>
              <dd>{format}</dd>
            </div>
          </dl>

          {paceSeconds && room.pace && (
            <p className="er-pace">
              <span className="er-pace__dot" aria-hidden="true" />
              The same pace as the real exam: {room.pace.questions} questions in{" "}
              {room.pace.minutes} minutes, about {paceSeconds} seconds a
              question.
            </p>
          )}

          <h2 className="er-brief__h">How it works</h2>
          <ul className="er-rules">
            {rules.map(([icon, text]) => (
              <li key={text}>
                <span className="er-rules__icon" aria-hidden="true">
                  {icon}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>

          {variants.length > 1 && !saved && (
            <div
              className="er-sets"
              role="radiogroup"
              aria-label="Question set"
            >
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={v.id === variant.id}
                  onClick={() => onChooseVariant(v.id)}
                >
                  <b>{v.title}</b>
                  <span>{v.questions.length} questions</span>
                </button>
              ))}
            </div>
          )}

          <div className="er-brief__actions">
            {hydrated && saved && savedLeft > 0 ? (
              <>
                <button
                  type="button"
                  className="er-btn er-btn--primary er-btn--big"
                  onClick={() => onResume(saved)}
                >
                  Resume exam
                  <span className="er-btn__meta">
                    {formatClock(savedLeft)} left · {savedAnswered} answered
                  </span>
                </button>
                <button
                  type="button"
                  className="er-btn er-btn--quiet"
                  onClick={onDiscard}
                >
                  Discard it and start over
                </button>
              </>
            ) : hydrated && saved ? (
              <>
                <button
                  type="button"
                  className="er-btn er-btn--primary er-btn--big"
                  onClick={() => onFinishExpired(saved)}
                >
                  Your last exam ran out of time. See its report
                </button>
                <button
                  type="button"
                  className="er-btn er-btn--quiet"
                  onClick={onDiscard}
                >
                  Discard it
                </button>
              </>
            ) : (
              <button
                type="button"
                className="er-btn er-btn--primary er-btn--big"
                onClick={() => onBegin(variant.id)}
              >
                Begin exam
                <ArrowRightIcon className="er-btn__icon" />
              </button>
            )}
          </div>
        </section>

        <aside className="er-brief__side">
          {hydrated && storedResult && (
            <section className="er-side">
              <p className="er-side__label">Last result</p>
              <LastResult
                exercise={exercise}
                result={storedResult}
                variants={variants}
              />
              <button
                type="button"
                className="er-btn er-btn--quiet er-btn--block"
                onClick={() => onOpenReport(storedResult)}
              >
                Open the score report
              </button>
            </section>
          )}

          <section className="er-side">
            <p className="er-side__label">Your attempts</p>
            {hydrated && attempts.length > 0 ? (
              <ol className="er-attempts">
                {attempts.slice(0, 5).map((attempt) => (
                  <li key={attempt.id}>
                    <span className="er-attempts__when">
                      {new Date(attempt.completedAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span
                      className="er-attempts__score"
                      data-pass={attempt.passed ? "" : undefined}
                    >
                      {attempt.scorePercent}%
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="er-side__empty">
                None yet. Results stay in this browser only.
              </p>
            )}
          </section>

          {exercise.sourceBasis && exercise.sourceBasis.length > 0 && (
            <section className="er-side">
              <p className="er-side__label">Written against</p>
              <ul className="er-side__list">
                {exercise.sourceBasis.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </main>
    </div>
  );
}

function LastResult({
  exercise,
  result,
  variants,
}: {
  exercise: LessonExercise;
  result: ExamResult;
  variants: ReturnType<typeof examVariants>;
}) {
  const variant =
    variants.find((v) => v.id === result.variantId) ?? variants[0];
  const score = scoreExercise(
    { ...exercise, questions: variant.questions },
    result.answers,
  );
  const passed = score.percent >= exercise.passingScorePercent;
  return (
    <p className="er-last" data-pass={passed ? "" : undefined}>
      <b>{score.percent}%</b>
      <span>
        {passed ? "Pass" : "Not yet"} · {score.correctCount} of{" "}
        {variant.questions.length} correct
      </span>
    </p>
  );
}

/* ── Small icons only the exam room uses ────────────────────────────────── */

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="er-icon"
    >
      {children}
    </svg>
  );
}

function GridIcon() {
  return (
    <Svg>
      <rect x="4" y="4" width="6" height="6" rx="1.2" />
      <rect x="14" y="4" width="6" height="6" rx="1.2" />
      <rect x="4" y="14" width="6" height="6" rx="1.2" />
      <rect x="14" y="14" width="6" height="6" rx="1.2" />
    </Svg>
  );
}

function StrikeIcon() {
  return (
    <Svg>
      <path d="M5 12h14" />
      <path d="M8 7.5c.6-1.6 2.2-2.5 4.2-2.5 2.3 0 3.8 1.1 3.8 2.6" />
      <path d="M16 16.4c-.6 1.6-2.2 2.6-4.3 2.6-2.4 0-4-1.2-4-2.9" />
    </Svg>
  );
}

function EyeOffIcon() {
  return (
    <Svg>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c5 0 8.5 4.3 9.5 7-.4 1-1.2 2.4-2.5 3.7" />
      <path d="M6.2 6.6C4.3 7.9 3 9.8 2.5 12c1 2.7 4.5 7 9.5 7 1.7 0 3.2-.5 4.5-1.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Svg>
  );
}

function CheckBoxIcon() {
  return (
    <Svg>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </Svg>
  );
}

function BlankIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="8" strokeDasharray="3 3" />
      <path d="M12 8v4.5" />
      <path d="M12 15.5v.01" />
    </Svg>
  );
}
