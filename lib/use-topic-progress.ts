"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export type TopicStatus = "todo" | "in-progress" | "done";
type TopicStatusMap = Record<string, TopicStatus>;

const EVENT = "topic-progress";
const EMPTY: TopicStatusMap = {};
const cache = new Map<string, { raw: string | null; value: TopicStatusMap }>();

function normalizeStatus(value: unknown): TopicStatus | null {
  return value === "in-progress" || value === "done" || value === "todo"
    ? value
    : null;
}

function readSnapshot(storageKey: string): TopicStatusMap {
  try {
    const raw = localStorage.getItem(storageKey);
    const cached = cache.get(storageKey);
    if (cached?.raw === raw) return cached.value;

    const parsed = raw ? JSON.parse(raw) : null;
    const value: TopicStatusMap = {};

    if (Array.isArray(parsed)) {
      for (const id of parsed) value[String(id)] = "done";
    } else if (parsed && typeof parsed === "object") {
      for (const [id, status] of Object.entries(parsed)) {
        const normalized = normalizeStatus(status);
        if (normalized && normalized !== "todo") value[id] = normalized;
      }
    }

    cache.set(storageKey, { raw, value });
    return value;
  } catch {
    return EMPTY;
  }
}

function subscribeToProgress(storageKey: string, onStoreChange: () => void) {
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

function nextStatus(status: TopicStatus): TopicStatus {
  if (status === "todo") return "in-progress";
  if (status === "in-progress") return "done";
  return "todo";
}

export function useTopicProgress(storageKey: string) {
  const statuses = useSyncExternalStore(
    useCallback(
      (onStoreChange) => subscribeToProgress(storageKey, onStoreChange),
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

  const completed = useMemo(
    () =>
      Object.entries(statuses)
        .filter(([, status]) => status === "done")
        .map(([id]) => id),
    [statuses]
  );
  const inProgress = useMemo(
    () =>
      Object.entries(statuses)
        .filter(([, status]) => status === "in-progress")
        .map(([id]) => id),
    [statuses]
  );

  const persist = useCallback(
    (next: TopicStatusMap) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage unavailable; state still updates for this session */
      }
      window.dispatchEvent(
        new CustomEvent(EVENT, { detail: { storageKey, statuses: next } })
      );
    },
    [storageKey]
  );

  const getStatus = useCallback(
    (id: string): TopicStatus => statuses[id] ?? "todo",
    [statuses]
  );

  const isComplete = useCallback(
    (id: string) => getStatus(id) === "done",
    [getStatus]
  );

  const isInProgress = useCallback(
    (id: string) => getStatus(id) === "in-progress",
    [getStatus]
  );

  const setStatus = useCallback(
    (id: string, status: TopicStatus) => {
      const next = { ...statuses };
      if (status === "todo") delete next[id];
      else next[id] = status;
      persist(next);
    },
    [persist, statuses]
  );

  const setComplete = useCallback(
    (id: string, value: boolean) => setStatus(id, value ? "done" : "todo"),
    [setStatus]
  );

  // Bulk edits must commit in one write: calling setStatus in a loop would
  // rebuild each update from the same stale snapshot and only the last would
  // survive. Checklists toggle whole sections at once, so they need this.
  const setManyComplete = useCallback(
    (ids: string[], value: boolean) => {
      if (ids.length === 0) return;
      const next = { ...statuses };
      for (const id of ids) {
        if (value) next[id] = "done";
        else delete next[id];
      }
      persist(next);
    },
    [persist, statuses]
  );

  const toggle = useCallback(
    (id: string) => setStatus(id, nextStatus(getStatus(id))),
    [getStatus, setStatus]
  );

  return {
    completed,
    hydrated,
    inProgress,
    isComplete,
    isInProgress,
    getStatus,
    setComplete,
    setManyComplete,
    setStatus,
    statuses,
    toggle,
  };
}
