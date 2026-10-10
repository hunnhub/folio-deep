import fs from "node:fs";
import path from "node:path";

const COURSES_DIR = path.join(process.cwd(), "content", "courses");

// A checklist is the syllabus a guide is measured against: an external,
// authoritative list of requirements. That makes it a different thing from
// tracker.json, which is the guide's own teaching order. Any guide can add a
// checklist.json and get the same UI.

export type ChecklistItem = {
  id: string;
  title: string;
  detail: string;
  /** Short qualifier shown beside the title, e.g. "Items 1-6 - played twice". */
  meta?: string;
  /** Optional lesson in this guide that covers the requirement. */
  href?: string;
  /** Official sub-points the requirement spells out. */
  covers: string[];
  /**
   * Set when href points at a lesson of this guide: false while that lesson
   * is not written yet (no file, or still a draft), so a guide that is being
   * built can show how far along it is.
   */
  written?: boolean;
};

export type ChecklistSection = {
  id: string;
  title: string;
  summary?: string;
  meta?: string;
  items: ChecklistItem[];
};

export type ChecklistPart = {
  id: string;
  title: string;
  summary?: string;
  sections: ChecklistSection[];
};

export type ChecklistSource = {
  label: string;
  href?: string;
};

export type GuideChecklist = {
  title: string;
  description: string;
  storageKey: string;
  /** Kicker above the heading. Defaults to "Exam syllabus". */
  eyebrow?: string;
  /** Singular word for one line of the list. Defaults to "requirement". */
  itemNoun?: string;
  /** Line shown once everything is ticked. Defaults to "Whole syllabus covered." */
  completeLabel?: string;
  source?: ChecklistSource;
  parts: ChecklistPart[];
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

function normalizeItem(value: unknown): ChecklistItem | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = asString(raw.id);
  const title = asString(raw.title);
  const detail = asString(raw.detail);
  if (!id || !title || !detail) return null;

  return {
    id,
    title,
    detail,
    meta: asString(raw.meta),
    href: asString(raw.href),
    covers: asStringArray(raw.covers),
  };
}

function normalizeSection(value: unknown): ChecklistSection | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = asString(raw.id);
  const title = asString(raw.title);
  if (!id || !title || !Array.isArray(raw.items)) return null;

  const items = raw.items.map(normalizeItem).filter(present);
  return items.length > 0
    ? {
        id,
        title,
        summary: asString(raw.summary),
        meta: asString(raw.meta),
        items,
      }
    : null;
}

function normalizePart(value: unknown): ChecklistPart | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = asString(raw.id);
  const title = asString(raw.title);
  if (!id || !title || !Array.isArray(raw.sections)) return null;

  const sections = raw.sections.map(normalizeSection).filter(present);
  return sections.length > 0
    ? { id, title, summary: asString(raw.summary), sections }
    : null;
}

function normalizeSource(value: unknown): ChecklistSource | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const label = asString(raw.label);
  return label ? { label, href: asString(raw.href) } : undefined;
}

function normalizeChecklist(value: unknown): GuideChecklist | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const title = asString(raw.title);
  const description = asString(raw.description);
  const storageKey = asString(raw.storageKey);
  if (!title || !description || !storageKey || !Array.isArray(raw.parts)) {
    return null;
  }

  const parts = raw.parts.map(normalizePart).filter(present);
  return parts.length > 0
    ? {
        title,
        description,
        storageKey,
        eyebrow: asString(raw.eyebrow),
        itemNoun: asString(raw.itemNoun),
        completeLabel: asString(raw.completeLabel),
        source: normalizeSource(raw.source),
        parts,
      }
    : null;
}

/** Total number of tickable lines, for row summaries and progress meters. */
export function countChecklistItems(checklist: GuideChecklist): number {
  return checklist.parts.reduce(
    (total, part) =>
      total +
      part.sections.reduce((sum, section) => sum + section.items.length, 0),
    0
  );
}

/**
 * How many lines link to a lesson of this guide, and how many of those lessons
 * are written. `linked` is 0 for a checklist that never points at its lessons.
 */
export function countWrittenItems(checklist: GuideChecklist): {
  written: number;
  linked: number;
} {
  let written = 0;
  let linked = 0;
  for (const part of checklist.parts) {
    for (const section of part.sections) {
      for (const item of section.items) {
        if (item.written === undefined) continue;
        linked += 1;
        if (item.written) written += 1;
      }
    }
  }
  return { written, linked };
}

/** Whether the lesson an href points at exists in this guide and is not a draft. */
function lessonWritten(courseSlug: string, href: string): boolean | undefined {
  const match = /^\/learn\/([^/?#]+)\/([^/?#]+)/.exec(href);
  if (!match || match[1] !== courseSlug) return undefined;
  const file = path.join(COURSES_DIR, courseSlug, `${match[2]}.md`);
  if (!fs.existsSync(file)) return false;
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, "utf8"))?.[1] ?? "";
  return !/^draft:\s*true\s*$/m.test(frontmatter);
}

function withWrittenStatus(courseSlug: string, checklist: GuideChecklist): GuideChecklist {
  return {
    ...checklist,
    parts: checklist.parts.map((part) => ({
      ...part,
      sections: part.sections.map((section) => ({
        ...section,
        items: section.items.map((item) =>
          item.href ? { ...item, written: lessonWritten(courseSlug, item.href) } : item
        ),
      })),
    })),
  };
}

export function getCourseChecklist(courseSlug: string): GuideChecklist | null {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(courseSlug)) return null;

  const file = path.join(COURSES_DIR, courseSlug, "checklist.json");
  if (!fs.existsSync(file)) return null;

  try {
    const checklist = normalizeChecklist(JSON.parse(fs.readFileSync(file, "utf8")));
    return checklist ? withWrittenStatus(courseSlug, checklist) : null;
  } catch {
    return null;
  }
}
