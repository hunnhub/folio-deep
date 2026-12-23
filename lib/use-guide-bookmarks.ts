"use client";

import { useSyncExternalStore } from "react";
import type { GuideBookmark } from "@/lib/guide-progress";

/**
 * The last lesson read in each guide, kept in this browser so the shelf can
 * say where the reader left off. Completion alone cannot: it has no time, so
 * it cannot tell which of two half-read guides came last, and a lesson read
 * halfway is not complete yet.
 *
 * A lesson is only recorded once it has been read for real (see
 * LessonBookmark), so flipping through lessons to peek never moves it.
 * Same store pattern as use-course-progress: one cached snapshot, a custom
 * event for this tab and the storage event for the others.
 */

export type GuideBookmarks = Record<string, GuideBookmark>;

const KEY = "guide-bookmarks";
const EVENT = "guide-bookmarks";
const EMPTY: GuideBookmarks = {};
let cache: { raw: string | null; value: GuideBookmarks } | null = null;

function parse(raw: string | null): GuideBookmarks {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return EMPTY;
    const value: GuideBookmarks = {};
    for (const [course, entry] of Object.entries(data)) {
      if (!entry || typeof entry !== "object") continue;
      const { lesson, at } = entry as { lesson?: unknown; at?: unknown };
      if (typeof lesson === "string" && typeof at === "number") {
        value[course] = { lesson, at };
      }
    }
    return value;
  } catch {
    return EMPTY;
  }
}

function readSnapshot(): GuideBookmarks {
  try {
    const raw = localStorage.getItem(KEY);
    if (cache?.raw === raw) return cache.value;
    const value = parse(raw);
    cache = { raw, value };
    return value;
  } catch {
    return EMPTY;
  }
}

function subscribe(onStoreChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === KEY) onStoreChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onStoreChange);
  };
}

export function useGuideBookmarks(): GuideBookmarks {
  return useSyncExternalStore(subscribe, readSnapshot, () => EMPTY);
}

/** Remember `lesson` as the place to resume `course` from. */
export function recordGuideBookmark(course: string, lesson: string) {
  const current = readSnapshot();
  const next: GuideBookmarks = {
    ...current,
    [course]: { lesson, at: Date.now() },
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return; /* storage unavailable: nothing to remember it in */
  }
  window.dispatchEvent(new Event(EVENT));
}
