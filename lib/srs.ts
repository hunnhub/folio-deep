import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type CardInput,
  type Grade,
} from "ts-fsrs";

/**
 * A small, serialisation-friendly wrapper around ts-fsrs (the Free Spaced
 * Repetition Scheduler, the algorithm Anki ships by default). This module is
 * pure and client-safe: no React, no filesystem. It owns exactly one concern,
 * turning a rating on a card into the card's next due date, and keeps the card
 * in a plain shape that survives a round trip through localStorage.
 */

export type ReviewGrade = "again" | "hard" | "good" | "easy";

/** A card as we persist it: identical to an FSRS card, but with dates as ISO strings. */
export type StoredCard = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string;
};

export type GradeInterval = { grade: ReviewGrade; label: string };

const GRADE_TO_RATING: Record<ReviewGrade, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const GRADE_ORDER: ReviewGrade[] = ["again", "hard", "good", "easy"];

/**
 * One scheduler for the whole app. Fuzz spreads due dates by a small random
 * amount so a batch of words learned together does not all fall due on the same
 * future day. Everything else is the well-tested FSRS default: a 0.9 target
 * retention and short-term learning steps of one and ten minutes.
 */
const scheduler = fsrs(generatorParameters({ enable_fuzz: true }));

/** Apply a rating and return the card's next scheduled state. */
export function gradeStoredCard(
  stored: StoredCard | undefined,
  grade: ReviewGrade,
  now: Date = new Date()
): StoredCard {
  const input: CardInput = stored ? toCardInput(stored) : createEmptyCard(now);
  const { card } = scheduler.next(input, now, GRADE_TO_RATING[grade]);
  return toStored(card);
}

/** An unseen card is always ready to be introduced; a seen one waits for its due date. */
export function isDue(
  stored: StoredCard | undefined,
  now: Date = new Date()
): boolean {
  if (!stored) return true;
  return new Date(stored.due).getTime() <= now.getTime();
}

/** True once a card has graduated out of learning steps into long-term review. */
export function isMature(stored: StoredCard | undefined): boolean {
  return stored?.state === State.Review;
}

/**
 * Preview what each rating would do next, so the reader can see "Good sends this
 * three days out" before choosing. Order is Again, Hard, Good, Easy.
 */
export function previewIntervals(
  stored: StoredCard | undefined,
  now: Date = new Date()
): GradeInterval[] {
  const input: CardInput = stored ? toCardInput(stored) : createEmptyCard(now);
  const preview = scheduler.repeat(input, now);
  return GRADE_ORDER.map((grade) => ({
    grade,
    label: formatInterval(now, preview[GRADE_TO_RATING[grade]].card.due),
  }));
}

function toStored(card: Card): StoredCard {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    ...(card.last_review ? { last_review: card.last_review.toISOString() } : {}),
  };
}

function toCardInput(stored: StoredCard): CardInput {
  return {
    due: stored.due,
    stability: stored.stability,
    difficulty: stored.difficulty,
    elapsed_days: stored.elapsed_days,
    scheduled_days: stored.scheduled_days,
    learning_steps: stored.learning_steps,
    reps: stored.reps,
    lapses: stored.lapses,
    state: stored.state as State,
    last_review: stored.last_review ?? null,
  };
}

/** A compact, human interval from now to a due date: "10 min", "3 d", "5 mo". */
function formatInterval(now: Date, due: Date): string {
  const minutes = Math.max(
    1,
    Math.round((due.getTime() - now.getTime()) / 60000)
  );
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d`;

  const months = Math.round(days / 30);
  if (months < 12) return `${months} mo`;

  const years = days / 365;
  return `${years < 2 ? years.toFixed(1) : Math.round(years)} y`;
}
