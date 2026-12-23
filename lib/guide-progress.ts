/**
 * Where a reader stands in one guide, worked out from what this browser
 * already knows: the lessons they marked complete (use-course-progress) and
 * the last lesson they actually read (use-guide-bookmarks). Pure, so the
 * shelf and the guide overview always agree. Safe to import from client
 * components.
 */

export type ProgressLesson = {
  slug: string;
  title: string;
  number: number | null;
  readingTime: number;
};

export type GuideBookmark = { lesson: string; at: number };

export type GuideState =
  /** Nothing read or completed yet. `next` is the first lesson. */
  | { kind: "new"; done: 0; next: ProgressLesson | null }
  /** The last lesson they read is not finished: pick it back up. */
  | { kind: "reading"; done: number; next: ProgressLesson }
  /** The last lesson they touched is done: this is the one after it. */
  | { kind: "next"; done: number; next: ProgressLesson }
  /** Every written lesson is complete. */
  | { kind: "finished"; done: number; next: null };

export function guideState(
  lessons: ProgressLesson[],
  completed: readonly string[],
  bookmark?: GuideBookmark | null
): GuideState {
  const known = new Set(lessons.map((lesson) => lesson.slug));
  const finished = new Set(completed.filter((slug) => known.has(slug)));
  const done = finished.size;
  const marked =
    bookmark && known.has(bookmark.lesson) ? bookmark.lesson : null;

  if (done === 0 && !marked) {
    return { kind: "new", done: 0, next: lessons[0] ?? null };
  }
  if (lessons.length > 0 && done === lessons.length) {
    return { kind: "finished", done, next: null };
  }

  const bySlug = (slug: string) =>
    lessons.find((lesson) => lesson.slug === slug) ?? null;

  if (marked && !finished.has(marked)) {
    const reading = bySlug(marked);
    if (reading) return { kind: "reading", done, next: reading };
  }

  // Continue after the lesson they touched last: the bookmark if it is done,
  // otherwise the most recently completed lesson (completion order is kept).
  const anchor =
    marked ?? [...completed].reverse().find((slug) => known.has(slug));
  const from = lessons.findIndex((lesson) => lesson.slug === anchor);
  const next =
    lessons.slice(from + 1).find((lesson) => !finished.has(lesson.slug)) ??
    lessons.find((lesson) => !finished.has(lesson.slug));

  return next
    ? { kind: "next", done, next }
    : { kind: "finished", done, next: null };
}

/** "about 20 minutes", "about an hour", "about 6 hours". */
export function readingTimePhrase(minutes: number): string {
  if (minutes < 55) return `about ${Math.max(1, minutes)} minutes`;
  if (minutes < 90) return "about an hour";
  return `about ${Math.round(minutes / 60)} hours`;
}
