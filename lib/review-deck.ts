import { getAllExerciseParams, getLessonExercise } from "./exercises";
import type { CourseVisibilityOptions } from "./courses";

/**
 * The review deck is a spaced-repetition vocabulary set built from the glossary
 * terms a course already teaches. Nothing new is authored: every exercise JSON
 * carries a `glossary` of German term / English meaning pairs, and this file
 * folds them into one deduplicated deck so the reader can review the words they
 * are about to forget. Terms are gathered in lesson order, so the earliest
 * lesson that introduces a word owns it.
 */

export type ReviewCard = {
  /**
   * Stable identity across content edits. German capitalisation is meaningful
   * (a noun is not its lowercase self), so the exact term is the id.
   */
  id: string;
  /** The German word or phrase the reader recalls and types. */
  term: string;
  /** The English meaning shown as the prompt. */
  meaning: string;
  /** An optional teaching note, e.g. a gender that defies intuition. */
  note?: string;
  /** Lesson slugs where the term appears, earliest first. */
  lessons: string[];
};

/**
 * Build the deduplicated vocabulary deck for one course. Returns an empty array
 * for courses without glossary-bearing exercises (system-design, aif-c01), which
 * is how callers decide whether a course has a review deck at all.
 */
export function getReviewDeck(
  courseSlug: string,
  options: CourseVisibilityOptions = {}
): ReviewCard[] {
  const lessonSlugs = getAllExerciseParams(options)
    .filter((param) => param.course === courseSlug)
    .map((param) => param.lesson)
    // Lesson files are zero-padded (01..22), so a lexical sort is curriculum order.
    .sort((a, b) => a.localeCompare(b));

  const byId = new Map<string, ReviewCard>();

  for (const lessonSlug of lessonSlugs) {
    const exercise = getLessonExercise(courseSlug, lessonSlug);
    if (!exercise?.glossary) continue;

    for (const entry of exercise.glossary) {
      const term = entry.term.trim();
      const meaning = entry.meaning.trim();
      if (!term || !meaning) continue;

      const existing = byId.get(term);
      if (existing) {
        if (!existing.lessons.includes(lessonSlug)) {
          existing.lessons.push(lessonSlug);
        }
        continue;
      }

      const note = entry.note?.trim();
      byId.set(term, {
        id: term,
        term,
        meaning,
        ...(note ? { note } : {}),
        lessons: [lessonSlug],
      });
    }
  }

  return [...byId.values()];
}

/** Course slugs that actually have a review deck, for static generation. */
export function getReviewableCourseSlugs(
  options: CourseVisibilityOptions = {}
): string[] {
  const slugs = new Set(
    getAllExerciseParams(options).map((param) => param.course)
  );
  return [...slugs]
    .filter((slug) => getReviewDeck(slug, options).length > 0)
    .sort();
}
