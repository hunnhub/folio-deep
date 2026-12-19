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
 * a reload, a closed tab or "Save and exit" never loses it; the deadline is a
 * timestamp, so the clock keeps running while the page is closed, as it would
 * in a test center. The last finished exam is kept too, so its report can be
 * opened again.
 */

export type ExamSession = {
  v: 1;
  variantId: string;
  startedAt: number;
  deadline: number;
  index: number;
  answers: ExerciseAnswers;
  flagged: string[];
  ruledOut: Record<string, string[]>;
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
};

const EVENT = "exam-room-storage";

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

export const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five"];
export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
