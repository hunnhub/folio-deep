// Gate for CLF-C02 guide lessons. Run before a lesson is merged:
//
//   node --import ./scripts/ts-loader.mjs scripts/check-clf-lessons.mjs [file.md ...]
//
// With no arguments it checks every lesson in content/courses/clf-c02.
// Checks: every cloud-kit block validates (same validator the page uses),
// frontmatter is complete, the lesson has the guide's shape (see
// docs/clf-c02/authoring.md), the Check yourself questions form one deck,
// figures exist and have alt text, links point at real lessons, the practice
// set is a complete exam-style exercise (a malformed question would be
// dropped silently by lib/exercises.ts), no em or en dashes, no filler
// phrases, no exclamation marks, and the prose stays inside its budget.
// Exits 1 if anything fails.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { validateCloudKitMarkdown } from "../lib/lesson-blocks/cloud-kit/index.ts";

const COURSE_DIR = path.join("content", "courses", "clf-c02");
const ASSETS_DIR = path.join(COURSE_DIR, "assets");
const EXERCISES_DIR = path.join(COURSE_DIR, "exercises");
const meta = JSON.parse(fs.readFileSync(path.join(COURSE_DIR, "meta.json"), "utf8"));
const lessonFiles = fs.readdirSync(COURSE_DIR).filter((f) => /^\d{2}-.*\.md$/.test(f));

// Spelled by code point so this file never contains them.
const DASHES = [String.fromCharCode(0x2014), String.fromCharCode(0x2013)];

// Prose words per lesson, fenced blocks excluded. A ceiling against padding,
// not a target: lesson 01 needs about 1,350, with much of its teaching in blocks.
const BUDGET = 2400;

// The exam guide's task statements: domain -> how many tasks it has.
const TASKS = { 1: 4, 2: 4, 3: 8, 4: 3 };
const COUNT_WORDS = ["", "ONE", "TWO", "THREE"];

// A concept lesson opens with an intro and one [!IDEA] callout, teaches in
// two or more sections with headings of its own, and ends with these.
const CLOSING = ["How the exam asks it", "Key takeaways", "Check yourself"];
// Lesson 00, the checkpoints and the exam sprint have shapes of their own.
const OWN_SHAPE = /^(?:00|07|17|31|36|37|38|39|40|41|42)-/;
const CHECKPOINT = /^(?:07|17|31|36)-/;
const MOCK = /^(?:40|41|42)-/;
const MAX_CALLOUTS = 5;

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
  /\bseamless(?:ly)?\b/i,
  /\brobust\b/i,
  /\bleverag(?:e|es|ing)\b/i,
  /\bcutting[- ]edge\b/i,
  /\bnavigat(?:e|ing) the\b/i,
];

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const files = args.length ? args : lessonFiles.map((f) => path.join(COURSE_DIR, f));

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
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // figures: alt text is not prose
    .replace(/\]\([^)]*\)/g, "] ")
    .replace(/^> \[![A-Z]+\]/gm, " ")
    .replace(/`[^`]*`/g, " x ")
    .replace(/[#>*_|[\]()-]/g, " ")
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

function sectionsOf(raw, bodyStart) {
  const lines = raw.split("\n");
  const sections = [];
  let current = { name: "(intro)", line: bodyStart, fences: [], text: [] };
  sections.push(current);
  for (let i = bodyStart - 1; i < lines.length; i += 1) {
    const fence = /^```(\S*)[ \t]*(.*)$/.exec(lines[i]);
    if (fence) {
      let j = i + 1;
      while (j < lines.length && !/^```[ \t]*$/.test(lines[j])) j += 1;
      current.fences.push({ lang: fence[1], line: i + 1, end: j + 1 });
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
  return sections;
}

/** Inline exam-question fences directly after each other, with only blank lines between. */
function oneDeck(raw, fences) {
  const lines = raw.split("\n");
  for (let k = 1; k < fences.length; k += 1) {
    const between = lines.slice(fences[k - 1].end, fences[k].line - 1);
    if (between.some((l) => l.trim())) return false;
  }
  return true;
}

function checkShape(file, raw, bodyStart) {
  const sections = sectionsOf(raw, bodyStart);
  const names = sections.slice(1).map((s) => s.name);
  const closingAt = names.indexOf(CLOSING[0]);
  const tail = closingAt === -1 ? [] : names.slice(closingAt);
  if (tail.join("|") !== CLOSING.join("|")) {
    report(file, closingAt === -1 ? bodyStart : sections[closingAt + 1].line, `the lesson must end with these sections, in this order: ${CLOSING.join(", ")}`);
  }
  const teaching = sections.slice(1, closingAt === -1 ? undefined : closingAt + 1);
  if (teaching.length < 2) report(file, bodyStart, 'teach in at least two sections (## headings) before "How the exam asks it"');
  if (teaching.length > 5) report(file, bodyStart, `${teaching.length} teaching sections; two to four keep a lesson in one sitting`);
  const seen = new Set();
  for (const section of sections.slice(1)) {
    if (seen.has(section.name)) report(file, section.line, `section "${section.name}" appears twice`);
    seen.add(section.name);
  }

  const intro = sections[0];
  if (intro.text.filter((t) => /^> \[!IDEA\]/.test(t.value)).length !== 1) {
    report(file, intro.line, 'the intro needs exactly one "> [!IDEA]" callout before the first section');
  }
  const all = sections.flatMap((s) => s.text);
  if (all.filter((t) => /^> \[!IDEA\]/.test(t.value)).length > 1) report(file, bodyStart, "only the intro has an [!IDEA] callout");
  const callouts = all.filter((t) => /^> \[!(?:TIP|NOTE|WARNING)\]/.test(t.value)).length;
  if (callouts > MAX_CALLOUTS) report(file, bodyStart, `${callouts} callouts; at most ${MAX_CALLOUTS}, or they stop standing out`);

  // The teaching leans on pictures: a figure, a cloud-kit block or a table in
  // every section but at most one, and at least one drawn figure.
  const bare = teaching.filter(
    (section) =>
      !section.fences.some((f) => f.lang && f.lang !== "exam-question") &&
      !section.text.some((t) => /^!\[/.test(t.value) || /^\|.*\|\s*$/.test(t.value))
  );
  if (bare.length > 1) {
    for (const section of bare) report(file, section.line, `"${section.name}" needs a picture: a figure, a cloud-kit block or a table (one section may go without)`);
  }
  const taught = [intro, ...teaching];
  const figures =
    taught.flatMap((s) => s.text).filter((t) => /^!\[/.test(t.value)).length +
    taught.flatMap((s) => s.fences).filter((f) => f.lang === "scene").length;
  if (figures < 1) report(file, bodyStart, "draw at least one figure for the teaching (an SVG in assets/)");

  const get = (name) => sections.find((s) => s.name === name);
  const asks = get("How the exam asks it");
  if (asks) {
    const count = asks.fences.filter((f) => f.lang === "exam-question").length;
    if (count < 1 || count > 3) report(file, asks.line, `"How the exam asks it" needs 1 to 3 worked exam-question blocks, found ${count}`);
  }
  const takeaways = get("Key takeaways");
  if (takeaways) {
    const bullets = takeaways.text.filter((t) => /^- /.test(t.value)).length;
    if (bullets < 3 || bullets > 6) report(file, takeaways.line, `"Key takeaways" needs 3 to 6 bullets, found ${bullets}`);
  }
  const check = get("Check yourself");
  if (check) {
    const deck = check.fences.filter((f) => f.lang === "exam-question");
    if (deck.length < 2 || deck.length > 3) report(file, check.line, `"Check yourself" needs 2 or 3 exam-question blocks, found ${deck.length}`);
    else if (!oneDeck(raw, deck)) report(file, deck[0].line, '"Check yourself" questions must follow each other with nothing between them, so they render as one deck');
    if (check.fences.length !== deck.length) report(file, check.line, '"Check yourself" holds only its exam-question blocks');
  }
}

/** The practice set: what lib/exercises.ts needs, plus the exam's own conventions. */
function checkExercise(file, slug, raw) {
  const where = path.join(EXERCISES_DIR, `${slug}.json`);
  if (!fs.existsSync(where)) {
    report(file, 1, `no practice set: write ${where}`);
    return;
  }
  const text = fs.readFileSync(where, "utf8").replace(/\r\n?/g, "\n");
  text.split("\n").forEach((l, i) => {
    if (DASHES.some((d) => l.includes(d))) report(where, i + 1, "em or en dash; use a comma, colon, parentheses or a period");
  });
  let set;
  try {
    set = JSON.parse(text);
  } catch (error) {
    report(where, 1, `not valid JSON: ${error.message}`);
    return;
  }
  const str = (v) => typeof v === "string" && v.trim().length > 0;
  for (const key of ["title", "description"]) if (!str(set[key])) report(where, 1, `"${key}" is missing`);
  if (set.level !== "CLF-C02") report(where, 1, '"level" must be "CLF-C02"');
  if (!Array.isArray(set.sourceBasis) || set.sourceBasis.length === 0 || !set.sourceBasis.every(str)) {
    report(where, 1, '"sourceBasis" lists the exam guide task statements and AWS pages the questions rest on');
  }
  const questions = Array.isArray(set.questions) ? set.questions : [];
  const [min, max] = MOCK.test(slug) ? [65, 65] : CHECKPOINT.test(slug) ? [20, 20] : [10, 15];
  if (questions.length < min || questions.length > max) {
    report(where, 1, `${questions.length} questions; ${min === max ? `exactly ${min}` : `${min} to ${max}`} for this lesson`);
  }
  const minutes = Math.round((questions.length * 90) / 65);
  if (set.timeLimitMinutes !== minutes) report(where, 1, `"timeLimitMinutes" should be ${minutes}, the real exam's pace for ${questions.length} questions`);
  if (set.estimatedMinutes !== minutes) report(where, 1, `"estimatedMinutes" should be ${minutes}`);
  if (set.passingScorePercent !== 80) report(where, 1, '"passingScorePercent" is 80 in this guide (700 scaled is not 70% raw)');

  const inlineStems = [...raw.matchAll(/^```exam-question[^\n]*\n([\s\S]*?)^```[ \t]*$/gm)]
    .map((m) => {
      try {
        return String(JSON.parse(m[1]).stem ?? "").toLowerCase();
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  const ids = new Set();
  const letters = new Map();
  let multi = 0;
  questions.forEach((q, i) => {
    const at = `${where} question ${i + 1}${q?.id ? ` (${q.id})` : ""}`;
    const fail = (message) => report(at, 1, message);
    if (!q || typeof q !== "object") return fail("is not an object");
    if (!/^q\d{2}-[a-z0-9-]+$/.test(q.id ?? "")) fail('"id" looks like "q07-rehost-vs-replatform"');
    if (ids.has(q.id)) fail(`id "${q.id}" is used twice`);
    ids.add(q.id);
    for (const key of ["title", "prompt", "explanation"]) if (!str(q[key])) fail(`"${key}" is missing`);
    const skill = /^Task ([1-4])\.([1-8])$/.exec(q.skill ?? "");
    if (!skill || Number(skill[2]) > TASKS[skill[1]]) fail('"skill" must be a task statement like "Task 1.4"');
    if (CHECKPOINT.test(slug) && skill && skill[1] !== String({ "07": 1, "17": 2, "31": 3, "36": 4 }[slug.slice(0, 2)])) {
      fail("a checkpoint asks about its own domain only");
    }
    if (str(q.prompt) && inlineStems.includes(q.prompt.toLowerCase())) fail("repeats a question from the lesson; the practice set asks new ones");
    const options = Array.isArray(q.options) ? q.options : [];
    const optionIds = options.map((o) => o?.id);
    if (new Set(optionIds).size !== optionIds.length || optionIds.some((id) => !str(id))) fail("options need distinct ids (a, b, c, ...)");
    options.forEach((o, k) => {
      if (!str(o?.text)) fail(`option ${k + 1} needs text`);
      if (!str(o?.feedback)) fail(`option ${k + 1} needs feedback that says why it is right or wrong`);
    });
    const texts = options.map((o) => String(o?.text ?? "").toLowerCase());
    if (new Set(texts).size !== texts.length) fail("two options have the same text");
    if (q.type === "single-choice") {
      if (options.length !== 4) fail(`a single-answer question has exactly 4 options, like the exam (found ${options.length})`);
      if (!optionIds.includes(q.correctOptionId)) fail('"correctOptionId" must be one of the option ids');
      else letters.set(q.correctOptionId, (letters.get(q.correctOptionId) ?? 0) + 1);
      if (/\(Select [A-Z]+\.\)/.test(q.prompt ?? "")) fail('single-answer prompts do not say "(Select ...)"');
    } else if (q.type === "multi-choice") {
      multi += 1;
      const correct = Array.isArray(q.correctOptionIds) ? q.correctOptionIds : [];
      if (correct.length < 2 || correct.length > 3 || !correct.every((id) => optionIds.includes(id))) {
        fail('"correctOptionIds" needs 2 or 3 of the option ids');
      }
      if (options.length < 5) fail(`a multiple-response question has 5 or more options, like the exam (found ${options.length})`);
      const word = COUNT_WORDS[correct.length];
      if (word && !(q.prompt ?? "").includes(`(Select ${word}.)`)) fail(`the prompt must end with "(Select ${word}.)", AWS's wording`);
    } else {
      fail('"type" is "single-choice" or "multi-choice", the exam\'s two kinds');
    }
  });
  if (questions.length >= 10 && multi === 0) report(where, 1, 'include at least one multiple-response question ("(Select TWO.)")');
  const singles = [...letters.values()].reduce((a, b) => a + b, 0);
  for (const [letter, count] of letters) {
    if (singles >= 8 && count / singles > 0.45) report(where, 1, `option "${letter}" is the answer ${count} of ${singles} times; spread the correct answers`);
  }
}

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
  const slug = path.basename(file, ".md");
  const { data, content } = matter(raw);
  const bodyOffset = raw.length - content.length;
  const bodyLine = (index) => lineOf(raw, bodyOffset + index);

  if (typeof data.title !== "string" || !data.title.trim()) report(file, 1, "frontmatter: title is missing");
  if (typeof data.description !== "string" || !data.description.trim()) report(file, 1, "frontmatter: description is missing");
  else if (data.description.length > 220) report(file, 1, "frontmatter: description is over 220 characters");
  if (!meta.sections.includes(data.section)) report(file, 1, `frontmatter: section "${data.section}" is not in meta.json`);
  if (!Number.isInteger(data.order)) report(file, 1, "frontmatter: order must be a whole number");
  else if (data.order !== Number.parseInt(slug, 10)) report(file, 1, `frontmatter: order should be ${Number.parseInt(slug, 10)}, the lesson number`);

  for (const problem of validateCloudKitMarkdown(content)) {
    report(file, bodyLine(0) + problem.line - 1, `${problem.kind} #${problem.index} is invalid:\n${problem.message}`);
  }
  // The block prints "(Select TWO.)" under a multiple-response stem itself.
  for (const match of raw.matchAll(/^```exam-question[^\n]*\n([\s\S]*?)^```[ \t]*$/gm)) {
    let stem = "";
    try {
      stem = String(JSON.parse(match[1]).stem ?? "");
    } catch {
      continue;
    }
    const options = (() => {
      try {
        return JSON.parse(match[1]).options ?? [];
      } catch {
        return [];
      }
    })();
    const many = Array.isArray(options) && options.filter((o) => o?.correct === true).length > 1;
    if (many && /\(Select [A-Z]+\.\)\s*$/.test(stem)) {
      report(file, lineOf(raw, match.index), 'leave "(Select TWO.)" out of the stem; the block prints it');
    }
  }
  if (/^```scene/m.test(content) && slug !== "01-why-the-cloud-exists") {
    report(file, 1, "scene art is code (scene.ts); draw an SVG figure in assets/ instead");
  }

  // Figures: the file exists, the alt text describes it.
  for (const match of raw.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
    const [, alt, src] = match;
    const line = lineOf(raw, match.index);
    const asset = /^\/learn\/clf-c02\/(.+)$/.exec(src);
    if (!asset) report(file, line, `figure "${src}" must live in ${ASSETS_DIR} and be linked as /learn/clf-c02/<file>`);
    else if (!fs.existsSync(path.join(ASSETS_DIR, asset[1]))) report(file, line, `figure ${src} does not exist in ${ASSETS_DIR}`);
    if (alt.trim().length < 40) report(file, line, "figure alt text should describe what the figure shows, in a sentence or two");
  }
  for (const match of raw.matchAll(/\]\(\/learn\/clf-c02\/([^)#\s]+)/g)) {
    const target = match[1];
    if (/\.[a-z]+$/.test(target)) continue;
    if (!lessonFiles.includes(`${target}.md`) && !files.some((f) => path.basename(f, ".md") === target)) {
      report(file, lineOf(raw, match.index), `link to "${target}", which is not a lesson yet; name the lesson in words instead`);
    }
  }

  raw.split("\n").forEach((text, i) => {
    if (DASHES.some((d) => text.includes(d))) report(file, i + 1, "em or en dash; use a comma, colon, parentheses or a period");
  });

  const prose = content.replace(/^```[\s\S]*?^```[ \t]*$/gm, (block) => block.replace(/[^\n]/g, " "));
  for (const pattern of BANNED) {
    const found = pattern.exec(prose);
    if (found) report(file, bodyLine(found.index), `filler phrase "${found[0]}"`);
  }
  const shout = /!(?!\[)/.exec(
    prose
      .replace(/`[^`\n]*`/g, (code) => " ".repeat(code.length))
      .replace(/^> \[![A-Z]+\]/gm, (marker) => " ".repeat(marker.length))
  );
  if (shout) report(file, bodyLine(shout.index), "exclamation mark in prose; state it plainly");

  const words = wordCount(prose);
  if (words > BUDGET) report(file, 1, `prose is ${words} words, the budget is ${BUDGET}`);
  if (!OWN_SHAPE.test(slug)) checkShape(file, raw, bodyLine(0));
  if (slug !== "00-the-exam-decoded") checkExercise(file, slug, raw);
  console.log(`${file}: ${words} words`);
}

if (failures > 0) {
  console.log(`\n${failures} problem${failures === 1 ? "" : "s"} in ${files.length} file${files.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`OK: ${files.length} file${files.length === 1 ? "" : "s"} checked.`);
