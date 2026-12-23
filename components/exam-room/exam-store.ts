"use client";

import { useMemo, useSyncExternalStore } from "react";
import type {
  ExamRoomConfig,
  ExerciseAnswers,
  ExerciseQuestion,
  ExerciseVariant,
  LessonExercise,
} from "@/lib/exercise-types";

/**
 * Storage for the exam room. An exam in progress is saved on every answer, so
 * a reload, a closed tab or "Leave" never loses it; the deadline is a
 * timestamp, so the clock keeps running while the page is closed, as it would
 * in a test center. The last finished exam is kept too, so its report can be
 * opened again.
 */

/**
 * How the exam was sat, for the second half of the report. All of it is
 * optional: exams saved before these were recorded still open.
 */
export type ExamTrace = {
  /** Milliseconds each question was on the screen. */
  spent?: Record<string, number>;
  /** The answer a question had when it was left for the first time. */
  first?: ExerciseAnswers;
  /** Times the exam window was left, and for how long in total. */
  away?: { count: number; seconds: number };
  /** How many questions had an answer at each pace checkpoint. */
  pace?: ExamPace[];
};

export type ExamPace = { left: number; answered: number; plan: number };

/** The whiteboard: typed notes and drawn lines, each a flat [x, y, x, y, ...]. */
export type ExamBoard = { text: string; strokes: number[][] };

export type ExamSession = {
  v: 1;
  variantId: string;
  startedAt: number;
  deadline: number;
  index: number;
  answers: ExerciseAnswers;
  flagged: string[];
  ruledOut: Record<string, string[]>;
} & ExamTrace & {
    /** Marked passages of each question's text, as [start, end) offsets. */
    marks?: Record<string, Array<[number, number]>>;
    board?: ExamBoard;
  };

export type ExamResult = {
  v: 1;
  variantId: string;
  startedAt: number;
  finishedAt: number;
  limitSeconds: number;
  usedSeconds: number;
  timedOut: boolean;
  answers: ExerciseAnswers;
  flagged: string[];
  /** The percent range the learner expected before seeing the result. */
  guess?: [number, number];
} & ExamTrace;

/** Settings of the room itself, kept for every exam in this browser. */
export type ExamPrefs = {
  v: 1;
  /** Text size step: 0 is normal. */
  size: 0 | 1 | 2;
  /** No scheme means the site's own light or dark theme. */
  scheme?: "light" | "cream" | "dark";
  /** Crossing out options, marking text and pace notes. */
  aids: boolean;
};

const EVENT = "exam-room-storage";
const PREFS_KEY = "exam-prefs";
const DEFAULT_PREFS: ExamPrefs = { v: 1, size: 0, aids: true };

export const sessionKey = (course: string, lesson: string) =>
  `exam-session:${course}:${lesson}`;
export const resultKey = (course: string, lesson: string) =>
  `exam-result:${course}:${lesson}`;

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or a full disk: the exam still runs, it just can't resume.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function removeStored(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to clean up.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** A stored JSON value, read after hydration so the server render matches. */
export function useStored<T>(key: string, check: (value: unknown) => value is T) {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null
  );
  return useMemo(() => {
    if (!raw) return null;
    try {
      const value: unknown = JSON.parse(raw);
      return check(value) ? value : null;
    } catch {
      return null;
    }
  }, [raw, check]);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function isSession(value: unknown): value is ExamSession {
  return (
    isRecord(value) &&
    value.v === 1 &&
    typeof value.variantId === "string" &&
    typeof value.startedAt === "number" &&
    typeof value.deadline === "number" &&
    typeof value.index === "number" &&
    isRecord(value.answers) &&
    Array.isArray(value.flagged) &&
    isRecord(value.ruledOut)
  );
}

export function isResult(value: unknown): value is ExamResult {
  return (
    isRecord(value) &&
    value.v === 1 &&
    typeof value.variantId === "string" &&
    typeof value.finishedAt === "number" &&
    typeof value.usedSeconds === "number" &&
    typeof value.limitSeconds === "number" &&
    isRecord(value.answers) &&
    Array.isArray(value.flagged)
  );
}

const isPrefs = (value: unknown): value is ExamPrefs =>
  isRecord(value) &&
  value.v === 1 &&
  (value.size === 0 || value.size === 1 || value.size === 2) &&
  typeof value.aids === "boolean";

export function useExamPrefs(): [ExamPrefs, (next: ExamPrefs) => void] {
  const stored = useStored(PREFS_KEY, isPrefs);
  return [stored ?? DEFAULT_PREFS, savePrefs];
}

function savePrefs(next: ExamPrefs) {
  writeStored(PREFS_KEY, next);
}

/**
 * The pace checkpoints of a full-length exam, from the clock's point of view:
 * two fifths answered with two thirds of the time left, four fifths with one
 * third left, everything with one sixth left. For 65 questions in 90 minutes
 * that is 26, 52 and 65 with 60, 30 and 15 minutes to go. Shorter sets have
 * none: they are over before a checkpoint would help.
 */
export function paceCheckpoints(minutes: number, questions: number): Array<{ left: number; plan: number }> {
  if (minutes < 60) return [];
  return [
    { left: 2 / 3, plan: 2 / 5 },
    { left: 1 / 3, plan: 4 / 5 },
    { left: 1 / 6, plan: 1 },
  ].map(({ left, plan }) => ({
    left: Math.round(minutes * left) * 60,
    plan: Math.round(questions * plan),
  }));
}

/** The first set is the exercise's own questions; `variants` adds more. */
export function examVariants(
  exercise: LessonExercise
): [ExerciseVariant, ...ExerciseVariant[]] {
  const names = ["First set", "Second set", "Third set", "Fourth set", "Fifth set"];
  return [
    {
      id: "version-1",
      title: names[0],
      estimatedMinutes: exercise.estimatedMinutes,
      timeLimitMinutes: exercise.timeLimitMinutes,
      questions: exercise.questions,
    },
    ...(exercise.variants ?? []).map((variant, index) => ({
      ...variant,
      title: /^version\s*\d+$/i.test(variant.title)
        ? (names[index + 1] ?? `Set ${index + 2}`)
        : variant.title,
    })),
  ];
}

/**
 * The time allowed: the set's own limit if it has one, otherwise the real
 * exam's pace applied to this many questions.
 */
export function limitMinutes(
  exercise: LessonExercise,
  variant: ExerciseVariant,
  room: ExamRoomConfig
): number {
  const own = variant.timeLimitMinutes ?? exercise.timeLimitMinutes;
  if (own) return own;
  const pace = room.pace;
  const perQuestion = pace ? pace.minutes / pace.questions : 1.5;
  return Math.max(1, Math.ceil(variant.questions.length * perQuestion));
}

/** "Task 1.4" belongs to domain "1" and task "1.4". */
export function domainOf(question: ExerciseQuestion): { domain: string; task: string } {
  const skill = question.skill ?? "";
  const match = /(\d+)(?:\.(\d+))?/.exec(skill);
  if (!match) return { domain: skill || "Other", task: skill || "Other" };
  return { domain: match[1], task: match[2] ? `${match[1]}.${match[2]}` : match[1] };
}

/** 9:05, or 1:29:59 once an hour or more is left. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = hours > 0 ? String(minutes).padStart(2, "0") : String(minutes);
  return `${hours > 0 ? `${hours}:` : ""}${mm}:${String(seconds).padStart(2, "0")}`;
}

/** 45 s, 72 min: how long an exam took. */
export function formatMinutes(totalSeconds: number): string {
  return totalSeconds < 60 ? `${totalSeconds} s` : `${Math.round(totalSeconds / 60)} min`;
}

/** 45 s, 2:05 min: how long a question took. */
export function formatSpan(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min`;
}

/** 23 Dec, 00:49 */
export function formatWhen(when: string | number): string {
  return new Date(when).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five"];
export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
