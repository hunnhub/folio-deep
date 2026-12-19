# CLF-C02 guide: how to write a lesson

The contract for every lesson after the pilot. Lessons 00 and 01 are the standard: read both in full before writing, and match their voice, depth and shape. The plan and each lesson's brief are in `curriculum.md`.

## Who reads it

Deepak, a software engineer who has never used AWS, studying for the exam on 31 December 2026 with about two hours a day. He wants to understand, not memorize: every fact comes with the reason behind it, every term is defined before it is used, and every section leaves him able to answer the questions the exam asks about it. He reads the lesson once, then sits its practice set in the exam room.

## Voice

- Teach in friendly, plain sentences, like a good senior colleague explaining at a whiteboard. Open sections with a concrete situation (a shop, a startup, a bank), then name the idea it shows.
- Short paragraphs, one idea each. Bold a term where it is defined, and nowhere else.
- Use AWS's exact wording for anything the exam quotes by name: the six advantages, the six pillars, the CAF perspectives, the 7 Rs, service names as they appear in exam guide v1.3.
- Never write an em dash or an en dash. Use a comma, a colon, parentheses or a new sentence. Ranges are "2 to 4".
- No exclamation marks, no hype, no filler: never "in this lesson", "let's dive in", "it's worth noting", "seamless", "robust", "leverage". The checker refuses them.
- Say why each wrong answer is wrong. That is where most of the exam's points are.

## Facts

- The exam guide v1.3 (link in `curriculum.md`) decides what is in scope. Teach the task statements your brief names, and the services listed for them.
- Read the "What changed in 2026" list in `curriculum.md`. Older prep material is wrong about support plans, Amazon Quick, SageMaker AI and a dozen services that left the exam.
- Check any fact that could have changed in 2025 or 2026 (names, plan tiers, free tier, limits, prices) against AWS's own pages (aws.amazon.com, docs.aws.amazon.com) with a web search, and list the pages you used in the practice set's `sourceBasis`. If AWS's pages and your memory disagree, AWS wins. If you cannot confirm something, leave it out.
- Prices are examples only, and say so ("about", "at the time of writing"). The exam never asks for a number.

## Shape of a concept lesson

Front matter, exactly these four fields:

```yaml
---
title: "IaaS, PaaS, SaaS, and where the cloud runs"
description: "One sentence, under 220 characters, saying what the lesson teaches."
section: "Cloud Concepts"   # one of meta.json's sections
order: 2                    # the lesson number
---
```

Then:

1. **Intro**, no heading: a concrete situation in one to three short paragraphs, then one `> [!IDEA]` callout with the sentence to remember.
2. **Teaching sections**: two to four `##` sections with headings you choose. Each leans on a picture (a figure, a cloud-kit block or a Markdown table) and the text explains what the picture shows. At most one section may go without.
3. **`## How the exam asks it`**: the trigger words that point at each answer (a table works well: "the question says" / "the answer is" / "the trap"), then one to three `exam-question` blocks with their elimination explained in the `why` of every option.
4. **`## Key takeaways`**: three to six bullets, each a complete sentence.
5. **`## Check yourself`**: one intro sentence ("Three questions, one at a time. The exam simulation under this lesson has twelve more."), then two or three `exam-question` blocks directly after each other with nothing between them, so they render as one deck. Nothing after them.

Callouts besides the intro's IDEA: `> [!TIP]`, `> [!NOTE]`, `> [!WARNING]`, five at most. Prose stays under 2,400 words (fenced blocks do not count); lesson 01 needs 1,350.

Name later lessons in words ("lesson 10 covers this"). Link only to lessons that exist: `[lesson 01](/learn/clf-c02/01-why-the-cloud-exists)`. Lessons written at the same time as yours do not exist yet for this rule: name them in words.

Build on what earlier lessons taught instead of teaching it again: read the lessons your brief touches, reuse their terms and examples where it helps, and link back ("lesson 03 told high availability and fault tolerance apart").

## Cloud-kit blocks

JSON fences rendered on the server; a block that fails validation fails the page, and the checker shows every problem with its path. The exact fields are in `lib/lesson-blocks/cloud-kit/<block>.ts`; lessons 00 and 01 use all of them.

- `exam-question`: `stem`, `options` (each `text`, `correct`, `why`), optional `task` ("1.4"), `cues`, `rule`. One correct answer needs exactly 4 options; two or three correct answers need 5 or more options. Do not write "(Select TWO.)" in the stem: the block prints it under the stem by itself (only practice-set prompts spell it out). Every `why` explains, in one or two sentences, why that option is right or wrong. `cues` are the trigger words, copied exactly from the stem; they light up after answering. `rule` is the one-line lesson of the question. Put the correct answer in different positions across the lesson.
- `concept-cards`: a set of named ideas, each with a body and the exam's trigger words. Use it for any named list the exam asks about (pillars, perspectives, strategies).
- `definition`: a definition taken apart phrase by phrase, with an optional contrast.
- `capacity-lab`: demand against paid-for capacity, by strategy; the numbers are computed from `demand`. Lesson 01 has one.
- `exam-blueprint`: the exam's shape. Lesson 00 only.
- `scene`: drawn artwork, but each scene is code in `scene.ts`. Do not use it; draw an SVG figure instead.

## Figures

Draw one to three SVG figures per lesson, each earning its place: a stack, a timeline, a comparison, a decision. Put them in `content/courses/clf-c02/assets/` named `<NN>-<what>.svg` (for example `02-responsibility-stack.svg`) and place them in the text as:

```markdown
![Alt text that describes what the figure shows, in a sentence or two, so it reads well without the picture.](/learn/clf-c02/02-responsibility-stack.svg)
```

The figure is shown at the width of the reading column (about 670 pixels, and 350 on a phone), so draw for that:

- `viewBox="0 0 960 H"`, with H up to about 600. `role="img"` and an `aria-label` on the `<svg>`.
- Text at `font-size` 18 or more, headings 22 to 26, few words per label. Real `<text>`, never outlined paths.
- The guide's paper look, as on `assets/cover.svg`: plate `#f7f5ef` with a `#e4dfd4` frame, ink `#26221c`, muted text `#7c7468`, boxes `#fdfcfa`, steel `#3a6b8a` for the neutral parts, terracotta `#9c3b27` for the one thing that matters, green `#2f7e63` for correct or saved, ochre `#bf7034` for waste. Font `ui-monospace, 'SF Mono', Menlo, monospace` for labels; `ui-sans-serif, system-ui, sans-serif` is fine for longer text.
- No gradients, no shadows, no clip art. Arrows with a small marker. Give ids a per-figure prefix (`f02-arrow`) so two figures on a page never clash.
- Look at what you drew: render each SVG to a PNG in your scratchpad with the project's own `sharp` (already in `node_modules`, e.g. `node -e "require('sharp')('in.svg',{density:144}).png().toFile('out.png')"`) and read the PNG. Fix overlaps, clipped text and crowded labels before you report.

## The practice set

Every concept lesson has `content/courses/clf-c02/exercises/<lesson-slug>.json`, sat in the exam room. Copy the structure of `exercises/01-why-the-cloud-exists.json` exactly:

- `title` ("Practice set: ..."), `description`, `level` "CLF-C02", `estimatedMinutes` and `timeLimitMinutes` both `round(questions x 90 / 65)` (12 questions: 17), `passingScorePercent` 80, `sourceBasis` (the exam guide task statements and the AWS pages used).
- 12 questions for a concept lesson (10 to 15 allowed), 20 for a checkpoint. Each has `id` like `q01-iaas-vs-paas`, `type` `single-choice` (exactly 4 options, `correctOptionId`) or `multi-choice` (5 or more options, `correctOptionIds` with 2 or 3, prompt ending "(Select TWO.)"), `skill` like "Task 1.4", `title`, `prompt`, `options` with `id` (a, b, c, ...), `text` and `feedback`, and `explanation`.
- At least one multi-choice question per set. Spread the correct letter; no letter is right more than about a third of the time.
- Write questions the way AWS does: a short scenario (a company, a requirement, a constraint), one requirement word that decides it ("most cost-effective", "least operational overhead", "highly available"), and distractors that are real AWS things which fail that requirement. No trivia, no "which is NOT", no "all of the above".
- The correct option's `feedback` starts with "Correct." and says why; every wrong option's `feedback` says why it fails this scenario.
- Do not reuse a question from the lesson.

## Checkpoints

A checkpoint (07, 17, 31, 36) is a short page whose weight is its 20-question practice set on one domain. The page says what the checkpoint covers (a table of the domain's task statements and the lessons that teach them), how to sit it (in one go, in the exam room, 28 minutes), and what to do with the result: 80% or more means move on; below that, read the report's explanations, then clear the mistake bank before the next day's lessons. No IDEA callout or closing sections are required. Questions are spread across the domain's tasks roughly by how many skills each task lists, and every `skill` is a task from that domain. They are new questions, never copies from the lessons or their practice sets.

## The checker

Run it on your lesson until it prints OK:

```
node --import ./scripts/ts-loader.mjs scripts/check-clf-lessons.mjs content/courses/clf-c02/<slug>.md
```

It validates the blocks, the shape, the deck, the figures, the links, the practice set, the dashes and the word budget.

## Boundaries

Write only your own files: the lesson, its practice set and its figures. Never edit shared code, `meta.json`, `checklist.json`, `curriculum.md` or another lesson. No git commands, no dev server, no browser, nothing installed or downloaded.
