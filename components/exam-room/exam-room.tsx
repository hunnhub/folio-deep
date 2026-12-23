"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ExamRoomConfig, ExerciseAnswer, LessonExercise } from "@/lib/exercise-types";
import { ArrowLeftIcon, ArrowRightIcon, FlagIcon } from "@/components/learn-icons";
import { ExerciseQuestionCard } from "@/components/exercises/exercise-question-card";
import {
  answerIsReady,
  scoreExercise,
  scoreQuestion,
} from "@/components/exercises/exercise-utils";
import { useExerciseAttempts } from "@/components/exercises/use-exercise-attempts";
import { recordExamAnswers, recordMisses } from "@/components/review/study-store";
import { examQuestionId } from "@/lib/question-ids";
import { BoardIcon, ExitIcon, FullscreenIcon, TextSizeIcon } from "./exam-icons";
import {
  ChoiceView,
  isChoice,
  isComplete,
  needed,
  selectedIds,
  type ChoiceQuestion,
} from "./exam-question";
import { ExamReport } from "./exam-report";
import { DisplayPanel, GuessScreen, ReadyScreen, ReviewScreen } from "./exam-screens";
import { ExamStart } from "./exam-start";
import {
  LETTERS,
  domainOf,
  examVariants,
  formatClock,
  formatSpan,
  isResult,
  isSession,
  limitMinutes,
  paceCheckpoints,
  removeStored,
  resultKey,
  sessionKey,
  useExamPrefs,
  useStored,
  writeStored,
  type ExamResult,
  type ExamSession,
} from "./exam-store";
import { Whiteboard } from "./exam-whiteboard";
import { enterFullscreen, leaveFullscreen, useFullscreen } from "./use-fullscreen";

/**
 * The exam room: every practice set in a course with an `examRoom` config
 * runs like the real test. The exam fills the screen, laid out like the
 * software in a test center: the exam, the clock, the question number and the
 * flag at the top, the way forward and back at the bottom left, and nothing
 * else but the question. There are no answers before the end.
 *
 * A full-length mock has two more screens, as the real exam does: one before
 * the clock starts, and one between the last question and the result.
 */

type Stage = "start" | "ready" | "exam" | "review" | "guess" | "report";

/** A walk through some of the questions, started from the review screen. */
type Group = { name: string; indexes: number[] };

const LOW_SECONDS = 300;
const NOTICE_MS = 14_000;
const REFUSED = "The browser refused full screen. Try F11 instead.";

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
  const [prefs, setPrefs] = useExamPrefs();
  const fullscreen = useFullscreen();
  const { attempts, hydrated, recordAttempt } = useExerciseAttempts(
    exercise.courseSlug,
    exercise.lessonSlug
  );

  const [stage, setStage] = useState<Stage>("start");
  const [session, setSession] = useState<ExamSession | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [chosenVariant, setChosenVariant] = useState(variants[0].id);
  const [now, setNow] = useState(0);
  const [group, setGroup] = useState<Group | null>(null);
  const [ask, setAsk] = useState<"end" | "leave" | null>(null);
  const [limitNote, setLimitNote] = useState(0);
  const [boardOpen, setBoardOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [clockHidden, setClockHidden] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const main = useRef<HTMLElement>(null);
  const displayMenu = useRef<HTMLDivElement>(null);
  /** The latest session, for the clock and the window's own events. */
  const live = useRef<{ session: ExamSession | null; stage: Stage }>({ session: null, stage });
  /** Since when the current question has been on the screen. */
  const shownSince = useRef<number | null>(null);
  const hiddenSince = useRef<number | null>(null);
  const lastLeft = useRef<number | null>(null);
  const noticeTimer = useRef(0);

  const variantFor = useCallback(
    (id: string) => variants.find((v) => v.id === id) ?? variants[0],
    [variants]
  );
  const activeVariant = variantFor(session?.variantId ?? result?.variantId ?? chosenVariant);
  const questions = activeVariant.questions;
  const limit = limitMinutes(exercise, activeVariant, room);
  const checkpoints = useMemo(
    () => paceCheckpoints(limit, questions.length),
    [limit, questions.length]
  );
  const inExam = (stage === "exam" || stage === "review") && session !== null;
  const remaining =
    session && now ? Math.max(0, Math.ceil((session.deadline - now) / 1000)) : limit * 60;
  const timeUp = inExam && now > 0 && session !== null && now >= session.deadline;

  useLayoutEffect(() => {
    live.current = { session, stage };
  });

  const commit = useCallback(
    (next: ExamSession) => {
      setSession(next);
      writeStored(sKey, next);
    },
    [sKey]
  );

  const say = useCallback((text: string) => {
    window.clearTimeout(noticeTimer.current);
    setNotice(text);
    noticeTimer.current = window.setTimeout(() => setNotice(null), NOTICE_MS);
  }, []);

  const fillScreen = useCallback(async () => {
    if (!(await enterFullscreen())) say(REFUSED);
  }, [say]);

  /** Adds the time since the question came up, and stops counting. */
  const addTime = useCallback(
    (s: ExamSession): ExamSession => {
      const since = shownSince.current;
      const q = questions[s.index];
      shownSince.current = null;
      if (since === null || !q) return s;
      const until = Math.max(since, Math.min(Date.now(), s.deadline));
      const spent = (s.spent?.[q.id] ?? 0) + until - since;
      return { ...s, spent: { ...s.spent, [q.id]: spent } };
    },
    [questions]
  );

  /** What leaving a question records: its time, and its first answer. */
  const leaveQuestion = useCallback(
    (s: ExamSession): ExamSession => {
      const timed = addTime(s);
      const q = questions[s.index];
      const answer = q && s.answers[q.id];
      if (!q || !answer || s.first?.[q.id] || !answerIsReady(q, answer)) return timed;
      return { ...timed, first: { ...s.first, [q.id]: answer } };
    },
    [addTime, questions]
  );

  /* ── The clock and the window ──────────────────────────────────────── */

  useEffect(() => {
    if (!inExam) return;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      const s = live.current.session;
      if (!s) return;
      const left = Math.ceil((s.deadline - at) / 1000);
      const before = lastLeft.current;
      lastLeft.current = left;
      if (before === null || left <= 0) return;
      const stop = checkpoints.find((c) => before > c.left && left <= c.left);
      if (stop) {
        const answered = questions.filter((q) => isComplete(q, s.answers[q.id])).length;
        commit({ ...s, pace: [...(s.pace ?? []), { ...stop, answered }] });
        if (prefs.aids) {
          say(`${stop.left / 60} minutes left: ${answered} answered, the plan is ${stop.plan}.`);
        }
      }
      if (limit > 10 && before > LOW_SECONDS && left <= LOW_SECONDS) say("5 minutes left.");
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [checkpoints, commit, inExam, limit, prefs.aids, questions, say]);

  /* Leaving the window: the time away doesn't belong to any question. */
  useEffect(() => {
    if (!inExam) return;
    const onChange = () => {
      const { session: s, stage: at } = live.current;
      if (!s) return;
      if (document.visibilityState === "hidden") {
        hiddenSince.current = Date.now();
        commit(addTime(s));
        return;
      }
      if (at === "exam") shownSince.current = Date.now();
      const since = hiddenSince.current;
      hiddenSince.current = null;
      if (since === null) return;
      const seconds = Math.max(1, Math.round((Date.now() - since) / 1000));
      commit({
        ...s,
        away: {
          count: (s.away?.count ?? 0) + 1,
          seconds: (s.away?.seconds ?? 0) + seconds,
        },
      });
      say(`You were away for ${formatSpan(seconds)}. The clock kept running.`);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [addTime, commit, inExam, say]);

  /* Keep the display awake: reading a long question touches no key. */
  useEffect(() => {
    if (!inExam || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const request = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((next) => {
          if (over) void next.release();
          else lock = next;
        })
        .catch(() => {
          // Refused, for example on a low battery: the exam runs all the same.
        });
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      over = true;
      void lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, [inExam]);

  /* The site's search opens on "/" and Ctrl+K. Not in an exam. */
  useEffect(() => {
    if (stage === "start" || stage === "report") return;
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as Element | null)?.closest?.("input, textarea");
      const search =
        (event.key === "/" && !typing) ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k");
      if (!search) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [stage]);

  /* Going anywhere else on the site ends full screen. */
  useEffect(
    () => () => {
      window.clearTimeout(noticeTimer.current);
      leaveFullscreen();
    },
    []
  );

  /* The text and colors panel closes on a click outside it, or Escape. */
  useEffect(() => {
    if (!displayOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!displayMenu.current?.contains(event.target as Node)) setDisplayOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDisplayOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [displayOpen]);

  /* ── Beginning and ending ──────────────────────────────────────────── */

  const isFull = (count: number) => count >= (room.pace?.questions ?? 50);

  function show(next: Stage) {
    setStage(next);
    setLimitNote(0);
    window.scrollTo({ top: 0 });
    main.current?.scrollTo({ top: 0 });
  }

  function start(variantId: string) {
    setResult(null);
    setChosenVariant(variantId);
    if (isFull(variantFor(variantId).questions.length)) {
      fillScreen();
      show("ready");
    } else {
      begin(variantId);
    }
  }

  function open(next: ExamSession) {
    const at = Date.now();
    setResult(null);
    setGroup(null);
    setBoardOpen(false);
    setNotice(null);
    setNow(at);
    lastLeft.current = null;
    hiddenSince.current = null;
    shownSince.current = at;
    commit(next);
    show("exam");
  }

  function begin(variantId: string) {
    fillScreen();
    const variant = variantFor(variantId);
    const startedAt = Date.now();
    open({
      v: 1,
      variantId: variant.id,
      startedAt,
      deadline: startedAt + limitMinutes(exercise, variant, room) * 60_000,
      index: 0,
      answers: {},
      flagged: [],
      ruledOut: {},
      spent: {},
      first: {},
      away: { count: 0, seconds: 0 },
    });
  }

  function resume(saved: ExamSession) {
    fillScreen();
    open(saved);
  }

  function finish(from: ExamSession, timedOut: boolean) {
    const variant = variantFor(from.variantId);
    const last = stage === "exam" ? leaveQuestion(from) : from;
    const finishedAt = Math.min(Date.now(), from.deadline);
    const limitSeconds = limitMinutes(exercise, variant, room) * 60;
    const usedSeconds = Math.min(
      limitSeconds,
      Math.max(0, Math.round((finishedAt - from.startedAt) / 1000))
    );
    const done: ExamResult = {
      v: 1,
      variantId: variant.id,
      startedAt: from.startedAt,
      finishedAt,
      limitSeconds,
      usedSeconds,
      timedOut,
      answers: last.answers,
      flagged: last.flagged,
      spent: last.spent,
      first: last.first,
      away: last.away,
      pace: last.pace,
    };
    const score = scoreExercise({ ...exercise, questions: variant.questions }, from.answers);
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
    const marked = variant.questions
      .filter((q) => answerIsReady(q, from.answers[q.id]))
      .map((q) => ({
        q,
        id: examQuestionId(exercise.lessonSlug, variant.id, q.id),
        ok: scoreQuestion(q, from.answers[q.id]).correct,
      }));
    recordExamAnswers(
      exercise.courseSlug,
      marked.map(({ q, id, ok }) => ({ id, lesson: exercise.lessonSlug, ...domainOf(q), ok }))
    );
    recordMisses(
      exercise.courseSlug,
      marked
        .filter((m) => !m.ok)
        .map((m) => ({ id: m.id, lesson: exercise.lessonSlug, from: "exam" as const }))
    );
    writeStored(rKey, done);
    removeStored(sKey);
    setAsk(null);
    setSession(null);
    setResult(done);
    if (stage !== "start" && isFull(variant.questions.length)) show("guess");
    else openReport(done);
  }

  function openReport(done: ExamResult) {
    leaveFullscreen();
    setResult(done);
    show("report");
  }

  function guess(range?: [number, number]) {
    if (!result) return;
    const done = range ? { ...result, guess: range } : result;
    if (range) writeStored(rKey, done);
    openReport(done);
  }

  /* ── Moving around ─────────────────────────────────────────────────── */

  const goTo = useCallback(
    (index: number) => {
      if (!session || timeUp) return;
      const to = Math.max(0, Math.min(index, questions.length - 1));
      const next = stage === "exam" ? leaveQuestion(session) : session;
      shownSince.current = Date.now();
      commit({ ...next, index: to });
      setStage("exam");
      setLimitNote(0);
    },
    [commit, leaveQuestion, questions.length, session, stage, timeUp]
  );

  const openReview = useCallback(() => {
    if (!session || timeUp) return;
    if (stage === "exam") commit(leaveQuestion(session));
    setGroup(null);
    setStage("review");
    setLimitNote(0);
  }, [commit, leaveQuestion, session, stage, timeUp]);

  /** One step forward or back, inside the group being reviewed if there is one. */
  const step = useCallback(
    (by: 1 | -1) => {
      if (!session) return;
      const order = group?.indexes ?? questions.map((_, i) => i);
      const at = order.indexOf(session.index) + by;
      if (at >= order.length) openReview();
      else if (at >= 0) goTo(order[at]);
    },
    [goTo, group, openReview, questions, session]
  );

  function openGroup(name: string, indexes: number[]) {
    if (indexes.length === 0) return;
    setGroup(indexes.length === questions.length ? null : { name, indexes });
    goTo(indexes[0]);
  }

  const index = session ? Math.min(session.index, questions.length - 1) : 0;

  /* A new screen starts at its top, and the arrow and page keys scroll it. */
  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
    if (!document.activeElement?.closest(".er-nav")) main.current?.focus({ preventScroll: true });
  }, [index, stage]);

  /* ── Answering ─────────────────────────────────────────────────────── */

  const setAnswer = useCallback(
    (questionId: string, answer: ExerciseAnswer) => {
      if (!session || timeUp) return;
      commit({ ...session, answers: { ...session.answers, [questionId]: answer } });
    },
    [commit, session, timeUp]
  );

  const pick = useCallback(
    (q: ChoiceQuestion, optionId: string) => {
      if (!session || timeUp) return;
      const ruled = session.ruledOut[q.id] ?? [];
      const ruledOut = ruled.includes(optionId)
        ? { ...session.ruledOut, [q.id]: ruled.filter((id) => id !== optionId) }
        : session.ruledOut;
      const save = (answer: ExerciseAnswer) =>
        commit({ ...session, ruledOut, answers: { ...session.answers, [q.id]: answer } });
      if (q.type === "single-choice") {
        save({ type: "single-choice", optionId });
        return;
      }
      const current = selectedIds(q, session.answers[q.id]);
      const has = current.includes(optionId);
      if (!has && current.length >= needed(q)) {
        setLimitNote((n) => n + 1);
        return;
      }
      setLimitNote(0);
      save({
        type: "multi-choice",
        optionIds: has ? current.filter((id) => id !== optionId) : [...current, optionId],
      });
    },
    [commit, session, timeUp]
  );

  const ruleOut = useCallback(
    (q: ChoiceQuestion, optionId: string) => {
      if (!session || timeUp || !prefs.aids) return;
      const ruled = session.ruledOut[q.id] ?? [];
      const isRuled = ruled.includes(optionId);
      // Crossing out a picked option unpicks it, as it would on paper.
      const picked = selectedIds(q, session.answers[q.id]);
      let answers = session.answers;
      if (!isRuled && picked.includes(optionId)) {
        answers = {
          ...answers,
          [q.id]:
            q.type === "single-choice"
              ? { type: "single-choice" }
              : { type: "multi-choice", optionIds: picked.filter((id) => id !== optionId) },
        };
      }
      commit({
        ...session,
        answers,
        ruledOut: {
          ...session.ruledOut,
          [q.id]: isRuled ? ruled.filter((id) => id !== optionId) : [...ruled, optionId],
        },
      });
    },
    [commit, prefs.aids, session, timeUp]
  );

  const toggleFlag = useCallback(
    (questionId: string) => {
      if (!session || timeUp) return;
      const flagged = session.flagged.includes(questionId)
        ? session.flagged.filter((id) => id !== questionId)
        : [...session.flagged, questionId];
      commit({ ...session, flagged });
    },
    [commit, session, timeUp]
  );

  /* Keyboard: A to E (or 1 to 5) pick, with Shift cross out, arrows move,
     F flags, W opens the whiteboard. */
  useEffect(() => {
    if (stage !== "exam" || !session) return;
    const q = questions[index];
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as Element | null;
      if (target?.closest?.("input, textarea, select, dialog, [contenteditable=true]")) return;
      const key = event.key.toUpperCase();
      if (key === "ARROWRIGHT" || key === "ARROWLEFT") {
        event.preventDefault();
        step(key === "ARROWRIGHT" ? 1 : -1);
      } else if (key === "F") {
        toggleFlag(q.id);
      } else if (key === "W") {
        event.preventDefault();
        setBoardOpen((was) => !was);
      } else if (isChoice(q)) {
        const at = /^[1-9]$/.test(key) ? Number(key) - 1 : LETTERS.indexOf(key);
        const option = at >= 0 ? q.options[at] : undefined;
        if (!option) return;
        event.preventDefault();
        if (event.shiftKey) ruleOut(q, option.id);
        else pick(q, option.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, pick, questions, ruleOut, session, stage, step, toggleFlag]);

  /* ── Screens ────────────────────────────────────────────────────────── */

  const look = {
    "data-scheme": prefs.scheme,
    "data-size": prefs.size || undefined,
  };

  if (stage === "report" && result) {
    return (
      <div className="er-root" {...look}>
        <ExamReport
          backHref={backHref}
          earlier={attempts
            .slice(1)
            .filter((a) => a.variantId === result.variantId)
            .slice(0, 5)
            .map((a) => a.scorePercent)}
          exercise={exercise}
          onRetake={() => start(result.variantId)}
          questions={questions}
          result={result}
          reviewHref={`/learn/${exercise.courseSlug}/review`}
          room={room}
          variantTitle={variants.length > 1 ? activeVariant.title : undefined}
        />
      </div>
    );
  }

  if (stage === "start" || (inExam === false && stage !== "ready" && stage !== "guess")) {
    return (
      <div className="er-root" {...look}>
        <ExamStart
          attempts={attempts}
          backHref={backHref}
          chosenVariant={chosenVariant}
          courseTitle={courseTitle}
          exercise={exercise}
          hydrated={hydrated}
          onChooseVariant={setChosenVariant}
          onDiscard={() => removeStored(sKey)}
          onFinishExpired={(saved) => finish(saved, true)}
          onOpenReport={openReport}
          onPrefs={setPrefs}
          onResume={resume}
          onStart={start}
          prefs={prefs}
          room={room}
          storedResult={storedResult}
          storedSession={storedSession}
          variants={variants}
        />
      </div>
    );
  }

  const question = questions[index];
  const answers = session?.answers ?? {};
  const flagged = new Set(session?.flagged);
  const isFlagged = flagged.has(question.id);
  const incomplete = questions.flatMap((q, i) => (isComplete(q, answers[q.id]) ? [] : [i]));
  const flaggedAt = questions.flatMap((q, i) => (flagged.has(q.id) ? [i] : []));
  const complete = questions.length - incomplete.length;
  const order = group?.indexes ?? questions.map((_, i) => i);
  const place = order.indexOf(index);
  const low = remaining <= LOW_SECONDS;
  const hideTime = clockHidden && !low;

  return (
    <div className="er-root er" {...look} data-stage={stage}>
      <header className="er-bar">
        <p className="er-bar__exam">
          <b>{room.examName}</b>
          <span>{exercise.title}</span>
        </p>
        {stage !== "guess" && (
          <div className="er-bar__meta">
            <button
              type="button"
              className="er-clock"
              data-low={inExam && low ? "" : undefined}
              onClick={() => setClockHidden((was) => !was)}
              title={hideTime ? "Show the time" : "Hide the time"}
            >
              {hideTime ? (
                "Show time"
              ) : (
                <>
                  <span>Time remaining</span> <b role="timer">{formatClock(remaining)}</b>
                </>
              )}
            </button>
            <p className="er-bar__count" aria-live="polite">
              {stage === "exam"
                ? `Question ${index + 1} of ${questions.length}`
                : stage === "review"
                  ? "Review screen"
                  : `${questions.length} questions`}
            </p>
          </div>
        )}
      </header>

      {inExam && (
        <div className="er-tools">
          <Tool
            icon={<BoardIcon />}
            label="Whiteboard"
            pressed={boardOpen}
            onClick={() => setBoardOpen((was) => !was)}
          />
          <div className="er-tools__menu" ref={displayMenu}>
            <Tool
              icon={<TextSizeIcon />}
              label="Text and colors"
              pressed={displayOpen}
              onClick={() => setDisplayOpen((was) => !was)}
            />
            {displayOpen && <DisplayPanel onChange={setPrefs} prefs={prefs} />}
          </div>
          {fullscreen.supported && !fullscreen.active && (
            <Tool icon={<FullscreenIcon />} label="Full screen" onClick={fillScreen} />
          )}
          <Tool icon={<ExitIcon />} label="Leave" onClick={() => setAsk("leave")} />
          <p className="er-tools__notice" role="status">
            {notice === REFUSED && fullscreen.active ? null : notice}
          </p>
          {stage === "exam" && (
            <button
              type="button"
              className="er-tool er-flag"
              aria-pressed={isFlagged}
              onClick={() => toggleFlag(question.id)}
            >
              <FlagIcon className="er-icon" />
              <span>{isFlagged ? "Flagged for review" : "Flag for review"}</span>
            </button>
          )}
        </div>
      )}

      <div className="er-work">
        <main
          ref={main}
          className="er-main"
          tabIndex={-1}
          aria-label={stage === "exam" ? `Question ${index + 1}` : undefined}
        >
          {stage === "ready" && (
            <ReadyScreen aids={prefs.aids} count={questions.length} minutes={limit} room={room} />
          )}
          {stage === "guess" && <GuessScreen onGuess={guess} timedOut={result?.timedOut ?? false} />}
          {stage === "review" && (
            <ReviewScreen
              answers={answers}
              flagged={flagged}
              onOpen={(i) => {
                setGroup(null);
                goTo(i);
              }}
              questions={questions}
            />
          )}
          {stage === "exam" && session && (
            <div className="er-page" key={question.id}>
              {isChoice(question) ? (
                <ChoiceView
                  aids={prefs.aids}
                  answer={answers[question.id]}
                  limitNote={limitNote}
                  marks={session.marks?.[question.id] ?? []}
                  onMarks={(marks) =>
                    commit({ ...session, marks: { ...session.marks, [question.id]: marks } })
                  }
                  onPick={(optionId) => pick(question, optionId)}
                  onRuleOut={(optionId) => ruleOut(question, optionId)}
                  question={question}
                  ruledOut={session.ruledOut[question.id] ?? []}
                />
              ) : (
                <div className="er-legacy">
                  <ExerciseQuestionCard
                    answer={answers[question.id]}
                    current
                    flagged={isFlagged}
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
          )}
        </main>
        {inExam && session && boardOpen && (
          <Whiteboard
            board={session.board}
            onChange={(board) => commit({ ...session, board })}
            onClose={() => setBoardOpen(false)}
          />
        )}
      </div>

      {stage === "ready" && (
        <footer className="er-nav">
          <button
            type="button"
            className="er-btn"
            onClick={() => {
              leaveFullscreen();
              show("start");
            }}
          >
            <ArrowLeftIcon className="er-icon" />
            Back
          </button>
          <button
            type="button"
            className="er-btn er-btn--go er-nav__end"
            onClick={() => begin(chosenVariant)}
          >
            Start the clock
            <ArrowRightIcon className="er-icon" />
          </button>
        </footer>
      )}
      {stage === "exam" && (
        <footer className="er-nav">
          <button
            type="button"
            className="er-btn"
            onClick={() => step(-1)}
            disabled={place <= 0}
          >
            <ArrowLeftIcon className="er-icon" />
            Previous
          </button>
          <button type="button" className="er-btn er-btn--go" onClick={() => step(1)}>
            Next
            <ArrowRightIcon className="er-icon" />
          </button>
          {group && (
            <p className="er-nav__group">
              Reviewing {group.name}: {place + 1} of {order.length}
            </p>
          )}
          <button type="button" className="er-btn er-btn--plain er-nav__end" onClick={openReview}>
            Review screen
            <span className="er-nav__count">
              {complete} of {questions.length} complete
            </span>
          </button>
        </footer>
      )}
      {stage === "review" && (
        <footer className="er-nav er-nav--review">
          <button
            type="button"
            className="er-btn"
            onClick={() => openGroup("all", questions.map((_, i) => i))}
          >
            Review all
          </button>
          <button
            type="button"
            className="er-btn"
            disabled={incomplete.length === 0}
            onClick={() => openGroup("incomplete", incomplete)}
          >
            Review incomplete ({incomplete.length})
          </button>
          <button
            type="button"
            className="er-btn"
            disabled={flaggedAt.length === 0}
            onClick={() => openGroup("flagged", flaggedAt)}
          >
            Review flagged ({flaggedAt.length})
          </button>
          <button
            type="button"
            className="er-btn er-btn--go er-nav__end"
            onClick={() => setAsk("end")}
          >
            End review
          </button>
        </footer>
      )}

      {session && (
        <>
          <Ask open={ask === "end" && !timeUp} title="End the exam?" onClose={() => setAsk(null)}>
            <p>
              {incomplete.length > 0
                ? `${incomplete.length} ${incomplete.length === 1 ? "question is" : "questions are"} incomplete and will count as wrong. A guess costs nothing.`
                : "Every question has an answer."}
              {` You have ${formatClock(remaining)} left. `}
              After this, you can&apos;t change an answer.
            </p>
            <div className="er-dialog__actions">
              <button type="button" className="er-btn" onClick={() => setAsk(null)}>
                Go back
              </button>
              <button
                type="button"
                className="er-btn er-btn--primary"
                onClick={() => finish(session, false)}
              >
                End the exam
              </button>
            </div>
          </Ask>
          <Ask
            open={ask === "leave" && !timeUp}
            title="Leave with the clock running?"
            onClose={() => setAsk(null)}
          >
            <p>
              {`You have ${formatClock(remaining)} left, and the clock keeps running while you are away. `}
              Your answers are saved, so you can come back.
            </p>
            <div className="er-dialog__actions">
              <button type="button" className="er-btn" onClick={() => setAsk(null)}>
                Stay
              </button>
              <Link
                href={backHref}
                className="er-btn er-btn--primary"
                onClick={() => commit(stage === "exam" ? addTime(session) : session)}
              >
                Leave
              </Link>
            </div>
          </Ask>
          <Ask open={timeUp} title="Time is up">
            <p>
              The exam has ended, as it would in the test center. Your answers are saved.
              {incomplete.length > 0 &&
                ` ${incomplete.length} incomplete ${incomplete.length === 1 ? "question counts" : "questions count"} as wrong.`}
            </p>
            <div className="er-dialog__actions">
              <button
                type="button"
                className="er-btn er-btn--primary"
                onClick={() => finish(session, true)}
              >
                Continue
              </button>
            </div>
          </Ask>
        </>
      )}
    </div>
  );
}

function Tool({
  icon,
  label,
  onClick,
  pressed,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      className="er-tool"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

/** A native modal dialog, opened from state. Without onClose it can't be dismissed. */
function Ask({
  children,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  onClose?: () => void;
  open: boolean;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="er-dialog"
      aria-label={title}
      onCancel={(event) => {
        if (!onClose) event.preventDefault();
      }}
      onClose={onClose}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
