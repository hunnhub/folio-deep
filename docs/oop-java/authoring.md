# Writing a lesson: the contract

This is everything a lesson author (person or agent) needs besides the lesson's brief. Three pilot lessons set the bar, and every lesson in the guide matches them in shape, tone and density:

- [03 References](../../content/courses/oop-java/03-references.md): a heap view, three programs, traps on aliasing and null.
- [19 Static vs dynamic type](../../content/courses/oop-java/19-static-and-dynamic-type.md): a dispatch trace, real `javap` and compiler output, traps on dispatch.
- [40 Open/Closed](../../content/courses/oop-java/40-open-closed.md): a code compare, a stepped class diagram, a design trade-off.

Read the pilot closest to your lesson before writing. Then read your brief in [curriculum.md](curriculum.md) and the block formats in [visual-kit.md](visual-kit.md).

## Done means the gate passes

```bash
node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs content/courses/oop-java/NN-slug.md
```

It checks the shape below, every visual block, every lesson check, every link, the word and width limits, and it runs every piece of Java (it needs JDK 21 or newer; it finds one in `~/.jdks`, `JAVA_HOME` or the usual install folders, or set `OOP_JDK` to a JDK home). It prints exactly what Java printed when a lesson is wrong. A lesson is not done until it prints `OK`.

## The file

`content/courses/oop-java/NN-slug.md`, with the slug exactly as the curriculum lists it. Write only this file. Never edit `meta.json`, the curriculum, the kit or another lesson.

```yaml
---
title: "References: the arrow, not the box"
description: "One or two sentences, at most about 200 characters, saying what the reader will be able to do or explain."
section: "Objects and Memory"
order: 3
---
```

`section` is the part's name as `meta.json` spells it. `order` is the lesson number.

## The shape

Every concept lesson has these parts in this order. The headings are fixed text, so readers always know where they are. The overview (00), the pattern map (44), the pattern roundup (60), the LLD lessons (61 to 69) and the sprint (70, 71) have their own shapes, given in their briefs.

```markdown
The problem: 2 to 4 sentences. A snippet result the reader can't explain yet,
or a situation that hurts. No heading.

> **The idea:** the one sentence to remember.

## See it
The brief's main visual, one sentence before it saying what to watch, and at
most 4 sentences after it on what it showed. Up to 2 more small visuals or
tables. A `###` subsection is fine for a second idea the brief asks for.

## Code it
1 to 3 runnable programs, each followed by its Output block, with a sentence
or two between them pointing at the line that matters.

## Rules
Optional: a table of at most 8 rows, only when the topic has rules.

## Traps
2 to 4 predict-output cards: the gotchas interviewers use.

## In the interview
### "The question, as interviewers ask it?"
The model answer: one paragraph, at most 80 words, spoken English.

**Next they ask:** "The follow-up?" Its answer in one or two sentences.

## Check yourself
Exactly 3 lesson-check blocks.
```

## Java

Every claim about how Java behaves is backed by code the gate compiled and ran, and every output shown is the output Java printed. Java 21 is the baseline: the gate compiles with `--release 21`.

**Programs.** A runnable program is a fence titled with its file name, and its output goes in the fence right after it:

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

- The public class comes first and holds `main`, so `java Refs.java` runs it. The gate runs it exactly that way.
- At most 25 lines and 84 characters per line. Output blocks wrap, so they have no width limit.
- Output is stdout then stderr, as the terminal shows it. Stack-trace `at` lines are compared only as far as you show them; show the first one when the line number matters, none otherwise.
- A program that does not compile is fine when that is the point. Its Output block is the compiler's message (pilot 19's `Broken.java`).
- Output must be deterministic: no `hashCode()` or default `toString()` values, no timing, no randomness, no reliance on `HashSet` or `HashMap` iteration order, nothing on `System.err` unless it is an exception.
- An NPE from a local variable prints `"<local2>"` when the file is run directly, because it is compiled without variable names. Show that and explain it once (pilot 03), or let the null come from a field, an array slot or a method's return value, which print the same everywhere.
- A snippet that needs Java 25 carries `java25` in its fence meta (```` ```java title="Main.java" java25 ````) and gets a one-line note saying so. Use this only for the one-line Java 25 notes the brief asks for.
- A fence without a title is a fragment: syntax to point at, never something with an output. Keep fragments to a few lines.

**Code inside visuals.** Heap views and predict cards are compiled with `-g` and run, so their NPE messages name variables (`because "b" is null`), the way an IDE or Maven build prints them. Code compares are run when a pane has `output` and compiled when a pane is whole classes.

- The code may be a whole program, class members plus statements (like a heap view that shows `rename(Dog d)` and `main`), or bare statements.
- Bare code may use any type the lesson's programs declare, and the gate adds those classes automatically. Define a type the same way in every program of the lesson. If two programs need different `Dog`s, the cards that use `Dog` must be whole programs.
- `out` lines, `output` and `error` must be what Java printed. `error` only needs to appear somewhere in what Java printed, so write the useful part: `"NullPointerException: Cannot invoke \"Dog.bark()\" because \"b\" is null"`, or the compiler's `"error: incompatible types: Animal cannot be converted to Dog"`.
- A code compare pane that does not compile on purpose must say so in its label or a note (the word "compile").

**Widths.** Lines longer than these scroll at desktop width, and a scrolled-off line end usually hides the point, so the gate rejects them:

| Where | Characters per line |
| --- | --- |
| a heap view's code | 48 |
| a code compare with 2 panes (they sit side by side) | 50 |
| everything else: programs, fragments, predict cards, dispatch traces, 3-pane compares | 84 |

## Writing

- **Budget:** at most 900 words of prose (case studies 1,400). Code and visual data don't count. The pilots use 570 to 660.
- **Paragraphs:** at most 4 sentences. Say the thing, then stop. No recap at the end.
- **Banned:** em-dashes anywhere (code included), history openers, "in this lesson", "let's dive in", "delve", "it's worth noting", "in conclusion", exclamation marks, and rhetorical questions as transitions. At most one analogy per lesson, and only if it maps one to one onto the mechanism.
- **Voice:** plain, direct, second person where it helps. Name Java things by their exact names (`invokevirtual`, `NullPointerException`, "declared type") and define a term the first time it appears.
- **Captions** say what changed and why it matters, not what the reader can already see. 25 words at most.
- **Links:** other lessons as `[lesson 09](/learn/oop-java/09-object-lifetime-and-gc)`, slugs from the curriculum. Later lessons may not exist yet; link them anyway when the brief marks a forward link. Link a lesson once, where it helps.
- **Cast:** `Dog`/`Animal`/`Cat`, `Account`, `Point`, `Shape` and its subclasses, `Order`/`Payment`/`Checkout`, unless the brief names others. Money is `long` (cents or paise), never `double`.
- **Interview answers** are what a strong candidate says out loud: the definition, the mechanism, one concrete example. No hedging.
- **Facts** you are not sure of get checked by running code, not by sounding confident. If something can't be shown in a program (JVM internals, history of a feature), state it plainly and briefly, or leave it out.

## Lesson checks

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

Three per lesson, 3 options each, ids `oop-NN-...` unique across the guide. Wrong options are the misconceptions the lesson fixes, not jokes. Vary which letter is correct.

## Brief for a lesson agent

Give each agent this, with `NN-slug` filled in:

> Write lesson `NN-slug` of the OOP in Java guide. Read `docs/oop-java/authoring.md` (the contract) first, then your brief, lesson NN in `docs/oop-java/curriculum.md`, and `docs/oop-java/visual-kit.md` for the visual blocks. Study the pilot lesson closest to yours (`content/courses/oop-java/03-references.md`, `19-static-and-dynamic-type.md` or `40-open-closed.md`) and match its shape, density and tone. Create only `content/courses/oop-java/NN-slug.md`; do not edit any other file. Run `node --import ./scripts/ts-loader.mjs scripts/check-oop-lessons.mjs content/courses/oop-java/NN-slug.md` and fix every problem until it prints OK; never weaken a claim to get past the gate, fix the code or the claim. Do not commit. Finish with the checker's output and a list of anything in the brief you could not do, and why.

## Reviewing a lesson

A second agent (or a person) reads each lesson against its brief before it ships:

1. The idea, the visual and the traps are the ones the brief asks for, and the interview questions match its "Asked as".
2. The model answers are right and complete enough to say in an interview. Check every factual claim the gate can't run.
3. Each visual teaches something the prose doesn't repeat. No step merely restates the code.
4. Nothing is padded: cut any sentence the lesson works without.
5. The page renders at 375 px and 1280 px, in light and dark.
