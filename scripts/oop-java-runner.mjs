// Runs the Java in OOP guide lessons and checks that every output a lesson
// shows is what the JDK really prints. Used by check-oop-lessons.mjs.
//
// What runs, and how:
//   ```java title="Name.java"   a program, run exactly as a reader runs it:
//   ```text title="Output"      `java --source 21 Name.java`. Its output (stdout,
//                               then stderr) must equal the Output block that
//                               follows it. Stack-trace "at" lines are compared
//                               only as far as the block shows them.
//   predict-output, heap-view   their code is compiled with -g, as an IDE does,
//                               so NullPointerException messages name variables,
//                               then run: output / out must equal stdout, and
//                               every error must appear in what the JDK printed
//                               (compiler errors included).
//   code-compare panes          run when they show output; otherwise compiled
//                               when they are whole classes. A pane may fail to
//                               compile only if its label or notes say so.
//
// Code in a visual may be a whole program, class members plus statements, or
// bare statements. Bare code gets wrapped in a class and a main method, with
// java.util.* and java.util.function.* imported, and may use any type the
// lesson's programs declare; those are added to the file automatically. A
// type's header may wrap (`extends A` on one line, `implements B {` on the
// next), and annotations may sit on lines of their own above a declaration.
//
// A program fence may carry the token `java25` in its meta: it is compiled at
// release 25, or skipped with a warning when the JDK is older.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";

const BASELINE = 21;
const TIMEOUT_MS = 15000;
const POOL = Math.max(2, Math.min(6, os.cpus().length - 1));

/* ---------------------------------------------------------------- the JDK */

/** [major, minor, patch] from the JDK's release file, or null. */
function versionOf(home) {
  try {
    const release = fs.readFileSync(path.join(home, "release"), "utf8");
    const match = /JAVA_VERSION="(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(release);
    return match ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)] : null;
  } catch {
    return null;
  }
}

function newer(a, b) {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

function childDirs(dir) {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.join(dir, d.name));
  } catch {
    return [];
  }
}

/**
 * The JDK to use: OOP_JDK if set, otherwise the newest JDK found in the usual
 * places (JAVA_HOME, IntelliJ's ~/.jdks, the standard install folders).
 */
export function findJdk() {
  if (process.env.OOP_JDK) {
    const home = process.env.OOP_JDK;
    return { home, version: versionOf(home)?.[0] ?? 0 };
  }
  const roots = [
    path.join(os.homedir(), ".jdks"),
    "C:/Program Files/Java",
    "C:/Program Files/Microsoft",
    "C:/Program Files/Eclipse Adoptium",
    "C:/Program Files/Amazon Corretto",
    "C:/Program Files/Zulu",
    "/usr/lib/jvm",
    "/Library/Java/JavaVirtualMachines",
  ];
  const homes = [
    process.env.JAVA_HOME,
    ...roots.flatMap(childDirs),
    ...childDirs("/Library/Java/JavaVirtualMachines").map((d) => path.join(d, "Contents", "Home")),
  ].filter(Boolean);
  let best = null;
  for (const home of homes) {
    const full = versionOf(home);
    if (full && (!best || newer(full, best.full))) best = { home, full };
  }
  return best && { home: best.home, version: best.full[0] };
}

function tool(jdk, name) {
  return path.join(jdk.home, "bin", process.platform === "win32" ? `${name}.exe` : name);
}

function exec(file, args, cwd) {
  return new Promise((resolve) => {
    execFile(
      file,
      args,
      { cwd, timeout: TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024, windowsHide: true, encoding: "utf8" },
      (error, stdout, stderr) => {
        resolve({
          code: error ? (typeof error.code === "number" ? error.code : 1) : 0,
          timedOut: Boolean(error && error.killed),
          stdout: stdout ?? "",
          stderr: stderr ?? "",
        });
      }
    );
  });
}

const ENCODING = ["-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8"];

/* ------------------------------------------------------- reading lessons */

function fencesOf(raw) {
  const lines = raw.split("\n");
  const fences = [];
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^```(\S*)[ \t]*(.*)$/.exec(lines[i]);
    if (!open) continue;
    let j = i + 1;
    while (j < lines.length && !/^```[ \t]*$/.test(lines[j])) j += 1;
    fences.push({
      lang: open[1],
      meta: open[2],
      body: lines.slice(i + 1, j).join("\n"),
      line: i + 1,
      end: j + 1,
      gapAfter: (next) => lines.slice(j + 1, next.line - 1).every((l) => !l.trim()),
    });
    i = j;
  }
  return fences;
}

function titleOf(fence) {
  return /title="([^"]+)"/.exec(fence.meta)?.[1];
}

const JAVA_FILE = /^[\w$]+\.java$/;

/**
 * The lesson's runnable programs. A java fence titled with a file name is a
 * program; fences like that with nothing but blank lines between them are one
 * program in several files (the page shows them as tabs). The Output block
 * right after the last file is what the program must print.
 */
export function programsOf(fences) {
  const programs = [];
  for (let i = 0; i < fences.length; i += 1) {
    const isFile = (fence) => fence && fence.lang === "java" && JAVA_FILE.test(titleOf(fence) ?? "");
    if (!isFile(fences[i])) continue;
    const files = [fences[i]];
    while (isFile(fences[i + 1]) && fences[i].gapAfter(fences[i + 1])) {
      i += 1;
      files.push(fences[i]);
    }
    const last = fences[i];
    const next = fences[i + 1];
    const output = next && next.lang === "text" && titleOf(next) === "Output" && last.gapAfter(next) ? next : null;
    programs.push({
      line: files[0].line,
      files: files.map((f) => ({ name: titleOf(f), body: f.body, meta: f.meta, line: f.line })),
      output,
    });
  }
  return programs;
}

export { fencesOf };

// An annotation such as @FunctionalInterface or @SuppressWarnings("unchecked").
const ANNOTATION = String.raw`@(?!interface\b)[\w.]+(?:\([^)]*\))?`;
const ANNOTATIONS = new RegExp(ANNOTATION, "g");
const ANNOTATION_LINE = new RegExp(String.raw`^${ANNOTATION}(?:\s*${ANNOTATION})*$`);
const TYPE_START = new RegExp(
  String.raw`^(?:(?:public|abstract|final|sealed|non-sealed|strictfp|${ANNOTATION})\s+)*(?:class|interface|enum|record|@interface)\s+([A-Z]\w*)`
);
const MEMBER_START = /^(?:public|private|protected|static|abstract|synchronized|native|default)\b/;
const METHOD_HEADER =
  /^(?!(?:new|return|if|for|while|switch|try|catch|else|do|throw|synchronized|yield|case)\b)[\w<>[\],.? ]+\s+\w+\s*\([^;]*\)\s*(?:throws\s+[\w.,\s]+)?\{\s*$/;
const IMPORT = /^import\s+(?:static\s+)?[\w.]+(?:\.\*)?\s*;\s*$/;

function braceDepth(line) {
  const stripped = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g, "");
  let depth = 0;
  for (const ch of stripped) {
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
  }
  return depth;
}

/**
 * Consume a block whose header runs from `i` to `open`: just those lines if
 * they balance, else up to a lone `}` at column 0.
 */
function blockEnd(lines, i, open = i) {
  const depth = lines.slice(i, open + 1).reduce((sum, l) => sum + braceDepth(l), 0);
  if (depth <= 0 && !/\{\s*$/.test(lines[open])) return open;
  let j = open + 1;
  while (j < lines.length && lines[j] !== "}") j += 1;
  return Math.min(j, lines.length - 1);
}

/**
 * The line that opens the body of the type declared at `i`. A long header
 * may wrap, as `class A extends B` with `implements C {` on the line under
 * it; a statement or another declaration first means it did not.
 */
function bodyOpens(lines, i) {
  for (let j = i; j < lines.length; j += 1) {
    const code = codeOnly(lines[j]).replace(ANNOTATIONS, " ");
    if (code.includes("{")) return j;
    if (/[;}=]/.test(code)) return i;
    if (j > i && /^\S/.test(lines[j]) && !/^(?:extends|implements|permits)\b/.test(lines[j])) return i;
  }
  return i;
}

/**
 * Split Java code into imports, top-level types, class members and loose
 * statements, so a fragment can be wrapped into something that compiles.
 * Annotations on lines of their own belong to the declaration under them.
 * A type's `head` is the line of its source that declares it.
 */
function shape(code) {
  const lines = code.replace(/\r\n?/g, "\n").split("\n");
  const imports = [];
  const types = [];
  const members = [];
  const statements = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (IMPORT.test(line)) {
      imports.push(line.trim());
      continue;
    }
    let at = i;
    while (at + 1 < lines.length && /^@/.test(lines[at]) && ANNOTATION_LINE.test(codeOnly(lines[at]).trim())) at += 1;
    const head = lines[at];
    const type = TYPE_START.exec(head);
    if (type) {
      const end = blockEnd(lines, at, bodyOpens(lines, at));
      const source = lines.slice(i, end + 1).join("\n");
      const hasMain = /\bstatic\s+void\s+main\s*\(/.test(source);
      types.push({ name: type[1], source, head: at - i, hasMain, isPublic: /(?:^|\s)public\s/.test(type[0]) });
      i = end;
      continue;
    }
    if (/^\S/.test(head) && (MEMBER_START.test(head) || METHOD_HEADER.test(head))) {
      const end = /;\s*$/.test(head) ? at : blockEnd(lines, at);
      members.push(lines.slice(i, end + 1).join("\n"));
      i = end;
      continue;
    }
    statements.push(line);
  }
  return { imports, types, members, statements };
}

function indent(text, by) {
  return text
    .split("\n")
    .map((l) => (l.trim() ? " ".repeat(by) + l : l))
    .join("\n");
}

/**
 * Types the lesson's programs declare, for fragments to borrow. A lesson may
 * grow a class from one section to the next, so every definition is kept
 * with the line of the program that declares it, and a block borrows from the
 * nearest program before it (or the first one after it, if none comes before).
 */
function lessonTypesOf(programs) {
  const types = new Map();
  const imports = new Set();
  for (const program of programs) {
    for (const file of program.files) {
      const parts = shape(file.body);
      parts.imports.forEach((i) => imports.add(i));
      for (const type of parts.types) {
        // Not public, so it can sit in any file. Annotations may come first.
        const lines = type.source.split("\n");
        if (type.isPublic) lines[type.head] = lines[type.head].replace(/(^|\s)public\s+/, "$1");
        const list = types.get(type.name) ?? [];
        list.push({ source: lines.join("\n"), line: program.line });
        types.set(type.name, list);
      }
    }
  }
  return { types, imports, at: 0 };
}

function nearest(definitions, line) {
  const before = definitions.filter((d) => d.line < line);
  if (before.length > 0) return before.reduce((a, b) => (b.line > a.line ? b : a));
  return definitions.reduce((a, b) => (b.line < a.line ? b : a));
}

/** Code with string literals and comments blanked, for spotting type names. */
function codeOnly(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/"""[\s\S]*?"""/g, '""')
    .replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""')
    .replace(/\/\/.*$/gm, " ");
}

function borrow(text, declared, lesson) {
  const picked = new Map();
  let haystack = codeOnly(text);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, definitions] of lesson.types) {
      if (declared.has(name) || picked.has(name)) continue;
      if (!new RegExp(`\\b${name}\\b`).test(haystack)) continue;
      const def = nearest(definitions, lesson.at);
      picked.set(name, def.source);
      haystack += `\n${codeOnly(def.source)}`;
      changed = true;
    }
  }
  return { sources: [...picked.values()] };
}

/**
 * Turn the code of a visual into a compilable file. Returns the file name,
 * its source and the class to run (null when there is no main to run).
 */
function compilationUnit(code, lesson) {
  const parts = shape(code);
  if (parts.types.length > 0) {
    if (parts.members.length > 0 || parts.statements.length > 0) {
      return { error: "mixes top-level classes with loose methods or statements. Put them inside a class." };
    }
    const declared = new Set(parts.types.map((t) => t.name));
    const extra = borrow(code, declared, lesson);
    if (extra.error) return extra;
    const main = parts.types.find((t) => t.hasMain);
    const named = parts.types.find((t) => t.isPublic) ?? main ?? parts.types[0];
    const source = [...parts.imports, "", ...parts.types.map((t) => t.source), ...extra.sources].join("\n\n");
    return { file: `${named.name}.java`, source, mainClass: main?.name ?? null };
  }

  const hasMain = parts.members.some((m) => /\bstatic\s+void\s+main\s*\(/.test(m));
  if (hasMain && parts.statements.length > 0) {
    return { error: "has statements outside main(). Move them into main." };
  }
  const body = [...parts.members];
  if (!hasMain) {
    body.push(
      `public static void main(String[] args) throws Exception {\n${indent(parts.statements.join("\n"), 4)}\n}`
    );
  }
  const wrapper = `class Snippet {\n${indent(body.join("\n\n"), 4)}\n}`;
  const extra = borrow(wrapper, new Set(["Snippet"]), lesson);
  if (extra.error) return extra;
  const imports = new Set(["import java.util.*;", "import java.util.function.*;", ...lesson.imports, ...parts.imports]);
  const source = [[...imports].join("\n"), wrapper, ...extra.sources].join("\n\n");
  return { file: "Snippet.java", source, mainClass: "Snippet" };
}

/* ------------------------------------------------------------- comparing */

function normalize(text) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

const TRACE = /^\s+(?:at |\.\.\. \d+ more)/;

function lines(text) {
  const clean = normalize(text);
  return clean ? clean.split("\n") : [];
}

/** Expected output vs what ran. Trace lines count only as far as expected shows them. */
function sameOutput(expected, actual) {
  const want = lines(expected);
  const shown = want.filter((l) => TRACE.test(l)).length;
  let seen = 0;
  const got = lines(actual).filter((l) => !TRACE.test(l) || (seen += 1) <= shown);
  if (want.join("\n") === got.join("\n")) return null;
  return describeDiff(want, got);
}

function describeDiff(want, got) {
  let i = 0;
  while (i < want.length && i < got.length && want[i] === got[i]) i += 1;
  const show = (l) => (l === undefined ? "(nothing)" : JSON.stringify(l));
  return [
    `output differs at line ${i + 1}: the lesson shows ${show(want[i])}, Java printed ${show(got[i])}`,
    "  Java printed:",
    ...(got.length ? got : ["(nothing)"]).map((l) => `    ${l}`),
  ].join("\n");
}

/* --------------------------------------------------------------- running */

let scratchRoot = null;
let scratchCount = 0;

function scratchDir() {
  if (!scratchRoot) scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), "oop-java-"));
  const dir = path.join(scratchRoot, String((scratchCount += 1)));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function runProgram(jdk, release, name, code) {
  const dir = scratchDir();
  fs.writeFileSync(path.join(dir, name), code, "utf8");
  return exec(tool(jdk, "java"), [...ENCODING, "--source", String(release), name], dir);
}

/**
 * A program split across tabs: compiled together with javac and run from the
 * file that holds main, which is what a reader does with `javac *.java`.
 */
async function runFiles(jdk, release, files) {
  const dir = scratchDir();
  for (const file of files) fs.writeFileSync(path.join(dir, file.name), file.body, "utf8");
  const main = files.find((f) => /\bstatic\s+void\s+main\s*\(/.test(f.body));
  if (!main) return { error: "no file has a main method" };
  const compiled = await exec(
    tool(jdk, "javac"),
    ["--release", String(release), "-encoding", "UTF-8", "-Xlint:none", "-d", "out", ...files.map((f) => f.name)],
    dir
  );
  if (compiled.code !== 0) return { stdout: compiled.stdout, stderr: compiled.stderr };
  return exec(tool(jdk, "java"), [...ENCODING, "-cp", "out", main.name.replace(/\.java$/, "")], dir);
}

async function compileAndRun(jdk, release, unit, { run }) {
  const dir = scratchDir();
  fs.writeFileSync(path.join(dir, unit.file), unit.source, "utf8");
  const compiled = await exec(
    tool(jdk, "javac"),
    ["--release", String(release), "-g", "-encoding", "UTF-8", "-Xlint:none", "-d", "out", unit.file],
    dir
  );
  if (compiled.code !== 0 || !run || !unit.mainClass) return { compiled, ran: null };
  const ran = await exec(tool(jdk, "java"), [...ENCODING, "-cp", "out", unit.mainClass], dir);
  return { compiled, ran };
}

function codeOf(value) {
  if (Array.isArray(value)) return value.join("\n");
  return typeof value === "string" ? value : "";
}

/** Compare a visual's claimed output and errors with a compile-and-run result. */
function judgeVisual({ compiled, ran }, out, errors) {
  if (compiled.code !== 0) {
    const missing = errors.filter((e) => !compiled.stderr.includes(e));
    if (errors.length === 0 || missing.length > 0) {
      return `does not compile:\n${indent(normalize(compiled.stderr), 4)}`;
    }
    if (out.length > 0) return "shows output, but the code does not compile, so nothing can print";
    return null;
  }
  if (!ran) return null;
  if (ran.timedOut) return "timed out while running";
  const stdout = lines(ran.stdout);
  if (stdout.join("\n") !== out.join("\n")) return describeDiff(out, stdout);
  if (errors.length === 0 && (ran.code !== 0 || normalize(ran.stderr))) {
    return `threw, but the block shows no error:\n${indent(normalize(ran.stderr), 4)}`;
  }
  const missing = errors.filter((e) => !ran.stderr.includes(e));
  if (missing.length > 0) {
    return `error ${JSON.stringify(missing[0])} is not what Java printed:\n${indent(normalize(ran.stderr) || "(nothing on stderr)", 4)}`;
  }
  return null;
}

async function pool(tasks) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const index = next;
      next += 1;
      results[index] = await tasks[index]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(POOL, tasks.length) }, worker));
  return results;
}

/**
 * Check every Java claim in the given lessons. Returns problems as
 * { file, line, message } plus non-fatal warnings.
 */
export async function checkLessonJava(files, jdk) {
  const problems = [];
  const warnings = [];
  const release = Math.min(BASELINE, jdk.version);
  const tasks = [];

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
    const fences = fencesOf(raw);
    const programs = programsOf(fences);
    const lessonTypes = lessonTypesOf(programs);
    const fail = (line, message) => problems.push({ file, line, message });

    for (const program of programs) {
      const names = program.files.map((f) => f.name).join(", ");
      const wantsRelease = program.files.some((f) => /\bjava25\b/.test(f.meta)) ? 25 : release;
      if (wantsRelease > jdk.version) {
        warnings.push(`${file}:${program.line}  ${names} needs JDK ${wantsRelease}; this JDK is ${jdk.version}, so it was not run`);
        continue;
      }
      if (!program.output) {
        fail(program.line, `${names} needs an Output block (\`\`\`text title="Output") right after it`);
        continue;
      }
      tasks.push(async () => {
        const result =
          program.files.length === 1
            ? await runProgram(jdk, wantsRelease, program.files[0].name, program.files[0].body)
            : await runFiles(jdk, wantsRelease, program.files);
        if (result.timedOut) return fail(program.line, `${names} timed out`);
        if (result.error) return fail(program.line, `${names}: ${result.error}`);
        const printed = [normalize(result.stdout), normalize(result.stderr)].filter(Boolean).join("\n");
        const diff = sameOutput(program.output.body, printed);
        if (diff) fail(program.output.line, `${names}: ${diff}`);
      });
    }

    // Good and bad examples: whole classes must compile, unless the title
    // says the example does not.
    for (const fence of fences) {
      const title = titleOf(fence);
      if (fence.lang !== "java" || !title || !/^(?:Bad|Good):/.test(title)) continue;
      if (shape(fence.body).types.length === 0) continue; // a fragment that claims nothing
      const unit = compilationUnit(fence.body, { ...lessonTypes, at: fence.line });
      if (unit.error) {
        fail(fence.line, `"${title}" ${unit.error}`);
        continue;
      }
      tasks.push(async () => {
        const result = await compileAndRun(jdk, release, unit, { run: false });
        if (result.compiled.code !== 0 && !/compile/i.test(title)) {
          fail(fence.line, `"${title}" does not compile:\n${indent(normalize(result.compiled.stderr), 4)}`);
        }
      });
    }

    for (const fence of fences) {
      if (!["predict-output", "heap-view", "code-compare"].includes(fence.lang)) continue;
      const lesson = { ...lessonTypes, at: fence.line };
      let spec;
      try {
        spec = JSON.parse(fence.body);
      } catch {
        continue; // the visual kit validator reports bad JSON
      }
      const label = `${fence.lang} at line ${fence.line}`;

      if (fence.lang === "predict-output" || fence.lang === "heap-view") {
        const unit = compilationUnit(codeOf(spec.code), lesson);
        if (unit.error) {
          fail(fence.line, `${label} ${unit.error}`);
          continue;
        }
        const steps = Array.isArray(spec.steps) ? spec.steps : [];
        const out =
          fence.lang === "predict-output"
            ? (spec.output ?? []).map(String)
            : steps.flatMap((s) => (Array.isArray(s.out) ? s.out.map(String) : []));
        const errors =
          fence.lang === "predict-output"
            ? [spec.error].filter(Boolean)
            : steps.map((s) => s.error).filter(Boolean);
        tasks.push(async () => {
          const problem = judgeVisual(await compileAndRun(jdk, release, unit, { run: true }), out, errors);
          if (problem) fail(fence.line, `${label} ${problem}`);
        });
        continue;
      }

      (Array.isArray(spec.panes) ? spec.panes : []).forEach((pane, p) => {
        const code = codeOf(pane.code);
        const parts = shape(code);
        const output = Array.isArray(pane.output) ? pane.output.map(String) : null;
        if (!output && parts.types.length === 0) return; // a fragment that claims nothing
        const unit = compilationUnit(code, lesson);
        const where = `${label}, pane ${p + 1} ("${pane.label}")`;
        if (unit.error) {
          fail(fence.line, `${where} ${unit.error}`);
          return;
        }
        const saysBroken = [pane.label, ...(pane.notes ?? []).map((n) => n.text)].some((t) => /compile/i.test(String(t)));
        tasks.push(async () => {
          const result = await compileAndRun(jdk, release, unit, { run: Boolean(output) });
          if (result.compiled.code !== 0) {
            if (!saysBroken) fail(fence.line, `${where} does not compile:\n${indent(normalize(result.compiled.stderr), 4)}`);
            return;
          }
          if (output) {
            const problem = judgeVisual(result, output, []);
            if (problem) fail(fence.line, `${where} ${problem}`);
          }
        });
      });
    }
  }

  await pool(tasks);
  if (scratchRoot) {
    fs.rmSync(scratchRoot, { recursive: true, force: true });
    scratchRoot = null;
  }
  problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { problems, warnings, release };
}
