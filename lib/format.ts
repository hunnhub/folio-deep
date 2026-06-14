/** Date and text helpers shared across pages, feeds, and structured data. */

const longFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const shortFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function parse(date: string | Date): Date {
  return typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
}

/** e.g. "June 14, 2026" */
export function formatDate(date: string | Date): string {
  return longFormatter.format(parse(date));
}

/** e.g. "Jun 14, 2026" */
export function formatDateShort(date: string | Date): string {
  return shortFormatter.format(parse(date));
}

/** ISO-8601 string for <time dateTime> and metadata. */
export function toISODate(date: string | Date): string {
  return parse(date).toISOString();
}

export function getYear(date: string | Date): number {
  return parse(date).getUTCFullYear();
}

/** Reading time in whole minutes at a calm 200 wpm, floored at one. */
export function readingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
