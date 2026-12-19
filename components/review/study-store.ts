"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { gradeStoredCard, type ReviewGrade, type StoredCard } from "@/lib/srs";

/**
 * What an exam-prep guide remembers about the reader, on this device only:
 *
 *   mistake-bank:<course>  every question they got wrong, in a lesson or an
 *                          exam simulation, with its spaced-review schedule
 *                          (ts-fsrs, through lib/srs, like the vocabulary deck)
 *   exam-ledger:<course>   their latest answer to every exam-simulation
 *                          question, with its domain and task, for the
 *                          readiness meter
 *
 * Both are read with useSyncExternalStore and written through `save`, which
 * tells every open view (and other tabs, via the storage event) to re-read.
 */

export type MistakeEntry = {
  lesson: string;
  from: "lesson" | "exam";
  addedAt: string;
  /** Times it was missed anywhere: lessons, simulations and reviews. */
  misses: number;
  card: StoredCard;
};

export type MistakeBank = { v: 1; entries: Record<string, MistakeEntry> };

export type LedgerItem = {
  lesson: string;
  domain: string;
  task: string;
  /** The latest answer was right. Blank answers are not recorded. */
  ok: boolean;
  at: string;
  /** How many simulations have asked it. */
  seen: number;
};

export type ExamLedger = { v: 1; items: Record<string, LedgerItem> };

const EVENT = "study-store";
const EMPTY_BANK: MistakeBank = { v: 1, entries: {} };
const EMPTY_LEDGER: ExamLedger = { v: 1, items: {} };

export const bankKey = (course: string) => `mistake-bank:${course}`;
export const ledgerKey = (course: string) => `exam-ledger:${course}`;

const cache = new Map<string, { raw: string | null; value: unknown }>();

function isBank(value: unknown): value is MistakeBank {
  return Boolean(
    value &&
    typeof value === "object" &&
    (value as MistakeBank).v === 1 &&
    typeof (value as MistakeBank).entries === "object",
  );
}

function isLedger(value: unknown): value is ExamLedger {
  return Boolean(
    value &&
    typeof value === "object" &&
    (value as ExamLedger).v === 1 &&
    typeof (value as ExamLedger).items === "object",
  );
}

function read<T>(
  key: string,
  check: (value: unknown) => value is T,
  empty: T,
): T {
  try {
    const raw = localStorage.getItem(key);
    const cached = cache.get(key);
    if (cached && cached.raw === raw) return cached.value as T;
    let value = empty;
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (check(parsed)) value = parsed;
    }
    cache.set(key, { raw, value });
    return value;
  } catch {
    return empty;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the session still works, it just isn't kept.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
}

function subscribe(key: string, onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) onChange();
  };
  const onCustom = (event: Event) => {
    if ((event as CustomEvent).detail?.key === key) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onCustom);
  };
}

/** The bank, or null before hydration (the server has no storage). */
export function useMistakeBank(course: string): MistakeBank | null {
  const key = bankKey(course);
  return useSyncExternalStore(
    (onChange) => subscribe(key, onChange),
    () => read(key, isBank, EMPTY_BANK),
    () => null,
  );
}

export function useExamLedger(course: string): ExamLedger | null {
  const key = ledgerKey(course);
  return useSyncExternalStore(
    (onChange) => subscribe(key, onChange),
    () => read(key, isLedger, EMPTY_LEDGER),
    () => null,
  );
}

/** How many saved questions are due now, refreshed each minute; null before hydration. */
export function useDueCount(course: string | null): number | null {
  const bank = useMistakeBank(course ?? "");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!course) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [course]);
  if (!course || !bank) return null;
  return Object.values(bank.entries).filter(
    (entry) => new Date(entry.card.due).getTime() <= now,
  ).length;
}

/* ── Scheduling ─────────────────────────────────────────────────────────── */

/**
 * The start of tomorrow's study day (4 a.m., as Anki counts days). A missed
 * question comes back then, not in ten minutes: the point is to recall it
 * after a night's sleep, not while the explanation is still on screen.
 */
export function tomorrowMorning(now: Date): Date {
  const next = new Date(now);
  if (next.getHours() >= 4) next.setDate(next.getDate() + 1);
  next.setHours(4, 0, 0, 0);
  return next;
}

/** FSRS's same-day learning steps all become "tomorrow morning". */
function settle(card: StoredCard, now: Date): StoredCard {
  const due = new Date(card.due).getTime();
  const morning = tomorrowMorning(now);
  return due < morning.getTime()
    ? { ...card, due: morning.toISOString() }
    : card;
}

export function isDueNow(entry: MistakeEntry, now: Date = new Date()): boolean {
  return new Date(entry.card.due).getTime() <= now.getTime();
}

/** Recalled on at least two different days in a row: out of short-term learning. */
export function isLearned(entry: MistakeEntry): boolean {
  return entry.card.state === 2;
}

/* ── Writes ─────────────────────────────────────────────────────────────── */

export type Miss = { id: string; lesson: string; from: "lesson" | "exam" };

/** A miss anywhere puts the question in the bank, or back to the start of it. */
export function recordMisses(
  course: string,
  misses: Miss[],
  now: Date = new Date(),
) {
  if (misses.length === 0) return;
  const key = bankKey(course);
  const bank = read(key, isBank, EMPTY_BANK);
  const entries = { ...bank.entries };
  for (const miss of misses) {
    const existing = entries[miss.id];
    const card = settle(gradeStoredCard(existing?.card, "again", now), now);
    entries[miss.id] = existing
      ? { ...existing, from: miss.from, misses: existing.misses + 1, card }
      : {
          lesson: miss.lesson,
          from: miss.from,
          addedAt: now.toISOString(),
          misses: 1,
          card,
        };
  }
  save(key, { v: 1, entries });
}

/** One answer in a review session. */
export function recordReview(
  course: string,
  id: string,
  grade: ReviewGrade,
  now: Date = new Date(),
) {
  const key = bankKey(course);
  const bank = read(key, isBank, EMPTY_BANK);
  const entry = bank.entries[id];
  if (!entry) return;
  const card = settle(gradeStoredCard(entry.card, grade, now), now);
  save(key, {
    v: 1,
    entries: {
      ...bank.entries,
      [id]: {
        ...entry,
        card,
        misses: entry.misses + (grade === "again" ? 1 : 0),
      },
    },
  });
}

/** Drop questions that no longer exist (rewritten or removed from a lesson). */
export function forgetQuestions(course: string, ids: string[]) {
  if (ids.length === 0) return;
  const key = bankKey(course);
  const bank = read(key, isBank, EMPTY_BANK);
  const entries = { ...bank.entries };
  ids.forEach((id) => delete entries[id]);
  save(key, { v: 1, entries });
}

export type LedgerAnswer = {
  id: string;
  lesson: string;
  domain: string;
  task: string;
  ok: boolean;
};

/** The answers of one finished exam simulation; blanks are left out. */
export function recordExamAnswers(
  course: string,
  answers: LedgerAnswer[],
  now: Date = new Date(),
) {
  if (answers.length === 0) return;
  const key = ledgerKey(course);
  const ledger = read(key, isLedger, EMPTY_LEDGER);
  const items = { ...ledger.items };
  for (const answer of answers) {
    items[answer.id] = {
      lesson: answer.lesson,
      domain: answer.domain,
      task: answer.task,
      ok: answer.ok,
      at: now.toISOString(),
      seen: (items[answer.id]?.seen ?? 0) + 1,
    };
  }
  save(key, { v: 1, items });
}
