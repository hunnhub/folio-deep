"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Per-course lesson completion, persisted in the browser. Progress is private
 * to the reader's device (localStorage), needs no account, and stays in sync
 * across components on the page via a custom event, and across tabs via the
 * native storage event.
 */

const keyFor = (courseSlug: string) => `course-progress:${courseSlug}`;
const EVENT = "course-progress";

function read(courseSlug: string): string[] {
  try {
    const raw = localStorage.getItem(keyFor(courseSlug));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function useCourseProgress(courseSlug: string) {
  const [completed, setCompleted] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCompleted(read(courseSlug));
    setHydrated(true);

    function onStorage(event: StorageEvent) {
      if (event.key === keyFor(courseSlug)) setCompleted(read(courseSlug));
    }
    function onCustom(event: Event) {
      const detail = (event as CustomEvent).detail;
      if (detail?.course === courseSlug) setCompleted(detail.completed);
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener(EVENT, onCustom as EventListener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(EVENT, onCustom as EventListener);
    };
  }, [courseSlug]);

  const persist = useCallback(
    (next: string[]) => {
      setCompleted(next);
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
