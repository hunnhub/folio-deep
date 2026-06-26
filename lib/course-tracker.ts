import fs from "node:fs";
import path from "node:path";

const COURSES_DIR = path.join(process.cwd(), "content", "courses");

export type CourseTrackerTopic = {
  id: string;
  title: string;
  description: string;
  href?: string;
  weight?: string;
  status?: string;
  objectives: string[];
  services?: string[];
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

export function getCourseTracker(courseSlug: string): CourseTracker | null {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(courseSlug)) return null;

  const file = path.join(COURSES_DIR, courseSlug, "tracker.json");
  if (!fs.existsSync(file)) return null;

  try {
    return normalizeTracker(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch {
    return null;
  }
}
