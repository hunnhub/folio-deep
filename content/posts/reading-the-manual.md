---
title: "Reading the Manual: A Case for Slowness"
description: "Most of the time we lose to software, we lose because we guessed instead of read. A defence of the unfashionable habit of reading the documentation first."
date: "2026-05-20"
tags: ["Craft", "Learning"]
---

There is a particular kind of bug that I have come to think of as a *guessing bug*. It is not caused by a typo or a race condition or an off-by-one error. It is caused by the moment, weeks earlier, when I assumed I knew how a function behaved and never checked. The code worked in the demo. It worked in review. It failed, eventually, in the one case I never imagined — the case the documentation described in a sentence I never read.

I have written more guessing bugs than I would like to admit. So this is a piece in praise of a deeply unfashionable habit: reading the manual, slowly, *before* writing the code.

## The economics are not what they seem

The argument against reading documentation is always about speed. Reading is slow; typing is fast; we have a deadline. But this accounting only works if you measure the wrong interval.

Measured from "I start typing" to "the function runs", guessing wins easily. Measured from "I start the task" to "the task is actually done and stays done", guessing loses most of the time, because the interval quietly includes:

- the time to debug behaviour you could have read about,
- the time to debug it *again* in production, where the cost is higher,
- the time the next person spends understanding code that encodes your wrong assumption,
- and the slow tax of working in a codebase built on guesses.

> The fastest way through a piece of unfamiliar software is almost never the first way you think of. It is the way the authors intended, and they usually wrote it down.

None of that shows up in the satisfying feeling of typing quickly. That feeling is the problem. It is the feeling of *motion*, and we mistake it for the feeling of *progress*.

## What "reading the manual" actually means

I do not mean reading the entire manual cover to cover. That is its own kind of procrastination. I mean something more specific and more disciplined.

Before I use an unfamiliar API, I try to answer four questions from the source of truth — the official docs, or failing that, the code:

1. **What does it return on the happy path?** Including the exact type and shape.
2. **What does it do when something goes wrong?** Throw, return `null`, return an error value, reject a promise?
3. **What are its preconditions?** What must be true before I call it?
4. **What does it *not* promise?** Ordering, idempotency, thread-safety, stability across versions.

That fourth question is the one that saves careers. Most painful surprises live in the gap between what a function happens to do today and what it *promises* to do forever.

Here is the shape of the discipline in practice. Suppose I reach for an array method I half-remember:

```js
// The guess: "sort returns a new sorted array, right?"
const sorted = numbers.sort();

// The manual: sort() sorts *in place* and returns a reference to the
// same array. It also coerces to strings by default. Both facts will
// eventually ruin your afternoon.
const sorted = [...numbers].sort((a, b) => a - b);
```

Thirty seconds of reading turns a subtle, shared-mutation bug into a non-event. The second version is not slower to *write*. It is only slower to *think of*, and only if you skipped the reading.

## Deprecation notices are letters from the future

The most underread sentences in all of software are the ones that begin with **Deprecated** or **Breaking change**. They are, quite literally, the maintainers writing to you from the future to say: *this will hurt later; here is how to avoid it.*

When a library tells you that a parameter is deprecated and will be removed, it has handed you a small, dated gift: the exact migration you will otherwise be forced to do under pressure, except now you can do it calmly. Ignoring it does not make the deadline go away. It just moves the work to the worst possible time and adds urgency to it.[^1]

I have started treating every deprecation notice as a tiny, non-negotiable task: not "I'll get to it", but "this version of the code is already living on borrowed time."

## The honest objection

There is a real counter-argument, and it deserves a fair hearing: some documentation is bad. It is out of date, or wrong, or written by someone who clearly never used the thing in anger. Reading it carefully can mislead you more confidently than not reading it at all.

This is true, and it changes the *method* but not the *principle*. When the prose lies, you read the next-most-authoritative source:

| Source | Trust it for | Be wary of |
| --- | --- | --- |
| Official docs | Intent, contracts, examples | Staleness, optimism |
| Type signatures | Shape, nullability | Lies via `any` |
| The source code | What actually happens | What's *meant* to happen |
| Tests | Guaranteed behaviour | Coverage gaps |

The skill is not "believe the manual". The skill is *knowing which manual to believe*, and reading **something** authoritative before you commit a guess to the codebase.

---

I am not arguing for slowness as a virtue in itself. Slow code review, slow deploys, slow feedback loops — those are problems to fix. I am arguing for slowness in exactly one place: the moment before you assume. That moment is cheap, and it is the only one where reading is dramatically cheaper than the alternative.

Read the manual. Not all of it. Just the part you were about to guess.

[^1]: The corollary is that *writing* good deprecation notices is one of the kindest things a maintainer can do — a small message in a bottle to every future reader who would otherwise be blindsided.
