import fs from "node:fs";
import path from "node:path";
import { exerciseHref, getLessonExerciseSummary } from "./exercises";

const COURSES_DIR = path.join(process.cwd(), "content", "courses");

export type CourseTrackerExercise = {
  href: string;
  title: string;
  questionCount: number;
  estimatedMinutes: number;
  variantCount: number;
};

export type CourseTrackerTopic = {
  id: string;
  title: string;
  description: string;
  href?: string;
  weight?: string;
  status?: string;
  objectives: string[];
  services?: string[];
  exercise?: CourseTrackerExercise;
};

export type CourseTrackerGroup = {
  id: string;
  title: string;
  summary: string;
  accent?: string;
  topics: CourseTrackerTopic[];
};

export type CourseTracker = {
  title: string;
  description: string;
  storageKey?: string;
  groups: CourseTrackerGroup[];
};

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];
}

function present<T>(value: T | null): value is T {
  return value !== null;
}

function normalizeTopic(value: unknown): CourseTrackerTopic | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = asString(raw.id);
  const title = asString(raw.title);
  const description = asString(raw.description);
  if (!id || !title || !description) return null;

  return {
    id,
    title,
    description,
    href: asString(raw.href),
    weight: asString(raw.weight),
    status: asString(raw.status),
    objectives: asStringArray(raw.objectives),
    services: asStringArray(raw.services),
  };
}

function normalizeTracker(value: unknown): CourseTracker | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const title = asString(raw.title);
  const description = asString(raw.description);
  if (!title || !description || !Array.isArray(raw.groups)) return null;

  const groups = raw.groups
    .map((group): CourseTrackerGroup | null => {
      if (!group || typeof group !== "object") return null;
      const g = group as Record<string, unknown>;
      const id = asString(g.id);
      const groupTitle = asString(g.title);
      const summary = asString(g.summary);
      if (!id || !groupTitle || !summary || !Array.isArray(g.topics)) {
        return null;
      }

      return {
        id,
        title: groupTitle,
        summary,
        accent: asString(g.accent),
        topics: g.topics.map(normalizeTopic).filter(present),
      };
    })
    .filter(present)
    .filter((group) => group.topics.length > 0);

  return groups.length > 0
    ? {
        title,
        description,
        storageKey: asString(raw.storageKey),
        groups,
      }
    : null;
}

// Topics link to lessons by href (e.g. /learn/<course>/<lesson>). Pull the
// lesson slug back out so we can ask whether that lesson ships an exercise.
function lessonSlugFromHref(href: string, courseSlug: string): string | null {
  const parts = href.split(/[?#]/)[0].split("/").filter(Boolean);
  const learnAt = parts.indexOf("learn");
  if (learnAt === -1 || parts[learnAt + 1] !== courseSlug) return null;
  return parts[learnAt + 2] ?? null;
}

// Attach a lightweight exercise summary to any topic whose lesson has one, so
// the tracker can offer an "attempt exercise" action without a second fetch.
function withExercises(
  courseSlug: string,
  tracker: CourseTracker
): CourseTracker {
  return {
    ...tracker,
    groups: tracker.groups.map((group) => ({
      ...group,
      topics: group.topics.map((topic) => {
        if (!topic.href) return topic;
        const lessonSlug = lessonSlugFromHref(topic.href, courseSlug);
        if (!lessonSlug) return topic;
        const summary = getLessonExerciseSummary(courseSlug, lessonSlug);
        if (!summary) return topic;
        return {
          ...topic,
          exercise: {
            href: exerciseHref(courseSlug, lessonSlug),
            title: summary.title,
            questionCount: summary.questionCount,
            estimatedMinutes: summary.estimatedMinutes,
            variantCount: summary.variantCount,
          },
        };
      }),
    })),
  };
}

export function getCourseTracker(courseSlug: string): CourseTracker | null {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(courseSlug)) return null;

  const file = path.join(COURSES_DIR, courseSlug, "tracker.json");
  if (!fs.existsSync(file)) return null;

  try {
    const tracker = normalizeTracker(JSON.parse(fs.readFileSync(file, "utf8")));
    return tracker ? withExercises(courseSlug, tracker) : null;
  } catch {
    return null;
  }
}
