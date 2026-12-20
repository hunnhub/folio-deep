# Writing a lesson: the contract

This is everything a lesson author (person or agent) needs besides the lesson's brief. The guide is for someone learning OOP to get through Java interviews, so a lesson **teaches**: it explains each idea from the ground up, in plain, friendly sentences, with a picture and real code. It is not a set of reference notes.

Four lessons set the bar. Read the one closest to yours before writing:

- [01 Why objects exist](../../content/courses/oop-java/01-why-objects.md): a story told in steps, Bad and Good code, file tabs, a heap view and a class diagram.
- [03 References](../../content/courses/oop-java/03-references.md): one idea built up section by section, a heap view, several small programs.
- [19 Static vs dynamic type](../../content/courses/oop-java/19-static-and-dynamic-type.md): two questions explained separately, then shown together in a dispatch trace.
- [40 Open/Closed](../../content/courses/oop-java/40-open-closed.md): a principle shown as a problem, a fix in six tabbed files, and an honest trade-off.

Then read your brief in [curriculum.md](curriculum.md) and the block formats in [visual-kit.md](visual-kit.md).

## Done means the gate passes

```bash
node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs content/courses/oop-java/NN-slug.md
```

It checks the shape below, every visual block, every lesson check, every link, the word and width limits, and it runs every piece of Java (it needs JDK 21 or newer; it finds one in `~/.jdks`, `JAVA_HOME` or the usual install folders, or set `OOP_JDK` to a JDK home). When the lesson is wrong it prints exactly what Java printed. A lesson is not done until it prints `OK`.

## How to write

Write the way a senior engineer explains something to a friend who is preparing for interviews: patient, concrete, and never vague.

- **Start from the problem.** Open with something the reader can't explain yet: a surprising output, a bug, a design that hurts. Then teach what resolves it. History is welcome when the brief asks for it, but never as the opening line.
- **Plain words first, the term second.** Say what happens, then name it: "two variables pointing at one object are called aliases". Define every term the first time it appears.
- **Explain the why.** Every rule comes with its reason. "`balance` is private, so only `Account`'s code can change it, so no other class can set it to -500" is teaching. "Make fields private" alone is not.
- **One idea per section, built in order.** Each `##` section adds one step, and a reader who stops after any section has learned something whole. Headings say what the section teaches: "Copying an object takes code", not "Copying".
- **Show, then explain.** Put one sentence before each code block or visual saying what to look for, and one to three sentences after it saying what it showed. Don't narrate what the reader can already see.
- **Bad, then Good.** When a lesson fixes a mistake, show the mistake as a `Bad:` block, explain what goes wrong, then show the `Good:` version and what changed.
- **Short paragraphs.** Two to four sentences. Full sentences, with "you" and contractions where they read naturally.
- **Analogies** only when they map onto the mechanism, at most two per lesson, and always brought back to the code.
- **Banned:** em-dashes anywhere (code included), exclamation marks, "in this lesson", "let's dive in", "delve", "it's worth noting", "in conclusion", hype words, and filler sentences that could be deleted without losing anything.
- **Facts** you are not sure of are checked by running code. When something can't be shown in a program (JVM internals, the history of an idea), state it plainly and keep it short.

## The file

`content/courses/oop-java/NN-slug.md`, with the slug exactly as the curriculum lists it. Write only this file. Never edit `meta.json`, the curriculum, `checklist.json`, the kit or another lesson.

```yaml
---
title: "References: the arrow, not the box"
description: "One or two sentences, about 200 characters at most, saying what the reader will understand."
section: "Objects and Memory"
order: 3
---
```

`section` is the part's name as `meta.json` spells it. `order` is the lesson number. The guide's curriculum page notices a new lesson file by itself.

## The shape

Every concept lesson has this shape. The overview (00), the pattern map (44), the pattern roundup (60), the LLD lessons (61 to 69) and the sprint (70, 71) have their own shapes, given in [Lessons with their own shape](#lessons-with-their-own-shape).

```markdown
Intro: one to three short paragraphs. The problem, and why it matters.

> [!IDEA]
> The one sentence to remember.

## A heading that says what this section teaches
Explanation, code, visuals. Two or more of these sections, in teaching order.
Together they hold at least one visual from the kit and at least one runnable
program with its Output.

## Common mistakes
2 to 4 predict-output cards: the gotchas interviewers use.

## In the interview
### "The question, as interviewers ask it?"
The model answer: one paragraph, at most 100 words, as you would say it.

**Next they ask:** "The follow-up?" Its answer in one or two sentences.

## Key takeaways
- 3 to 6 bullets, each a complete sentence the reader should remember.

## Test your knowledge
Exactly 3 lesson-check blocks.
```

The last four headings are fixed text, so every lesson ends the same way. Budget: at most 1,800 words of prose (case studies 2,600), with code and visual data not counted. That is a ceiling against padding, not a target; the pilots use 1,500 to 1,800.

## Lessons with their own shape

The gate checks everything in these lessons except the section layout, so follow the layout here and they read alike. All of them open with the intro and one `> [!IDEA]`, teach in the same voice, and need at least one kit visual, except 70.

- **00 How to use this guide.** One short section per picture (heap view, dispatch trace, class diagram), each on a 3-line example with 2 or 3 steps, then the arrow legend, running a snippet with `java Main.java`, the two tracks (link the 14-day table in the curriculum's words, not the file), and how lesson checks and the curriculum ticks work. Ends with `## Key takeaways` and `## Test your knowledge` (3 checks).
- **44 How to think in patterns.** Teaching sections, then `## In the interview`, `## Key takeaways`, `## Test your knowledge`. No predict cards needed.
- **60 The other patterns, briefly.** One `##` section per pattern in the brief's order, each with the problem in a sentence or two, a sketch of at most 30 lines (a runnable program with Output when it prints something) and one real sighting. Then the four closing sections, with 1 to 3 predict cards.
- **61 The LLD interview, step by step.** Run one small example the case studies don't use (a library that lends books) through the five phases, one `##` per phase, with the class diagram stepped as it grows. Then what interviewers grade, then the four closing sections; the mistakes may be Bad/Good blocks instead of predict cards.
- **62 to 69, the case studies.** Budget 2,600 words. These sections, in order:
  1. `## Requirements`: the clarifying questions worth asking, then what is in scope and out of scope.
  2. `## The model`: nouns and verbs turned into classes, with a stepped class diagram.
  3. `## The key flow`: the sequence view, state machine or thread timeline the brief names, with prose around it.
  4. `## The code`: the whole solution as one tabbed program, a file per main type, at most 250 lines in total and 60 per file, with its Output: a short scripted scenario that exercises the core flow. After it, a few sentences walking through the parts worth noticing.
  5. `## Why the design holds up`: each pattern used and the pressure it answers, and the trade-off you accepted.
  6. `## What the interviewer asks next`: a `###` per follow-up from the brief, saying how the design absorbs it, with a short code change where it helps.
  7. `## Common mistakes` (1 to 3 predict cards or Bad/Good blocks), `## Key takeaways`, `## Test your knowledge` (3 checks).
- **70 OOP and Java rapid fire.** Budget 2,600 words. One `##` per part of the guide. Each question is a bold line, its answer a recall reveal of at most two sentences (about 25 words), and the lesson link after it: `**"Why is String immutable?"** [The answer.](recall:string-immutable) ([lesson 12](/learn/oop-java/12-immutability))`. No visual, cards or checks: the questions are the test.
- **71 Predict the output: the gauntlet.** One `##` per theme, a sentence of setup, then its predict cards, 30 cards in all, each with its real output and a one-line reason. Ends with `## Key takeaways`.

## Code on the page

**Labelled examples.** A code block titled `Bad: ...` gets a rust header with a cross, and one titled `Good: ...` gets a green header with a tick. Use them for "the wrong way, the right way" pairs. Whole classes in them must compile; a fragment of a few lines is fine too.

````markdown
```java title="Bad: The rule is in one function, the data is open to all"
class Bank { ... }
```
````

**Programs.** A runnable program is a block titled with its file name, followed by its output:

````markdown
```java title="Refs.java"
public class Refs { ... }
class Dog { ... }
```

```text title="Output"
Max
Exception in thread "main" java.lang.NullPointerException: ...
	at Refs.main(Refs.java:10)
```
````

**Programs in several files.** Blocks titled with file names, with nothing but blank lines between them, show as one block with a tab per file, like a project in an IDE. Use this whenever an example has more than one or two classes: one class per file reads far better than cramming. The Output block goes after the last file.

````markdown
```java title="Account.java"
public class Account { ... }
```

```java title="Bank.java"
public class Bank { ... main ... }
```

```text title="Output"
Balance: 700
```
````

**Callouts**, at most six per lesson besides the idea:

```markdown
> [!TIP]
> A habit worth building.

> [!NOTE]
> A clarification or an aside.

> [!WARNING]
> A trap that causes real bugs.

> [!INTERVIEW]
> What interviewers look for here.
```

**Visuals** come from the kit only ([visual-kit.md](visual-kit.md)): a heap view for what is in memory, a dispatch trace for which method runs, a class diagram for how types relate, and the rest as the brief says. Introduce each one with a sentence telling the reader what to watch and to step through it.

## Java

Every claim about how Java behaves is backed by code the gate compiled and ran, and every output shown is the output Java printed. Java 21 is the baseline: the gate compiles with `--release 21`.

- A single-file program runs exactly as a reader would run it: `java Name.java`. Its public class comes first and holds `main`.
- A tabbed program is compiled together with `javac` and run from the file with `main`, as `javac *.java && java Bank` would. Give each file its matching public class.
- At most 30 lines per file and 84 characters per line. Output blocks wrap, so they have no width limit.
- Output is stdout then stderr, as the terminal shows it. Stack-trace `at` lines are compared only as far as you show them; show the first one when the line number matters, none otherwise.
- A program that does not compile is fine when that is the point. Its Output block is the compiler's message.
- Output must be deterministic: no `hashCode()` or default `toString()` values, no timing, no randomness, no reliance on `HashSet` or `HashMap` iteration order, nothing on `System.err` unless it is an exception.
- An NPE from a local variable prints `"<local2>"` when a file is run directly, because it is compiled without variable names. Explain that once, or let the null come from a field, an array slot or a method's return value, which print the same everywhere.
- A snippet that needs Java 25 carries `java25` in its fence meta and gets a one-line note saying so. Use it only for the Java 25 notes the brief asks for.
- A block with no title is a fragment: a few lines to point at syntax, never something with an output.

**Code inside visuals and cards.** Heap views and predict cards are compiled with `-g` and run, so their NPE messages name variables (`because "b" is null`), the way an IDE prints them. Code compares are run when a pane has `output` and compiled when a pane is whole classes.

- The code may be a whole program, class members plus statements, or bare statements.
- Bare code may use any type the lesson's programs declare; the gate adds those classes automatically, taking each from the nearest program before the block (or the first one after it). So a lesson can grow a class from section to section, as lesson 01 grows `Account`.
- `out` lines, `output` and `error` must be what Java printed. `error` only needs to appear somewhere in what Java printed, so write the useful part: `"NullPointerException: Cannot invoke \"Dog.bark()\" because \"b\" is null"`, or the compiler's `"error: balance has private access in Account"`.
- A `Bad:` block or code compare pane that does not compile on purpose says so in its title, label or a note (the word "compile").

**Widths.** Lines longer than these scroll at desktop width, and a scrolled-off line end usually hides the point, so the gate rejects them:

| Where | Characters per line |
| --- | --- |
| a heap view's code | 48 |
| a code compare with 2 panes (they sit side by side) | 50 |
| everything else: programs, tabs, Bad and Good blocks, predict cards, dispatch traces | 84 |

## Links and the cast

- Link other lessons as `[lesson 09](/learn/oop-java/09-object-lifetime-and-gc)`, slugs from the curriculum. Later lessons may not exist yet; link them anyway when the brief marks a forward link. Link a lesson once, where it helps.
- Reuse the cast: `Dog`/`Animal`/`Cat`, `Account`, `Point`, `Shape` and its subclasses, `Order`/`Payment`/`Checkout`, unless the brief names others. Money is `long` (cents or paise), never `double`.

## Interview answers and checks

- A model answer is what a strong candidate says out loud: the definition, the mechanism, one concrete example. No hedging, at most 100 words.
- Each lesson check has 3 options, ids `oop-NN-...` unique across the guide, and feedback on every option. Wrong options are the misconceptions the lesson fixes, not jokes. Vary which letter is correct.

```json
{
  "id": "oop-NN-short-name",
  "label": "Quick check",
  "question": "One question, answerable in a few seconds.",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A plausible wrong answer", "feedback": "No. Why it is wrong, in one sentence." },
    { "id": "b", "text": "The right answer", "feedback": "Correct. The reason, in one sentence." },
    { "id": "c", "text": "Another plausible wrong answer", "feedback": "No. Why it is wrong." }
  ]
}
```

## Brief for a lesson agent

Give each agent this, with `NN-slug` filled in:

> Write lesson `NN-slug` of the OOP in Java guide. Read `docs/oop-java/authoring.md` (the contract) first, then your brief, lesson NN in `docs/oop-java/curriculum.md`, and `docs/oop-java/visual-kit.md` for the visual blocks. Study the pilot lesson closest to yours (`content/courses/oop-java/01-why-objects.md`, `03-references.md`, `19-static-and-dynamic-type.md` or `40-open-closed.md`) and match its voice, structure and depth: the reader is learning this for the first time, so teach every idea from the ground up in plain, friendly sentences. Create only `content/courses/oop-java/NN-slug.md`; do not edit any other file. Run `node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs content/courses/oop-java/NN-slug.md` and fix every problem until it prints OK; never weaken a claim to get past the gate, fix the code or the claim. Do not commit. Finish with the checker's output and a list of anything in the brief you could not do, and why.

## Reviewing a lesson

A second agent (or a person) reads each lesson against its brief before it ships:

1. The idea, the visuals, the mistakes and the interview questions are the ones the brief asks for.
2. Someone who has never seen the topic could follow it from top to bottom: every term is defined, every rule has its reason, nothing is assumed.
3. The model answers are right and complete enough to say in an interview. Check every factual claim the gate can't run.
4. Each visual teaches something the prose doesn't repeat, and each code block has a sentence telling the reader what to look for.
5. Nothing is padded: cut any sentence the lesson works without.
6. The page renders at 375 px and 1280 px, in light and dark.
