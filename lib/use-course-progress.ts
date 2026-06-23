"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Per-course lesson completion, persisted in the browser. Progress is private
 * to the reader's device (localStorage), needs no account, and stays in sync
 * across components on the page via a custom event, and across tabs via the
 * native storage event.
 */

const keyFor = (courseSlug: string) => `course-progress:${courseSlug}`;
const EVENT = "course-progress";
const EMPTY: string[] = [];
const cache = new Map<string, { raw: string | null; value: string[] }>();

function readSnapshot(courseSlug: string): string[] {
  try {
    const raw = localStorage.getItem(keyFor(courseSlug));
    const cached = cache.get(courseSlug);
    if (cached?.raw === raw) return cached.value;

    const parsed = raw ? JSON.parse(raw) : [];
    const value = Array.isArray(parsed) ? parsed.map(String) : EMPTY;
    cache.set(courseSlug, { raw, value });
    return value;
  } catch {
    return EMPTY;
  }
}

function subscribeToProgress(courseSlug: string, onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === keyFor(courseSlug)) onStoreChange();
  }
  function onCustom(event: Event) {
    const detail = (event as CustomEvent).detail;
    if (detail?.course === courseSlug) onStoreChange();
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

export function useCourseProgress(courseSlug: string) {
  const completed = useSyncExternalStore(
    useCallback(
      (onStoreChange) => subscribeToProgress(courseSlug, onStoreChange),
      [courseSlug]
    ),
    useCallback(() => readSnapshot(courseSlug), [courseSlug]),
    () => EMPTY
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const persist = useCallback(
    (next: string[]) => {
      try {
        localStorage.setItem(keyFor(courseSlug), JSON.stringify(next));
      } catch {
        /* storage unavailable; state still updates for this session */
      }
      window.dispatchEvent(
        new CustomEvent(EVENT, { detail: { course: courseSlug, completed: next } })
      );
    },
    [courseSlug]
  );

  const isComplete = useCallback(
    (slug: string) => completed.includes(slug),
    [completed]
  );

  const setComplete = useCallback(
    (slug: string, value: boolean) => {
      const has = completed.includes(slug);
      if (value && !has) persist([...completed, slug]);
      else if (!value && has) persist(completed.filter((s) => s !== slug));
    },
    [completed, persist]
  );

  const toggle = useCallback(
    (slug: string) => setComplete(slug, !completed.includes(slug)),
    [completed, setComplete]
  );

  return { completed, hydrated, isComplete, setComplete, toggle };
}
