// Gate for OOP guide lessons. Run before a lesson is merged:
//
//   node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs [file.md ...]
//
// With no arguments it checks every lesson in content/courses/oop-java.
// Checks: every visual-kit block validates (same validator the page uses),
// frontmatter is complete, the lesson has the guide's shape (see
// docs/oop-java/authoring.md), lesson checks are well formed, links point at
// real lessons, the curriculum page is up to date, no em-dashes, no banned
// filler phrases, the prose stays inside the word budget, and every piece of
// Java runs and prints exactly what the lesson shows (see
// scripts/oop-java-runner.mjs; needs JDK 21 or newer, or pass --no-java).
// Exits 1 if anything fails.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { validateVisualKitMarkdown } from "../lib/lesson-blocks/visual-kit/index.ts";
import { checkLessonJava, fencesOf, findJdk, programsOf } from "./oop-java-runner.mjs";
import { CHECKLIST_FILE, checklistText } from "./oop-checklist.mjs";

const COURSE_DIR = path.join("content", "courses", "oop-java");
const CURRICULUM = path.join("docs", "oop-java", "curriculum.md");
const meta = JSON.parse(fs.readFileSync(path.join(COURSE_DIR, "meta.json"), "utf8"));
const slugs = new Set([
  "visual-kit",
  ...[...fs.readFileSync(CURRICULUM, "utf8").matchAll(/^`(\d{2}-[a-z0-9-]+)`/gm)].map((m) => m[1]),
]);

// Prose words per lesson, code and visual data excluded. Lessons teach in
// full sentences, so this is a ceiling against padding, not a target.
const BUDGET = 1800;
const BUDGET_OVERRIDES = [
  [/-lld-/, 2600],
  [/^70-rapid-fire/, 2600],
];

// A concept lesson opens with an intro and one [!IDEA] callout, teaches in
// two or more sections with headings of its own, and always ends with these
// sections in this order. The overview, the pattern map, the pattern roundup,
// the LLD lessons and the sprint have shapes of their own.
const CLOSING = ["Common mistakes", "In the interview", "Key takeaways", "Test your knowledge"];
const OWN_SHAPE = /^(?:00|44|60|61|70|71)-|-lld-/;
const PROGRAM_LINES = 30;
const ANSWER_WORDS = 100;
const MAX_CALLOUTS = 6;

// Characters of code that fit on one line without scrolling at desktop width,
// measured in the rendered page: the heap view's code column, two code-compare
// panes side by side, and full-width code everywhere else.
const WIDTH = { heap: 48, twoPanes: 50, full: 84 };

// U+2014, spelled by code point so this file never contains one.
const EM_DASH = String.fromCharCode(0x2014);

const BANNED = [
  /\bin this lesson\b/i,
  /\blet'?s dive\b/i,
  /\bdive (?:in|into|deep)\b/i,
  /\bdelve\b/i,
  /\bin conclusion\b/i,
  /\bto summari[sz]e\b/i,
  /\bin today'?s\b/i,
  /\bit'?s worth noting\b/i,
  /\bunlock the power\b/i,
  /\bgame[- ]changer\b/i,
];

const args = process.argv.slice(2);
const skipJava = args.includes("--no-java");
const files = args.filter((a) => !a.startsWith("--")).length
  ? args.filter((a) => !a.startsWith("--"))
  : fs
      .readdirSync(COURSE_DIR)
      .filter((f) => f.endsWith(".md"))
      .map((f) => path.join(COURSE_DIR, f));

let failures = 0;

function report(file, line, message) {
  failures += 1;
  console.log(`${file}:${line}  ${message}`);
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

function wordCount(text) {
  return text
    .replace(/\]\([^)]*\)/g, "] ") // link targets are not words
    .replace(/^> \[![A-Z]+\]/gm, " ") // callout markers
    .replace(/`[^`]*`/g, " x ")
    .replace(/[#>*_|[\]()-]/g, " ")
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** Code lines must fit their box at desktop width; a scrolled-off line end hides the point. */
function checkWidths(file, raw) {
  const tooWide = (line, what, code, max) => {
    const lines = (Array.isArray(code) ? code : String(code ?? "").split("\n")).map(String);
    lines.forEach((text, i) => {
      if (text.length > max) report(file, line, `${what}, code line ${i + 1} is ${text.length} characters; ${max} fit without scrolling`);
    });
  };
  for (const match of raw.matchAll(/^```(\S+)[^\n]*\n([\s\S]*?)^```[ \t]*$/gm)) {
    const [, lang, body] = match;
    const line = lineOf(raw, match.index);
    if (lang === "java") {
      tooWide(line, "java block", body.replace(/\n$/, ""), WIDTH.full);
      continue;
    }
    if (!["heap-view", "code-compare", "predict-output", "dispatch-trace"].includes(lang)) continue;
    let spec;
    try {
      spec = JSON.parse(body);
    } catch {
      continue;
    }
    if (lang === "heap-view") tooWide(line, lang, spec.code, WIDTH.heap);
    if (lang === "predict-output" || lang === "dispatch-trace") tooWide(line, lang, spec.code, WIDTH.full);
    if (lang === "code-compare" && Array.isArray(spec.panes)) {
      const max = spec.panes.length === 2 ? WIDTH.twoPanes : WIDTH.full;
      spec.panes.forEach((pane, p) => tooWide(line, `code-compare pane ${p + 1}`, pane?.code, max));
    }
  }
}

const LESSON_CHECK = /^```lesson-check[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;

// Lesson-check ids across the whole guide (progress is stored per id), as
// file name -> how many times each file uses the id. A file being checked
// replaces the course's copy of the same name.
const checkIds = new Map();
function countCheckIds(name, text) {
  for (const match of text.replace(/\r\n?/g, "\n").matchAll(LESSON_CHECK)) {
    let id;
    try {
      id = JSON.parse(match[1]).id;
    } catch {
      continue;
    }
    if (typeof id !== "string") continue;
    const uses = checkIds.get(id) ?? new Map();
    uses.set(name, (uses.get(name) ?? 0) + 1);
    checkIds.set(id, uses);
  }
}
for (const name of fs.readdirSync(COURSE_DIR).filter((f) => f.endsWith(".md"))) {
  const checked = files.find((f) => path.basename(f) === name);
  countCheckIds(name, fs.readFileSync(checked ?? path.join(COURSE_DIR, name), "utf8"));
}
for (const file of files.filter((f) => !fs.existsSync(path.join(COURSE_DIR, path.basename(f))))) {
  countCheckIds(path.basename(file), fs.readFileSync(file, "utf8"));
}

function checkLessonCheck(file, line, body) {
  let spec;
  try {
    spec = JSON.parse(body);
  } catch (error) {
    return report(file, line, `lesson-check is not valid JSON: ${error.message}`);
  }
  const slug = path.basename(file, ".md");
  const number = slug.slice(0, 2);
  if (/^\d{2}$/.test(number) && !String(spec.id ?? "").startsWith(`oop-${number}-`)) {
    report(file, line, `lesson-check id should start with "oop-${number}-"`);
  }
  const uses = checkIds.get(spec.id) ?? new Map();
  const total = [...uses.values()].reduce((a, b) => a + b, 0);
  if (total > 1) {
    const where = [...uses.keys()].map((name) => (name === path.basename(file) ? "this lesson" : name));
    report(file, line, `lesson-check id "${spec.id}" is used ${total} times (${where.join(", ")}); ids must be unique across the guide`);
  }
  const options = Array.isArray(spec.options) ? spec.options : [];
  const ids = options.map((o) => o?.id);
  if (typeof spec.question !== "string" || !spec.question.trim()) report(file, line, "lesson-check needs a question");
  if (options.length < 2 || options.length > 4) report(file, line, "lesson-check needs 2 to 4 options");
  if (new Set(ids).size !== ids.length || ids.some((id) => typeof id !== "string")) {
    report(file, line, "lesson-check options need distinct string ids");
  }
  if (!ids.includes(spec.correctOptionId)) report(file, line, "lesson-check correctOptionId must be one of the option ids");
  options.forEach((o, i) => {
    if (typeof o?.text !== "string" || !o.text.trim()) report(file, line, `lesson-check option ${i + 1} needs text`);
    if (typeof o?.feedback !== "string" || !o.feedback.trim()) report(file, line, `lesson-check option ${i + 1} needs feedback`);
  });
}

/** The fixed lesson shape: sections in order, the idea callout, and what each section holds. */
function checkShape(file, raw, bodyStart) {
  const lines = raw.split("\n");
  const sections = [];
  let current = { name: "(intro)", line: bodyStart, fences: [], text: [] };
  sections.push(current);
  for (let i = bodyStart - 1; i < lines.length; i += 1) {
    const fence = /^```(\S*)[ \t]*(.*)$/.exec(lines[i]);
    if (fence) {
      let j = i + 1;
      while (j < lines.length && !/^```[ \t]*$/.test(lines[j])) j += 1;
      current.fences.push({ lang: fence[1], meta: fence[2], line: i + 1, body: lines.slice(i + 1, j).join("\n") });
      i = j;
      continue;
    }
    const h2 = /^## (.+)$/.exec(lines[i]);
    if (h2) {
      current = { name: h2[1].trim(), line: i + 1, fences: [], text: [] };
      sections.push(current);
      continue;
    }
    current.text.push({ line: i + 1, value: lines[i] });
  }

  // The closing sections are fixed and come last, in order; everything
  // before them is the lesson's own teaching, with headings it chooses.
  const names = sections.slice(1).map((s) => s.name);
  const closingAt = names.indexOf(CLOSING[0]);
  const tail = closingAt === -1 ? [] : names.slice(closingAt);
  if (tail.join("|") !== CLOSING.join("|")) {
    report(file, closingAt === -1 ? 1 : sections[closingAt + 1].line, `the lesson must end with these sections, in this order: ${CLOSING.join(", ")}`);
  }
  const teaching = sections.slice(1, closingAt === -1 ? undefined : closingAt + 1);
  for (const section of teaching) {
    if (CLOSING.includes(section.name)) report(file, section.line, `"${section.name}" belongs in the closing sections only`);
  }
  if (teaching.length < 2) report(file, bodyStart, "teach in at least two sections (## headings) before \"Common mistakes\"");
  const seen = new Set();
  for (const section of sections.slice(1)) {
    if (seen.has(section.name)) report(file, section.line, `section "${section.name}" appears twice`);
    seen.add(section.name);
  }

  const intro = sections[0];
  const ideas = intro.text.filter((t) => /^> \[!IDEA\]/.test(t.value));
  if (ideas.length !== 1) report(file, intro.line, 'the intro needs exactly one "> [!IDEA]" callout before the first section');
  const callouts = sections
    .flatMap((s) => s.text)
    .filter((t) => /^> \[!(?:TIP|NOTE|WARNING|INTERVIEW)\]/.test(t.value)).length;
  if (callouts > MAX_CALLOUTS) report(file, bodyStart, `${callouts} callouts; at most ${MAX_CALLOUTS}, or they stop standing out`);

  const get = (name) => sections.find((s) => s.name === name);
  const KIT = /^(?:heap-view|dispatch-trace|class-diagram|code-compare|predict-output|sequence-view|state-machine|hash-buckets|thread-timeline)$/;
  const before = [intro, ...teaching];
  if (!before.some((s) => s.fences.some((f) => KIT.test(f.lang) && f.lang !== "predict-output"))) {
    report(file, bodyStart, "the teaching sections need at least one visual from the kit");
  }

  const endOfTeaching = closingAt === -1 ? Infinity : sections[closingAt + 1].line;
  const programs = programsOf(fencesOf(raw)).filter((p) => p.line > bodyStart && p.line < endOfTeaching);
  if (programs.length < 1) report(file, bodyStart, 'teach with at least one runnable program (```java title="Name.java" and its Output)');
  for (const program of programs) {
    for (const part of program.files) {
      const count = part.body.split("\n").length;
      if (count > PROGRAM_LINES) report(file, part.line, `${part.name} is ${count} lines; the limit is ${PROGRAM_LINES} per file (split it into tabs)`);
    }
  }

  const mistakes = get("Common mistakes");
  if (mistakes) {
    const cards = mistakes.fences.filter((f) => f.lang === "predict-output").length;
    if (cards < 2 || cards > 4) report(file, mistakes.line, `"Common mistakes" needs 2 to 4 predict-output cards, found ${cards}`);
  }

  const takeaways = get("Key takeaways");
  if (takeaways) {
    const bullets = takeaways.text.filter((t) => /^- /.test(t.value)).length;
    if (bullets < 3 || bullets > 6) report(file, takeaways.line, `"Key takeaways" needs 3 to 6 bullets, found ${bullets}`);
  }

  const interview = get("In the interview");
  if (interview) {
    const questions = interview.text.filter((t) => t.value.startsWith("### "));
    if (questions.length === 0) report(file, interview.line, '"In the interview" needs at least one ### question');
    // The model answer is the first paragraph after each question.
    for (const question of questions) {
      const after = interview.text.filter((t) => t.line > question.line);
      const start = after.findIndex((t) => t.value.trim());
      const paragraph = [];
      for (const t of after.slice(Math.max(start, 0))) {
        if (!t.value.trim()) break;
        paragraph.push(t.value);
      }
      const words = wordCount(paragraph.join(" "));
      if (words > ANSWER_WORDS) report(file, question.line, `model answer is ${words} words; the limit is ${ANSWER_WORDS}`);
    }
  }

  const checks = get("Test your knowledge");
  if (checks) {
    const count = checks.fences.filter((f) => f.lang === "lesson-check").length;
    if (count !== 3) report(file, checks.line, `"Test your knowledge" needs exactly 3 lesson-check blocks, found ${count}`);
  }
}

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
  const slug = path.basename(file, ".md");
  const isLesson = /^\d{2}-/.test(slug);
  const { data, content } = matter(raw);
  const bodyOffset = raw.length - content.length;
  const bodyLine = (index) => lineOf(raw, bodyOffset + index);

  // Frontmatter.
  if (isLesson) {
    if (!slugs.has(slug)) report(file, 1, `"${slug}" is not a lesson slug in ${CURRICULUM}`);
    if (typeof data.title !== "string" || !data.title.trim()) report(file, 1, "frontmatter: title is missing");
    if (typeof data.description !== "string" || !data.description.trim()) report(file, 1, "frontmatter: description is missing");
    if (!meta.sections.includes(data.section)) report(file, 1, `frontmatter: section "${data.section}" is not in meta.json`);
    if (!Number.isInteger(data.order)) report(file, 1, "frontmatter: order must be a whole number");
    else if (data.order !== Number.parseInt(slug, 10)) report(file, 1, `frontmatter: order should be ${Number.parseInt(slug, 10)}, the lesson number`);
  }

  // Visual kit blocks.
  for (const problem of validateVisualKitMarkdown(content)) {
    report(file, bodyLine(0) + problem.line - 1, `${problem.kind} #${problem.index} is invalid:\n${problem.message}`);
  }

  // Lesson checks: a malformed one would silently render as a code block.
  for (const match of raw.matchAll(LESSON_CHECK)) {
    checkLessonCheck(file, lineOf(raw, match.index), match[1]);
  }

  if (isLesson) checkWidths(file, raw);

  // Links to other lessons must use real slugs (later lessons may not exist yet).
  for (const match of raw.matchAll(/\]\(\/learn\/oop-java\/([^)#\s]+)/g)) {
    if (!slugs.has(match[1])) report(file, lineOf(raw, match.index), `link to unknown lesson "${match[1]}"`);
  }

  // Em-dashes anywhere, including code and visual data.
  raw.split("\n").forEach((text, i) => {
    if (text.includes(EM_DASH)) report(file, i + 1, "em-dash; use a comma, colon, parentheses or a period");
  });

  // Prose only from here: drop fenced blocks.
  const prose = content.replace(/^```[\s\S]*?^```[ \t]*$/gm, (block) => block.replace(/[^\n]/g, " "));
  for (const pattern of BANNED) {
    const found = pattern.exec(prose);
    if (found) report(file, bodyLine(found.index), `banned phrase "${found[0]}"`);
  }
  const shout = /!(?!\[)/.exec(
    prose
      .replace(/`[^`\n]*`/g, (code) => " ".repeat(code.length))
      .replace(/^> \[![A-Z]+\]/gm, (marker) => " ".repeat(marker.length))
  );
  if (isLesson && shout) report(file, bodyLine(shout.index), "exclamation mark in prose; state it plainly");

  if (isLesson) {
    const words = wordCount(prose);
    const budget = BUDGET_OVERRIDES.find(([pattern]) => pattern.test(slug))?.[1] ?? BUDGET;
    if (words > budget) report(file, 1, `prose is ${words} words, the budget is ${budget}`);
    if (!OWN_SHAPE.test(slug)) checkShape(file, raw, bodyLine(0));
  }
}

// The curriculum page (the guide's Topics view) must list what the curriculum plans.
{
  const current = fs.existsSync(CHECKLIST_FILE) ? fs.readFileSync(CHECKLIST_FILE, "utf8").replace(/\r\n?/g, "\n") : "";
  if (current !== checklistText()) {
    report(CHECKLIST_FILE, 1, `out of date with ${CURRICULUM}; run: node scripts/oop-checklist.mjs`);
  }
}

// Java: every program, card and visual runs and prints what the lesson shows.
if (!skipJava) {
  const jdk = findJdk();
  if (!jdk || jdk.version < 21) {
    report(
      "java",
      0,
      `the Java check needs JDK 21 or newer (found ${jdk ? `JDK ${jdk.version} at ${jdk.home}` : "none"}). Set OOP_JDK to a JDK home, or pass --no-java to skip it.`
    );
  } else {
    // Lessons only: the showcase borrows the cast without declaring it.
    const lessons = files.filter((f) => /^\d{2}-/.test(path.basename(f)));
    const { problems, warnings, release } = await checkLessonJava(lessons, jdk);
    for (const p of problems) report(p.file, p.line, p.message);
    for (const w of warnings) console.log(`warning: ${w}`);
    console.log(`Java: JDK ${jdk.version} at ${jdk.home}, compiled for release ${release}.`);
  }
}

if (failures > 0) {
  console.log(`\n${failures} problem${failures === 1 ? "" : "s"} in ${files.length} file${files.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`OK: ${files.length} file${files.length === 1 ? "" : "s"} checked.`);
