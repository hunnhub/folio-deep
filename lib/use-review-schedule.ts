"use client";

import { useCallback, useSyncExternalStore } from "react";
import { gradeStoredCard, type ReviewGrade, type StoredCard } from "./srs";

/**
 * The review schedule, persisted per course in the browser. Like lesson
 * progress and exercise attempts, it is private to the reader's device
 * (localStorage), needs no account, and stays in sync across components on the
 * page via a custom event and across tabs via the native storage event.
 *
 * Only two things are stored: the FSRS state of every card the reader has
 * graded, and how many brand-new cards were introduced today. New cards are
 * paced so a large deck is met a handful at a time rather than all at once.
 */

export const NEW_CARDS_PER_DAY = 12;

export type ReviewScheduleState = {
  cards: Record<string, StoredCard>;
  intro: { date: string; count: number };
};

const EVENT = "review-schedule";
const EMPTY: ReviewScheduleState = {
  cards: {},
  intro: { date: "", count: 0 },
};
const cache = new Map<
  string,
  { raw: string | null; value: ReviewScheduleState }
>();

function keyFor(courseSlug: string): string {
  return `review-schedule:${courseSlug}`;
}

/** Local calendar day (not UTC), so the new-card cap resets at the reader's midnight. */
export function todayKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readSnapshot(storageKey: string): ReviewScheduleState {
  try {
    const raw = localStorage.getItem(storageKey);
    const cached = cache.get(storageKey);
    if (cached?.raw === raw) return cached.value;

    const value = raw ? normalizeState(JSON.parse(raw)) : EMPTY;
    cache.set(storageKey, { raw, value });
    return value;
  } catch {
    return EMPTY;
  }
}

function writeSnapshot(storageKey: string, next: ReviewScheduleState): void {
  const raw = JSON.stringify(next);
  try {
    localStorage.setItem(storageKey, raw);
  } catch {
    /* storage may be unavailable; the update still lands for this page via the event */
  }
  cache.set(storageKey, { raw, value: next });
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { storageKey } }));
}

function normalizeState(value: unknown): ReviewScheduleState {
  if (!value || typeof value !== "object") return EMPTY;
  const raw = value as Record<string, unknown>;

  const cards: Record<string, StoredCard> = {};
  if (raw.cards && typeof raw.cards === "object") {
    for (const [id, card] of Object.entries(
      raw.cards as Record<string, unknown>
    )) {
      const normalized = normalizeCard(card);
      if (normalized) cards[id] = normalized;
    }
  }

  const introRaw =
    raw.intro && typeof raw.intro === "object"
      ? (raw.intro as Record<string, unknown>)
      : {};
  const date = typeof introRaw.date === "string" ? introRaw.date : "";
  const count =
    typeof introRaw.count === "number" && Number.isFinite(introRaw.count)
      ? introRaw.count
      : 0;

  return { cards, intro: { date, count } };
}

function normalizeCard(value: unknown): StoredCard | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const due = typeof raw.due === "string" ? raw.due : null;
  if (!due) return null;

  return {
    due,
    stability: numberValue(raw.stability),
    difficulty: numberValue(raw.difficulty),
    elapsed_days: numberValue(raw.elapsed_days),
    scheduled_days: numberValue(raw.scheduled_days),
    learning_steps: numberValue(raw.learning_steps),
    reps: numberValue(raw.reps),
    lapses: numberValue(raw.lapses),
    state: numberValue(raw.state),
    ...(typeof raw.last_review === "string"
      ? { last_review: raw.last_review }
      : {}),
  };
}

function numberValue(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function subscribe(storageKey: string, onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey) onStoreChange();
  }
  function onCustom(event: Event) {
    if ((event as CustomEvent).detail?.storageKey === storageKey) {
      onStoreChange();
    }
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

export function useReviewSchedule(courseSlug: string) {
  const storageKey = keyFor(courseSlug);
  const state = useSyncExternalStore(
    useCallback((onStoreChange) => subscribe(storageKey, onStoreChange), [
      storageKey,
    ]),
    useCallback(() => readSnapshot(storageKey), [storageKey]),
    () => EMPTY
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const todayIntroCount =
    state.intro.date === todayKey() ? state.intro.count : 0;

  const applyGrade = useCallback(
    (cardId: string, grade: ReviewGrade) => {
      const now = new Date();
      const current = readSnapshot(storageKey);
      const existing = current.cards[cardId];
      const nextCard = gradeStoredCard(existing, grade, now);

      // A card only counts against today's new-card budget the first time it is
      // graded, when it has no prior state.
      const today = todayKey(now);
      const intro = existing
        ? current.intro
        : {
            date: today,
            count: (current.intro.date === today ? current.intro.count : 0) + 1,
          };

      writeSnapshot(storageKey, {
        cards: { ...current.cards, [cardId]: nextCard },
        intro,
      });
    },
    [storageKey]
  );

  return { state, hydrated, todayIntroCount, applyGrade };
}
