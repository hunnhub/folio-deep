/**
 * How a lesson's number is written wherever it is shown: two digits, the way
 * the lessons cite each other ("lesson 03"). Null stays null, for an appendix
 * page that has no number. Safe to import from client components.
 */
export function formatLessonNumber(number: number | null): string | null {
  return number === null ? null : String(number).padStart(2, "0");
}

/**
 * "Lesson 03" for a numbered lesson, or null for an unnumbered one. Pass
 * `lower` for the middle of a sentence ("continue with lesson 03").
 */
export function lessonLabel(
  number: number | null,
  { lower = false }: { lower?: boolean } = {}
): string | null {
  const formatted = formatLessonNumber(number);
  if (formatted === null) return null;
  return `${lower ? "lesson" : "Lesson"} ${formatted}`;
}
