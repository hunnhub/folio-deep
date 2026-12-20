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
import type { ReviewCard } from "@/lib/review-deck";
import {
  isDue,
  isMature,
  previewIntervals,
  type GradeInterval,
  type ReviewGrade,
  type StoredCard,
} from "@/lib/srs";
import {
  NEW_CARDS_PER_DAY,
  useReviewSchedule,
} from "@/lib/use-review-schedule";
import { canUseSpeechSynthesis, speakGermanText } from "@/lib/german-speech";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  KeyboardIcon,
  LayersIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/learn-icons";
import { GermanCharPad } from "@/components/exercises/german-char-pad";

type Stage = "intro" | "active" | "done";

/** How many times a failed card may return within one sitting before it rests until its next due date. */
const MAX_REQUEUE = 2;

type MatchResult = "correct" | "close" | "incorrect";

const GRADE_LABEL: Record<ReviewGrade, string> = {
  again: "Again",
  hard: "Hard",
  good: "Good",
  easy: "Easy",
};

export function ReviewSession({
  backHref,
  courseSlug,
  courseTitle,
  deck,
}: {
  backHref: string;
  courseSlug: string;
  courseTitle: string;
  deck: ReviewCard[];
}) {
  const { state, hydrated, todayIntroCount, applyGrade } =
    useReviewSchedule(courseSlug);

  const [stage, setStage] = useState<Stage>("intro");
  const [queue, setQueue] = useState<string[]>([]);
  const [position, setPosition] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [missed, setMissed] = useState(0);
  const requeues = useRef<Record<string, number>>({});

  const cardsById = useMemo(
    () => new Map(deck.map((card) => [card.id, card])),
    [deck]
  );

  // Snapshot the queue when the reader chooses to start, so grading a card
  // never reshuffles the run underneath them.
  const startSession = useCallback(() => {
    const now = new Date();
    const dueIds: string[] = [];
    const newIds: string[] = [];

    for (const card of deck) {
      const stored = state.cards[card.id];
      if (stored) {
        if (isDue(stored, now)) dueIds.push(card.id);
      } else {
        newIds.push(card.id);
      }
    }

    // Reviews are shuffled for variety; new words stay in curriculum order so a
    // beginner meets the earliest lessons' vocabulary first.
    const remainingNew = Math.max(0, NEW_CARDS_PER_DAY - todayIntroCount);
    const nextQueue = [
      ...shuffle(dueIds),
      ...newIds.slice(0, remainingNew),
    ];
    if (nextQueue.length === 0) return;

    requeues.current = {};
    setQueue(nextQueue);
    setPosition(0);
    setReviewed(0);
    setMissed(0);
    setStage("active");
  }, [deck, state.cards, todayIntroCount]);

  const handleGrade = useCallback(
    (grade: ReviewGrade) => {
      const cardId = queue[position];
      if (!cardId) return;

      applyGrade(cardId, grade);
      setReviewed((count) => count + 1);
      if (grade === "again") setMissed((count) => count + 1);

      // A failed card returns later in the same sitting, up to a cap, so a run
      // always ends. Everything else is settled for today.
      const seen = requeues.current[cardId] ?? 0;
      const requeue = grade === "again" && seen < MAX_REQUEUE;
      if (requeue) {
        requeues.current[cardId] = seen + 1;
        setQueue((current) => [...current, cardId]);
        setPosition((current) => current + 1);
        return;
      }

      if (position + 1 >= queue.length) setStage("done");
      else setPosition((current) => current + 1);
    },
    [applyGrade, position, queue]
  );

  if (stage === "active") {
    const cardId = queue[position];
    const card = cardId ? cardsById.get(cardId) : undefined;
    const total = queue.length;
    const percent = total > 0 ? Math.round((position / total) * 100) : 0;

    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-5 sm:px-6 lg:py-8">
        <TopBar backHref={backHref} courseTitle={courseTitle}>
          <button
            type="button"
            onClick={() => setStage("done")}
            className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            End session
          </button>
        </TopBar>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="tabular-nums">
              {Math.min(position + 1, total)} of {total}
            </span>
            <span className="tabular-nums">{total - position} to go</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {card ? (
          <ReviewCardView
            key={`${position}-${card.id}`}
            card={card}
            stored={state.cards[card.id]}
            onGrade={handleGrade}
          />
        ) : (
          <p className="mt-16 text-center text-muted">No card to show.</p>
        )}

        <p className="label mt-8 hidden items-center justify-center gap-1.5 text-[0.58rem] text-faint sm:flex">
          <KeyboardIcon className="h-3.5 w-3.5" />
          Enter checks your answer. 1 to 4 rate a revealed card.
        </p>
      </div>
    );
  }

  if (stage === "done") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-5 sm:px-6 lg:py-8">
        <TopBar backHref={backHref} courseTitle={courseTitle} />
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-line bg-surface/55 text-accent">
            <SparklesIcon className="h-6 w-6" />
          </span>
          <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">
            Session done
          </h1>
          <p className="mt-3 max-w-md text-muted">
            You reviewed {reviewed} {reviewed === 1 ? "card" : "cards"}
            {missed > 0
              ? `, and ${missed} came back for another look`
              : " with no slips"}
            . Your schedule is saved on this device after every card.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStage("intro")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90"
            >
              Back to overview
            </button>
            <Link
              href={backHref}
              className="rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Leave review
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ReviewIntro
      backHref={backHref}
      courseTitle={courseTitle}
      deck={deck}
      hydrated={hydrated}
      state={state}
      todayIntroCount={todayIntroCount}
      onStart={startSession}
    />
  );
}

function ReviewIntro({
  backHref,
  courseTitle,
  deck,
  hydrated,
  state,
  todayIntroCount,
  onStart,
}: {
  backHref: string;
  courseTitle: string;
  deck: ReviewCard[];
  hydrated: boolean;
  state: { cards: Record<string, StoredCard> };
  todayIntroCount: number;
  onStart: () => void;
}) {
  const now = new Date();
  let dueCount = 0;
  let seenCount = 0;
  let matureCount = 0;
  let nextDue: number | null = null;

  for (const card of deck) {
    const stored = state.cards[card.id];
    if (!stored) continue;
    seenCount += 1;
    if (isMature(stored)) matureCount += 1;
    if (isDue(stored, now)) {
      dueCount += 1;
    } else {
      const dueAt = new Date(stored.due).getTime();
      if (nextDue === null || dueAt < nextDue) nextDue = dueAt;
    }
  }

  const remainingNew = Math.max(0, NEW_CARDS_PER_DAY - todayIntroCount);
  const newCount = Math.min(remainingNew, deck.length - seenCount);
  const sessionSize = dueCount + newCount;
  const masteredPercent =
    deck.length > 0 ? Math.round((matureCount / deck.length) * 100) : 0;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 py-6 sm:px-6 lg:py-10">
      <TopBar backHref={backHref} courseTitle={courseTitle} />

      <main className="flex flex-1 flex-col justify-center py-10">
        <p className="label">Daily review</p>
        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          {courseTitle.replace(/ Language Guide$/, "")} vocabulary
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
          Spaced repetition brings each word back right before you would forget
          it. Recall the German, then rate how it went. The harder it was, the
          sooner you see it again.
        </p>

        <div className="mt-8 grid grid-cols-3 gap-3">
          <Stat label="Due" value={hydrated ? dueCount : null} />
          <Stat label="New today" value={hydrated ? newCount : null} />
          <Stat
            label="In memory"
            value={hydrated ? matureCount : null}
            hint={hydrated ? `of ${deck.length}` : undefined}
          />
        </div>

        {hydrated && deck.length > 0 && (
          <div className="mt-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500"
                style={{ width: `${masteredPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-faint">
              {masteredPercent}% of this deck is in long-term memory.
            </p>
          </div>
        )}

        <div className="mt-9">
          {!hydrated ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-6 py-3 text-sm text-muted">
              Loading your review...
            </span>
          ) : sessionSize > 0 ? (
            <button
              type="button"
              onClick={onStart}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-opacity hover:opacity-90"
            >
              Start review
              <span className="tabular-nums opacity-70">· {sessionSize}</span>
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          ) : (
            <div className="rounded-xl border border-line bg-surface/45 p-5">
              <p className="flex items-center gap-2 font-medium text-ink">
                <CheckCircleIcon className="h-5 w-5 text-[#2f7e63] dark:text-[#9ed7be]" />
                You are caught up for now.
              </p>
              <p className="mt-2 text-sm text-muted">
                {remainingNew === 0 && deck.length - seenCount > 0
                  ? `You have met today's new words. ${
                      deck.length - seenCount
                    } more are waiting for tomorrow.`
                  : nextDue !== null
                    ? `Your next word is due ${formatWhen(nextDue, now)}.`
                    : "Nothing is due. Come back tomorrow to keep the streak of memory, not of pressure."}
              </p>
              <Link
                href={backHref}
                className="mt-4 inline-flex items-center gap-1.5 text-sm text-accent transition-colors hover:text-accent-strong"
              >
                <ArrowLeftIcon className="h-3.5 w-3.5" />
                Back to the guide
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ReviewCardView({
  card,
  stored,
  onGrade,
}: {
  card: ReviewCard;
  stored: StoredCard | undefined;
  onGrade: (grade: ReviewGrade) => void;
}) {
  const [value, setValue] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const reveal = useCallback((matchResult: MatchResult | null) => {
    setResult(matchResult);
    setRevealed(true);
  }, []);

  const check = useCallback(() => {
    if (!value.trim()) return;
    reveal(matchTyped(card.term, value));
  }, [card.term, reveal, value]);

  // Once the answer is showing, digits 1 to 4 rate the card, matching the
  // keyboard flow used across the exercise runner.
  useEffect(() => {
    if (!revealed) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const grade = DIGIT_TO_GRADE[event.key];
      if (grade) {
        event.preventDefault();
        onGrade(grade);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed, onGrade]);

  const intervals = revealed ? previewIntervals(stored) : [];
  const recommended = result
    ? RESULT_TO_GRADE[result]
    : ("again" as ReviewGrade);

  return (
    <div className="mt-8 flex-1">
      <div className="rounded-2xl border border-line bg-paper p-6 sm:p-8">
        <p className="label text-faint">Recall the German for</p>
        <p className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
          {card.meaning}
        </p>
        {card.note && !revealed && (
          <p className="mt-3 text-sm italic text-muted">Hint: {card.note}</p>
        )}

        {!revealed ? (
          <form
            className="mt-7"
            onSubmit={(event) => {
              event.preventDefault();
              check();
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoFocus
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Type the German word"
              aria-label={`Type the German for ${card.meaning}`}
              className="w-full rounded-xl border border-line-strong bg-surface/40 px-4 py-3 text-lg text-ink outline-none transition-colors placeholder:text-faint focus:border-accent"
            />
            <GermanCharPad inputRef={inputRef} value={value} onChange={setValue} />
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!value.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity enabled:cursor-pointer enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckIcon className="h-4 w-4" />
                Check
              </button>
              <button
                type="button"
                onClick={() => reveal(null)}
                className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-sm text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                Show answer
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-7">
            {result && (
              <p
                className={`text-sm font-medium ${
                  result === "correct"
                    ? "text-[#2f7e63] dark:text-[#9ed7be]"
                    : result === "close"
                      ? "text-[#9a7a1e] dark:text-[#e4c16f]"
                      : "text-accent"
                }`}
              >
                {result === "correct"
                  ? "Correct."
                  : result === "close"
                    ? `Almost. You wrote "${value.trim()}". Mind the umlauts and ß.`
                    : `Not this time. You wrote "${value.trim()}".`}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="font-display text-3xl font-semibold text-ink sm:text-4xl">
                {card.term}
              </p>
              <HearButton text={card.term} />
            </div>
            {card.note && (
              <p className="mt-3 text-sm italic text-muted">{card.note}</p>
            )}

            <p className="label mt-7 text-faint">How well did you know it?</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {intervals.map((interval) => (
                <GradeButton
                  key={interval.grade}
                  interval={interval}
                  recommended={interval.grade === recommended}
                  onClick={() => onGrade(interval.grade)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {card.lessons.length > 0 && (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-faint">
          <TargetIcon className="h-3.5 w-3.5" />
          Taught in lesson {lessonNumber(card.lessons[0])}.
        </p>
      )}
    </div>
  );
}

function GradeButton({
  interval,
  recommended,
  onClick,
}: {
  interval: GradeInterval;
  recommended: boolean;
  onClick: () => void;
}) {
  const tone = GRADE_TONE[interval.grade];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition-colors ${tone} ${
        recommended ? "ring-2 ring-accent/35" : ""
      }`}
    >
      <span className="text-sm font-semibold">{GRADE_LABEL[interval.grade]}</span>
      <span className="text-[0.68rem] tabular-nums opacity-75">
        {interval.label}
      </span>
    </button>
  );
}

function HearButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);

  if (!canUseSpeechSynthesis()) return null;

  return (
    <button
      type="button"
      aria-pressed={speaking}
      onClick={() => {
        const controller = speakGermanText(text, {
          rate: 0.9,
          onEnd: () => setSpeaking(false),
          onError: () => setSpeaking(false),
        });
        if (controller) setSpeaking(true);
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
    >
      <SpeakerIcon className="h-3.5 w-3.5" />
      Hear it
    </button>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | null;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface/40 px-3 py-4 text-center">
      <p className="font-display text-2xl font-semibold tabular-nums text-ink">
        {value === null ? "·" : value}
      </p>
      <p className="label mt-1 text-[0.55rem]">{label}</p>
      {hint && <p className="mt-0.5 text-[0.62rem] text-faint">{hint}</p>}
    </div>
  );
}

function TopBar({
  backHref,
  courseTitle,
  children,
}: {
  backHref: string;
  courseTitle: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line pb-4">
      <Link
        href={backHref}
        className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" /> {courseTitle}
      </Link>
      <div className="flex items-center gap-2">
        <span className="label hidden items-center gap-1.5 text-faint sm:inline-flex">
          <LayersIcon className="h-3.5 w-3.5" />
          Review
        </span>
        {children}
      </div>
    </header>
  );
}

function SpeakerIcon({ className = "h-4 w-4" }: { className?: string }) {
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
      className={className}
    >
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
      <path d="M19 7a8 8 0 0 1 0 10" />
    </svg>
  );
}

const DIGIT_TO_GRADE: Record<string, ReviewGrade | undefined> = {
  "1": "again",
  "2": "hard",
  "3": "good",
  "4": "easy",
};

const RESULT_TO_GRADE: Record<MatchResult, ReviewGrade> = {
  correct: "good",
  close: "hard",
  incorrect: "again",
};

const GRADE_TONE: Record<ReviewGrade, string> = {
  again:
    "border-accent/40 text-accent hover:border-accent hover:bg-accent/5",
  hard: "border-line-strong text-ink hover:border-line-strong hover:bg-surface",
  good: "border-[#2f7e63]/45 text-[#225d49] hover:border-[#2f7e63] hover:bg-[#edf7f1] dark:text-[#9ed7be] dark:hover:bg-[#153127]",
  easy: "border-[#2f7e63]/30 text-[#2f7e63] hover:border-[#2f7e63] hover:bg-[#edf7f1] dark:text-[#9ed7be] dark:hover:bg-[#153127]",
};

function matchTyped(term: string, typed: string): MatchResult {
  const a = normalizeText(typed);
  if (!a) return "incorrect";
  const b = normalizeText(term);
  if (a === b) return "correct";
  if (stripLetterVariants(a) === stripLetterVariants(b)) return "close";
  return "incorrect";
}

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase("de-DE").replace(/\s+/g, " ");
}

function stripLetterVariants(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ß/g, "ss");
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function lessonNumber(lessonSlug: string): string {
  const match = lessonSlug.match(/^(\d+)/);
  return match ? String(Number.parseInt(match[1], 10)) : lessonSlug;
}

function formatWhen(target: number, now: Date): string {
  const minutes = Math.max(1, Math.round((target - now.getTime()) / 60000));
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} h`;
  const days = Math.round(hours / 24);
  if (days <= 1) return "tomorrow";
  return `in ${days} days`;
}
