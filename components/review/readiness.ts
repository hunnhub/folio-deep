import type { ExamRoomConfig } from "@/lib/exercise-types";
import type { ExamLedger } from "./study-store";

/**
 * The readiness meter's arithmetic. Each domain's score is the share of its
 * exam-simulation questions whose latest answer was right; the estimate
 * weights those by the domain's share of the real exam. A domain needs a few
 * answers before it counts, so one lucky question can't swing the estimate.
 */

export const ENOUGH_ANSWERS = 8;

export type DomainReadiness = {
  code: string;
  title: string;
  /** Share of the real exam, in percent. */
  weight: number;
  answered: number;
  correct: number;
  percent: number | null;
  enough: boolean;
  /** Exam points (out of 100) this domain is currently costing. */
  lost: number | null;
};

export type TaskReadiness = {
  task: string;
  answered: number;
  correct: number;
  percent: number;
};

export type Readiness = {
  domains: DomainReadiness[];
  /** Weighted over the domains with enough answers; null when none have. */
  estimate: number | null;
  covered: number;
  answered: number;
  /** The domain losing the most points, among those with enough answers. */
  focus: string | null;
  weakTasks: TaskReadiness[];
  pass: number;
};

export function readiness(ledger: ExamLedger, room: ExamRoomConfig): Readiness {
  const pass = room.passPercent ?? 70;
  const items = Object.values(ledger.items);
  const tasks = new Map<string, { answered: number; correct: number }>();

  const domains: DomainReadiness[] = room.domains.map((domain) => {
    const mine = items.filter((item) => item.domain === domain.code);
    const correct = mine.filter((item) => item.ok).length;
    const percent =
      mine.length > 0 ? Math.round((correct / mine.length) * 100) : null;
    const enough = mine.length >= ENOUGH_ANSWERS;
    const weight = domain.weight ?? 0;
    return {
      code: domain.code,
      title: domain.title,
      weight,
      answered: mine.length,
      correct,
      percent,
      enough,
      lost:
        percent === null ? null : Math.round((weight * (100 - percent)) / 100),
    };
  });

  for (const item of items) {
    const row = tasks.get(item.task) ?? { answered: 0, correct: 0 };
    row.answered += 1;
    if (item.ok) row.correct += 1;
    tasks.set(item.task, row);
  }

  const counted = domains.filter((d) => d.enough && d.percent !== null);
  const weightSum = counted.reduce((sum, d) => sum + d.weight, 0);
  const estimate =
    counted.length > 0 && weightSum > 0
      ? Math.round(
          counted.reduce((sum, d) => sum + d.weight * (d.percent ?? 0), 0) /
            weightSum,
        )
      : null;

  const focus =
    counted.length > 1
      ? [...counted].sort((a, b) => (b.lost ?? 0) - (a.lost ?? 0))[0].code
      : null;

  const weakTasks = [...tasks.entries()]
    .map(([task, row]) => ({
      task,
      ...row,
      percent: Math.round((row.correct / row.answered) * 100),
    }))
    .filter((row) => row.answered >= 3 && row.percent < pass)
    .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
    .slice(0, 3);

  return {
    domains,
    estimate,
    covered: counted.length,
    answered: items.length,
    focus,
    weakTasks,
    pass,
  };
}
