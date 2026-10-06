/** Date and text helpers shared across pages, feeds, and structured data. */

import { localeInfo, type Locale } from "./i18n/config";

function dateFormatter(locale: Locale, month: "long" | "short") {
  return new Intl.DateTimeFormat(localeInfo[locale].intl, {
    year: "numeric",
    month,
    day: "numeric",
    timeZone: "UTC",
  });
}

const longFormatters: Record<Locale, Intl.DateTimeFormat> = {
  en: dateFormatter("en", "long"),
  de: dateFormatter("de", "long"),
};

const shortFormatters: Record<Locale, Intl.DateTimeFormat> = {
  en: dateFormatter("en", "short"),
  de: dateFormatter("de", "short"),
};

function parse(date: string | Date): Date {
  return typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
}

/** e.g. "June 14, 2026", or "14. Juni 2026" in German. */
export function formatDate(date: string | Date, locale: Locale = "en"): string {
  return longFormatters[locale].format(parse(date));
}

/** e.g. "Jun 14, 2026", or "14. Juni 2026" in German. */
export function formatDateShort(
  date: string | Date,
  locale: Locale = "en"
): string {
  return shortFormatters[locale].format(parse(date));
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

/* ── CV periods ──────────────────────────────────────────────────────────── */

/**
 * A point on a CV timeline: "2025-01" for a month, "2021" for a year.
 * `null` as an end means the entry is still running.
 */
export type CvDate = string;

const monthFormatters: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }),
  de: new Intl.DateTimeFormat("de-DE", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }),
};

const present: Record<Locale, string> = { en: "Present", de: "heute" };

function parseCvDate(value: CvDate): { year: number; month: number | null } {
  const [year, month] = value.split("-").map(Number);
  return { year, month: month ? month : null };
}

/** "Jan 2025" or "2021"; "Jan. 2025" in German. */
export function formatCvDate(value: CvDate, locale: Locale = "en"): string {
  const { year, month } = parseCvDate(value);
  if (month === null) return String(year);
  return monthFormatters[locale].format(new Date(Date.UTC(year, month - 1, 1)));
}

/**
 * "Jan 2025 - Present" in English. German uses its own convention, an
 * en-dash range ending in "heute": "Jan. 2025 – heute".
 */
export function formatPeriod(
  start: CvDate,
  end: CvDate | null,
  locale: Locale = "en"
): string {
  const to = end === null ? present[locale] : formatCvDate(end, locale);
  const separator = locale === "de" ? " – " : " - ";
  return `${formatCvDate(start, locale)}${separator}${to}`;
}

/**
 * Length of a role the way CVs count it: both the first and the last month
 * are included, so Jan 2025 to Apr 2026 is "1 yr 4 mos". A running role is
 * measured up to the current month, which for a static page is the build.
 */
export function formatDuration(
  start: CvDate,
  end: CvDate | null,
  locale: Locale = "en",
  now: Date = new Date()
): string {
  const from = parseCvDate(start);
  const to = end
    ? parseCvDate(end)
    : { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  const months = Math.max(
    1,
    (to.year - from.year) * 12 + ((to.month ?? 12) - (from.month ?? 1)) + 1
  );
  const years = Math.floor(months / 12);
  const rest = months % 12;

  const parts =
    locale === "de"
      ? [
          years > 0 ? `${years} ${years === 1 ? "Jahr" : "Jahre"}` : "",
          rest > 0 ? `${rest} ${rest === 1 ? "Monat" : "Monate"}` : "",
        ]
      : [
          years > 0 ? `${years} ${years === 1 ? "yr" : "yrs"}` : "",
          rest > 0 ? `${rest} ${rest === 1 ? "mo" : "mos"}` : "",
        ];
  return parts.filter(Boolean).join(" ");
}
