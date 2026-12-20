"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ExerciseMode } from "@/lib/exercise-types";

export type ExerciseAttempt = {
  id: string;
  completedAt: string;
  courseSlug: string;
  lessonSlug: string;
  exerciseTitle: string;
  variantId: string;
  variantTitle: string;
  mode: ExerciseMode;
  durationSeconds: number;
  scorePercent: number;
  earned: number;
  possible: number;
  correctCount: number;
  questionCount: number;
  passed: boolean;
  flaggedCount: number;
};

type AttemptInput = Omit<ExerciseAttempt, "id" | "completedAt">;

const EVENT = "exercise-attempts";
const EMPTY: ExerciseAttempt[] = [];
const cache = new Map<string, { raw: string | null; value: ExerciseAttempt[] }>();

function keyFor(courseSlug: string, lessonSlug: string): string {
  return `exercise-attempts:${courseSlug}:${lessonSlug}`;
}

function readSnapshot(storageKey: string): ExerciseAttempt[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const cached = cache.get(storageKey);
    if (cached?.raw === raw) return cached.value;

    const parsed = raw ? JSON.parse(raw) : [];
    const value = Array.isArray(parsed)
      ? parsed
          .map(normalizeAttempt)
          .filter((attempt): attempt is ExerciseAttempt => attempt !== null)
      : EMPTY;
    cache.set(storageKey, { raw, value });
    return value;
  } catch {
    return EMPTY;
  }
}

function normalizeAttempt(value: unknown): ExerciseAttempt | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = stringValue(raw.id);
  const completedAt = stringValue(raw.completedAt);
  const courseSlug = stringValue(raw.courseSlug);
  const lessonSlug = stringValue(raw.lessonSlug);
  const exerciseTitle = stringValue(raw.exerciseTitle);
  const variantId = stringValue(raw.variantId);
  const variantTitle = stringValue(raw.variantTitle);
  const mode =
    raw.mode === "practice" || raw.mode === "timed" || raw.mode === "exam"
      ? raw.mode
      : null;

  if (
    !id ||
    !completedAt ||
    !courseSlug ||
    !lessonSlug ||
    !exerciseTitle ||
    !variantId ||
    !variantTitle ||
    !mode
  ) {
    return null;
  }

  return {
    id,
    completedAt,
    courseSlug,
    lessonSlug,
    exerciseTitle,
    variantId,
    variantTitle,
    mode,
    durationSeconds: numberValue(raw.durationSeconds),
    scorePercent: numberValue(raw.scorePercent),
    earned: numberValue(raw.earned),
    possible: numberValue(raw.possible),
    correctCount: numberValue(raw.correctCount),
    questionCount: numberValue(raw.questionCount),
    passed: raw.passed === true,
    flaggedCount: numberValue(raw.flaggedCount),
  };
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function numberValue(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function subscribeToAttempts(storageKey: string, onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey) onStoreChange();
  }

  function onCustom(event: Event) {
    const detail = (event as CustomEvent).detail;
    if (detail?.storageKey === storageKey) onStoreChange();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onCustom as EventListener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onCustom as EventListener);
  };
}

function subscribeHydration(onStoreChange: () => void) {
  queueMicrotask(onStoreChange);
  return () => {};
}

export function useExerciseAttempts(courseSlug: string, lessonSlug: string) {
  const storageKey = keyFor(courseSlug, lessonSlug);
  const attempts = useSyncExternalStore(
    useCallback(
      (onStoreChange) => subscribeToAttempts(storageKey, onStoreChange),
      [storageKey]
    ),
    useCallback(() => readSnapshot(storageKey), [storageKey]),
    () => EMPTY
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const recordAttempt = useCallback(
    (input: AttemptInput) => {
      const next = [
        {
          ...input,
          id: createAttemptId(),
          completedAt: new Date().toISOString(),
        },
        ...readSnapshot(storageKey),
      ].slice(0, 20);

      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* localStorage may be unavailable; the visible attempt still completes */
      }

      cache.set(storageKey, { raw: JSON.stringify(next), value: next });
      window.dispatchEvent(
        new CustomEvent(EVENT, { detail: { storageKey, attempts: next } })
      );
    },
    [storageKey]
  );

  return { attempts, hydrated, recordAttempt };
}

function createAttemptId(): string {
  if ("randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
