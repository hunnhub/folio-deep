// Builds content/courses/oop-java/checklist.json from docs/oop-java/curriculum.md,
// so the guide's "Curriculum" page (the Topics view, pinned first on the guide)
// always lists every planned lesson. The page marks lessons that are not
// written yet by itself (lib/course-checklist.ts), so this only needs to run
// when the curriculum changes:
//
//   node scripts/oop-checklist.mjs
//
// The lesson gate fails when the committed file is out of date.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CURRICULUM = path.join("docs", "oop-java", "curriculum.md");
export const CHECKLIST_FILE = path.join("content", "courses", "oop-java", "checklist.json");

// Big groups for the page; each holds whole parts of the curriculum.
const GROUPS = [
  { id: "foundations", title: "Foundations", summary: "What an object is, where it lives in memory, and how it guards its own data.", parts: [0, 1, 2] },
  { id: "hierarchies", title: "Inheritance, polymorphism and abstraction", summary: "How classes build on each other, and how one call can run different code.", parts: [3, 4, 5] },
  { id: "class-craft", title: "Writing classes well", summary: "The contracts every class must keep, Java's special class forms, and how types relate.", parts: [6, 7, 8] },
  { id: "design", title: "Design", summary: "The principles that keep code easy to change, and the patterns that put them to work.", parts: [9, 10] },
  { id: "interviews", title: "Interviews", summary: "Machine-coding rounds from requirements to running Java, then a final sprint.", parts: [11, 12] },
];

function plain(text) {
  return text.replace(/\*\*/g, "").replace(/`/g, "").replace(/\s+/g, " ").trim();
}

function capitalized(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function firstSentence(text) {
  const match = /^(.+?[.!?])(\s|$)/.exec(text);
  return match ? match[1] : text;
}

function parseCurriculum(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const parts = [];
  let part = null;
  let lesson = null;
  for (const line of lines) {
    const partHead = /^### Part (\d+) · (.+)$/.exec(line);
    if (partHead) {
      part = { number: Number(partHead[1]), name: partHead[2].trim(), summary: "", lessons: [] };
      parts.push(part);
      lesson = null;
      continue;
    }
    if (/^##? /.test(line)) {
      part = null;
      lesson = null;
      continue;
    }
    if (!part) continue;
    const lessonHead = /^#### (\d{2}) · (.+)$/.exec(line);
    if (lessonHead) {
      lesson = { number: lessonHead[1], title: plain(lessonHead[2]), bullets: {} };
      part.lessons.push(lesson);
      continue;
    }
    if (!lesson) {
      if (line.trim() && !part.summary) part.summary = firstSentence(plain(line));
      continue;
    }
    const slugLine = /^`(\d{2}-[a-z0-9-]+)`(.*)$/.exec(line);
    if (slugLine && !lesson.slug) {
      lesson.slug = slugLine[1];
      const facts = slugLine[2].split(" · ").map((f) => plain(f)).filter(Boolean);
      lesson.weight = facts.find((f) => /^(Core|Common|Depth)$/.test(f));
      lesson.minutes = facts.find((f) => /^\d+ min$/.test(f));
      lesson.pressure = facts.find((f) => f.startsWith("new pressure:"));
      continue;
    }
    const bullet = /^- \*\*([^*]+?):?\*\*:?\s*(.*)$/.exec(line);
    if (bullet) {
      lesson.bullets[bullet[1].replace(/\s*\(.*\)$/, "").trim().toLowerCase()] = bullet[2].trim();
    } else if (/^- /.test(line) && !lesson.bullets.text) {
      lesson.bullets.text = line.slice(2).trim();
    }
  }
  return parts;
}

function itemFor(lesson) {
  const b = lesson.bullets;
  const detail = b.idea
    ? plain(b.idea)
    : lesson.pressure
      ? `${plain(lesson.pressure).replace(/^new pressure: /, "New pressure: ")}. ${b.model ? `Model: ${plain(b.model)}` : ""}`.trim()
      : plain(Object.values(b)[0] ?? lesson.title);
  const asked = b["asked as"] ?? b["asked next"] ?? "";
  const quoted = [...asked.matchAll(/"([^"]+)"/g)].map((m) => plain(m[1]));
  const covers = quoted.length > 0 ? quoted : asked ? [`Asked next: ${plain(asked)}`] : [];
  return {
    id: lesson.slug,
    title: `${lesson.number} · ${lesson.title}`,
    meta: [lesson.weight, lesson.minutes].filter(Boolean).join(" · ") || undefined,
    detail: capitalized(detail),
    href: `/learn/oop-java/${lesson.slug}`,
    covers,
  };
}

export function buildOopChecklist() {
  const parts = parseCurriculum(fs.readFileSync(CURRICULUM, "utf8"));
  const total = parts.reduce((sum, p) => sum + p.lessons.length, 0);
  return {
    title: "The full curriculum",
    description: `All ${total} lessons in the order they are taught, with the interview questions each one prepares you for. Tick a lesson once you have it. Lessons that are not written yet say so.`,
    eyebrow: "Curriculum",
    itemNoun: "lesson",
    completeLabel: "Whole curriculum covered.",
    storageKey: "guide-checklist:oop-java",
    parts: GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      summary: group.summary,
      sections: group.parts
        .map((number) => parts.find((p) => p.number === number))
        .filter(Boolean)
        .map((p) => ({
          id: `part-${p.number}`,
          title: `Part ${p.number} · ${p.name}`,
          summary: p.summary || undefined,
          meta: `${p.lessons.length} lesson${p.lessons.length === 1 ? "" : "s"}`,
          items: p.lessons.map(itemFor),
        })),
    })),
  };
}

export function checklistText() {
  return `${JSON.stringify(buildOopChecklist(), null, 2)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(CHECKLIST_FILE, checklistText(), "utf8");
  const built = buildOopChecklist();
  const count = built.parts.reduce((sum, p) => sum + p.sections.reduce((s, sec) => s + sec.items.length, 0), 0);
  console.log(`Wrote ${CHECKLIST_FILE}: ${count} lessons in ${built.parts.length} groups.`);
}
