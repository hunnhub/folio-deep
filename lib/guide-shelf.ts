import fs from "node:fs";
import path from "node:path";
import type { Course } from "./courses";
import type { ProgressLesson } from "./guide-progress";

/**
 * How the guides index is arranged, and what each guide says about its own
 * state. Server only (it reads the curriculum docs from disk).
 *
 * Groups are editorial: which guides belong together and, where it helps a
 * newcomer, which one to open first. A guide missing from every group still
 * appears, under "More guides", so adding a course never hides it.
 */

export type ShelfGroupConfig = {
  id: string;
  title: string;
  note: string;
  /** A first-guide suggestion, shown only while that guide is on the shelf. */
  start?: { slug: string; text: string };
  guides: string[];
};

export const SHELF_GROUPS: ShelfGroupConfig[] = [
  {
    id: "exams",
    title: "Certification prep",
    note: "Each one follows an official AWS exam guide, objective by objective.",
    start: {
      slug: "clf-c02",
      text: "If AWS is new to you, start with Cloud Practitioner.",
    },
    guides: ["clf-c02", "aif-c01"],
  },
  {
    id: "foundations",
    title: "Engineering foundations",
    note: "The ideas underneath everyday software work: how objects behave in memory, how systems hold up under load, and how AI systems are put together.",
    start: {
      slug: "oop-java",
      text: "Preparing for interviews? Object-oriented Java is the place to begin.",
    },
    guides: ["oop-java", "system-design", "ai-engineering"],
  },
  {
    id: "languages",
    title: "Languages",
    note: "German from the very first hello, through to the Goethe A1 exam.",
    guides: ["german-a1"],
  },
];

/** A planned lesson from a guide's curriculum doc. */
export type PlannedLesson = { number: number; title: string };

/** Everything the shelf and the overview show about one guide. */
export type ShelfGuide = {
  slug: string;
  href: string;
  title: string;
  description: string;
  status: Course["status"];
  cover?: string;
  /** Numbered lessons, plus any appendix pages, in reading order. */
  lessons: ProgressLesson[];
  /** How many lessons are written (appendix pages not counted). */
  written: number;
  /** How many lessons the curriculum plans, when a curriculum doc exists. */
  planned: number | null;
  /** Planned lessons not written yet, in order. */
  upcoming: PlannedLesson[];
  /** Parts named in meta.json that have no lessons yet. */
  plannedSections: string[];
  totalReadingTime: number;
};

const DOCS_DIR = path.join(process.cwd(), "docs");
const isProduction = process.env.NODE_ENV === "production";
const planCache = new Map<string, PlannedLesson[] | null>();

/**
 * The lessons a guide's curriculum doc plans, read from
 * `docs/<slug>/curriculum.md`, where each planned lesson is a heading like
 * `#### 15 · Logging, auditing and governance`. Null when the guide has no
 * curriculum doc, so nothing is claimed about how much is left.
 */
export function getPlannedLessons(slug: string): PlannedLesson[] | null {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(slug)) return null;
  if (isProduction && planCache.has(slug)) return planCache.get(slug) ?? null;

  let plan: PlannedLesson[] | null = null;
  const file = path.join(DOCS_DIR, slug, "curriculum.md");
  try {
    if (fs.existsSync(file)) {
      const text = fs.readFileSync(file, "utf8");
      const found = [...text.matchAll(/^#### (\d{1,3}) · (.+?)\s*$/gm)].map(
        (match) => ({
          number: Number.parseInt(match[1], 10),
          title: match[2].replace(/`/g, ""),
        })
      );
      plan = found.length > 0 ? found : null;
    }
  } catch {
    plan = null;
  }
  planCache.set(slug, plan);
  return plan;
}

export function toShelfGuide(course: Course): ShelfGuide {
  const lessons: ProgressLesson[] = course.lessons.map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
    number: lesson.number,
    readingTime: lesson.readingTime,
  }));
  const numbered = course.lessons.filter((lesson) => lesson.number !== null);
  const written = numbered.length;

  // A plan only lines up with lessons that go by their own numbers, which
  // is every guide that has a curriculum doc.
  const plan = getPlannedLessons(course.slug);
  const writtenNumbers = new Set(numbered.map((lesson) => lesson.number));
  const upcoming = plan
    ? plan.filter((lesson) => !writtenNumbers.has(lesson.number))
    : [];
  const planned = plan ? Math.max(plan.length, written) : null;

  return {
    slug: course.slug,
    href: `/learn/${course.slug}`,
    title: course.title,
    description: course.description,
    status: course.status,
    cover: course.cover,
    lessons,
    written,
    planned,
    upcoming,
    plannedSections: course.plannedSections,
    totalReadingTime: course.totalReadingTime,
  };
}

export type ShelfGroup = {
  id: string;
  title: string;
  note?: string;
  start?: string;
  guides: ShelfGuide[];
};

/** The visible courses, arranged into their groups, empty groups dropped. */
export function arrangeShelf(courses: Course[]): ShelfGroup[] {
  const bySlug = new Map(courses.map((course) => [course.slug, course]));
  const placed = new Set<string>();
  const groups: ShelfGroup[] = [];

  for (const group of SHELF_GROUPS) {
    const guides = group.guides
      .map((slug) => bySlug.get(slug))
      .filter((course): course is Course => Boolean(course))
      .map((course) => {
        placed.add(course.slug);
        return toShelfGuide(course);
      });
    if (guides.length === 0) continue;
    groups.push({
      id: group.id,
      title: group.title,
      note: group.note,
      start:
        group.start && bySlug.has(group.start.slug) && guides.length > 1
          ? group.start.text
          : undefined,
      guides,
    });
  }

  const rest = courses.filter((course) => !placed.has(course.slug));
  if (rest.length > 0) {
    groups.push({
      id: "more",
      title: "More guides",
      guides: rest.map(toShelfGuide),
    });
  }
  return groups;
}

/**
 * One sentence on how much of a guide exists, from real counts only:
 * "17 of 43 lessons written so far", "All 72 lessons written", "30 lessons so
 * far, with 2 more parts planned", or just "12 lessons".
 */
export function writtenSentence(guide: ShelfGuide): string {
  const { written, planned, plannedSections } = guide;
  const lessons = (n: number) => `${n} ${n === 1 ? "lesson" : "lessons"}`;

  if (planned !== null) {
    return written >= planned
      ? `All ${lessons(planned)} written`
      : `${written} of ${planned} lessons written so far`;
  }
  if (plannedSections.length > 0) {
    const parts = plannedSections.length;
    return `${lessons(written)} so far, with ${parts} more ${
      parts === 1 ? "part" : "parts"
    } planned`;
  }
  return lessons(written);
}
