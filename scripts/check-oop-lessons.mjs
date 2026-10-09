// Gate for OOP guide lessons. Run before a lesson is merged:
//
//   node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs [file.md ...]
//
// With no arguments it checks every lesson in content/courses/oop-java.
// Checks: every visual-kit block validates (same validator the page uses),
// frontmatter is complete, the lesson has the guide's fixed shape, lesson
// checks are well formed, links point at real lessons, no em-dashes, no
// banned filler phrases, the prose stays inside the word budget, and every
// piece of Java runs and prints exactly what the lesson shows (see
// scripts/oop-java-runner.mjs; needs JDK 21 or newer, or pass --no-java).
// Exits 1 if anything fails.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { validateVisualKitMarkdown } from "../lib/lesson-blocks/visual-kit/index.ts";
import { checkLessonJava, findJdk } from "./oop-java-runner.mjs";

const COURSE_DIR = path.join("content", "courses", "oop-java");
const CURRICULUM = path.join("docs", "oop-java", "curriculum.md");
const meta = JSON.parse(fs.readFileSync(path.join(COURSE_DIR, "meta.json"), "utf8"));
const slugs = new Set([
  "visual-kit",
  ...[...fs.readFileSync(CURRICULUM, "utf8").matchAll(/^`(\d{2}-[a-z0-9-]+)`/gm)].map((m) => m[1]),
]);

// Prose words per lesson, code and visual data excluded.
const BUDGET = 900;
const BUDGET_OVERRIDES = [
  [/-lld-/, 1400],
  [/^70-rapid-fire/, 2600],
];

// Every concept lesson has the same sections, in this order. The overview,
// the pattern map, the pattern roundup, the LLD lessons and the sprint have
// shapes of their own.
const SHAPE = ["See it", "Code it", "Rules", "Traps", "In the interview", "Check yourself"];
const OPTIONAL = new Set(["Rules"]);
const OWN_SHAPE = /^(?:00|44|60|61|70|71)-|-lld-/;
const PROGRAM_LINES = 25;
const ANSWER_WORDS = 80;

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

  let cursor = -1;
  for (const section of sections.slice(1)) {
    const at = SHAPE.indexOf(section.name);
    if (at === -1) report(file, section.line, `section "${section.name}" is not part of the lesson shape: ${SHAPE.join(", ")}`);
    else if (at <= cursor) report(file, section.line, `section "${section.name}" is out of order or repeated; the order is ${SHAPE.join(", ")}`);
    else cursor = at;
  }
  const names = new Set(sections.map((s) => s.name));
  for (const name of SHAPE) {
    if (!OPTIONAL.has(name) && !names.has(name)) report(file, 1, `missing the "${name}" section`);
  }

  const intro = sections[0];
  const ideas = intro.text.filter((t) => t.value.startsWith("> **The idea:**"));
  if (ideas.length !== 1) report(file, intro.line, 'the intro needs exactly one "> **The idea:** ..." callout before the first section');

  const get = (name) => sections.find((s) => s.name === name);
  const KIT = /^(?:heap-view|dispatch-trace|class-diagram|code-compare|predict-output|sequence-view|state-machine|hash-buckets|thread-timeline)$/;
  const seeIt = get("See it");
  if (seeIt && !seeIt.fences.some((f) => KIT.test(f.lang))) report(file, seeIt.line, '"See it" needs a visual from the kit');

  const code = get("Code it");
  if (code) {
    const programs = code.fences.filter((f) => f.lang === "java" && /title="[^"]+\.java"/.test(f.meta));
    if (programs.length < 1 || programs.length > 3) report(file, code.line, `"Code it" needs 1 to 3 runnable programs (\`\`\`java title="Name.java"), found ${programs.length}`);
    for (const program of programs) {
      const count = program.body.split("\n").length;
      if (count > PROGRAM_LINES) report(file, program.line, `program is ${count} lines; the limit is ${PROGRAM_LINES}`);
    }
  }

  const traps = get("Traps");
  if (traps) {
    const cards = traps.fences.filter((f) => f.lang === "predict-output").length;
    if (cards < 2 || cards > 4) report(file, traps.line, `"Traps" needs 2 to 4 predict-output cards, found ${cards}`);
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

  const checks = get("Check yourself");
  if (checks) {
    const count = checks.fences.filter((f) => f.lang === "lesson-check").length;
    if (count !== 3) report(file, checks.line, `"Check yourself" needs exactly 3 lesson-check blocks, found ${count}`);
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
  const shout = /!(?!\[)/.exec(prose.replace(/`[^`\n]*`/g, (code) => " ".repeat(code.length)));
  if (isLesson && shout) report(file, bodyLine(shout.index), "exclamation mark in prose; state it plainly");

  if (isLesson) {
    const words = wordCount(prose);
    const budget = BUDGET_OVERRIDES.find(([pattern]) => pattern.test(slug))?.[1] ?? BUDGET;
    if (words > budget) report(file, 1, `prose is ${words} words, the budget is ${budget}`);
    if (!OWN_SHAPE.test(slug)) checkShape(file, raw, bodyLine(0));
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
