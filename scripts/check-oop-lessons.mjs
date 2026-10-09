// Gate for OOP guide lessons. Run before a lesson is merged:
//
//   node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs [file.md ...]
//
// With no arguments it checks every lesson in content/courses/oop-java.
// Checks: every visual-kit block validates (same validator the page uses),
// frontmatter is complete, no em-dashes, no banned filler phrases, and the
// prose stays inside the word budget. Exits 1 if anything fails.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { validateVisualKitMarkdown } from "../lib/lesson-blocks/visual-kit/index.ts";

const COURSE_DIR = path.join("content", "courses", "oop-java");
const meta = JSON.parse(fs.readFileSync(path.join(COURSE_DIR, "meta.json"), "utf8"));

// Prose words per lesson, code and visual data excluded.
const BUDGET = 900;
const BUDGET_OVERRIDES = [
  [/-lld-/, 1400],
  [/^70-rapid-fire/, 2600],
];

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

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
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

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
  const slug = path.basename(file, ".md");
  const isLesson = /^\d{2}-/.test(slug);
  const { data, content } = matter(raw);
  const bodyOffset = raw.length - content.length;
  const bodyLine = (index) => lineOf(raw, bodyOffset + index);

  // Frontmatter.
  if (isLesson) {
    if (typeof data.title !== "string" || !data.title.trim()) report(file, 1, "frontmatter: title is missing");
    if (typeof data.description !== "string" || !data.description.trim()) report(file, 1, "frontmatter: description is missing");
    if (!meta.sections.includes(data.section)) report(file, 1, `frontmatter: section "${data.section}" is not in meta.json`);
    if (!Number.isInteger(data.order)) report(file, 1, "frontmatter: order must be a whole number");
  }

  // Visual kit blocks.
  for (const problem of validateVisualKitMarkdown(content)) {
    report(file, bodyLine(0) + problem.line - 1, `${problem.kind} #${problem.index} is invalid:\n${problem.message}`);
  }

  // Em-dashes anywhere, including code and visual data.
  raw.split("\n").forEach((text, i) => {
    if (text.includes("—")) report(file, i + 1, "em-dash; use a comma, colon, parentheses or a period");
  });

  // Prose only from here: drop fenced blocks.
  const prose = content.replace(/^```[\s\S]*?^```[ \t]*$/gm, (block) => block.replace(/[^\n]/g, " "));
  for (const pattern of BANNED) {
    const found = pattern.exec(prose);
    if (found) report(file, bodyLine(found.index), `banned phrase "${found[0]}"`);
  }

  if (isLesson) {
    const words = prose
      .replace(/`[^`]*`/g, " x ")
      .replace(/[#>*_|[\]()-]/g, " ")
      .split(/\s+/)
      .filter((w) => /[A-Za-z0-9]/.test(w)).length;
    const budget = BUDGET_OVERRIDES.find(([pattern]) => pattern.test(slug))?.[1] ?? BUDGET;
    if (words > budget) report(file, 1, `prose is ${words} words, the budget is ${budget}`);
  }
}

if (failures > 0) {
  console.log(`\n${failures} problem${failures === 1 ? "" : "s"} in ${files.length} file${files.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`OK: ${files.length} file${files.length === 1 ? "" : "s"} checked.`);
