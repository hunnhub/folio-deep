---
title: "Abstractions That Earn Their Keep"
description: "Every abstraction charges rent. Some are worth it and some quietly bankrupt the codebase. A practical test for telling them apart before you commit."
date: "2025-09-02"
tags: ["Design", "Craft"]
---

The advice we give junior engineers about abstraction is contradictory, and we rarely admit it. We tell them *don't repeat yourself* — and then we tell them *don't over-engineer*. We praise the elegant interface and we curse the framework nobody can follow. Both pieces of advice are right. The trouble is that neither tells you where the line is.

After enough years of maintaining other people's cleverness — and my own — I've stopped thinking about abstraction in terms of elegance at all. I think about it in terms of *rent*.

## Every abstraction charges rent

When you introduce an abstraction — a function, a class, an interface, a service — you are not removing complexity. You are *moving* it, and charging the codebase rent for the privilege. The rent is paid in:

- **A name to learn.** Every reader now has to know what `Repository` or `useResource` means *here*, in this codebase, which is rarely exactly what it meant in the last one.
- **A layer to trace through.** When something breaks, the debugger now stops in your abstraction, not at the real work.
- **A boundary that resists change.** The whole point of an interface is to hide what's behind it — which is wonderful until the thing you need to change is *behind it*.

An abstraction earns its keep when the value it provides exceeds that rent. The mistake is not abstracting; it is abstracting on credit and never checking whether the returns showed up.

> A good abstraction lets you forget what's behind it. A bad one forces you to remember the abstraction *and* what's behind it. The second is strictly worse than no abstraction at all.

## The test: does it let me forget?

Here is the single question I ask before keeping an abstraction:

**Can a competent reader use this correctly without looking inside it?**

If yes, it earns its keep — it has genuinely reduced what you must hold in your head. If no — if you have to read the implementation to use the interface safely — then it has *added* a layer without *removing* a burden. It is rent with no apartment.

Consider a leaky one:

```ts
// You cannot use this without knowing how it works inside.
// Does it throw or return null on a miss? Cache? Mutate the input?
// Is the second argument milliseconds or seconds? The name hides
// every decision that actually matters at the call site.
function getData(key: string, ttl: number): Data | null;
```

Now the same idea, made honest:

```ts
// The types answer the questions the name used to dodge.
type CacheResult<T> =
  | { status: "hit"; value: T }
  | { status: "miss" };

interface Cache<T> {
  /** Never throws. A miss is a value, not an error. */
  read(key: string): CacheResult<T>;
  /** TTL is a Duration, so the unit can't be guessed wrong. */
  write(key: string, value: T, ttl: Duration): void;
}
```

The second version is *more* code and *less* burden. The failure mode is in the type, so you can't forget it. The unit is in the type, so you can't get it wrong. You can use it correctly without reading a single line of its implementation. That is an abstraction earning its rent.

## Premature abstraction is a bet against learning

The other failure is subtler and more seductive: abstracting too early, before you understand the thing well enough to draw the boundary in the right place.

Early in a problem, you have the *least* information you will ever have about where the seams should go. An abstraction built then encodes your earliest, weakest understanding — and then, because it is now load-bearing, it resists the very learning that would correct it.

This is why "three strikes" is better folklore than "don't repeat yourself":

| Repetitions | What it usually means | What to do |
| --- | --- | --- |
| 1 | One case | Write it plainly |
| 2 | A coincidence, maybe | Copy it; note the duplication |
| 3 | A pattern you now understand | *Now* abstract — you can see the shape |

By the third occurrence you can finally see what is genuinely shared and what was incidental. Abstracting at one or two is not discipline; it is guessing with extra steps, and the guess hardens into a constraint.[^1]

## A short, honest checklist

Before extracting that interface, I run down a few questions:

1. **Can it be used without reading its insides?** If not, it isn't done.
2. **Do I have enough examples to know the boundary is real?** If I'm working from one or two, I wait.
3. **What change is this making *harder*?** Every abstraction trades flexibility somewhere; know where.
4. **Could a reader delete it and inline it if they disagreed?** Reversible abstractions are cheap to get wrong. Cherish them.

---

The goal was never *more* abstraction or *less* of it. The goal is abstractions that pay their rent — that let the next reader forget something true instead of remembering something extra. Build those, delete the rest, and be patient enough to learn the shape before you carve it. The duplication can wait. The wrong boundary cannot be easily un-drawn.

[^1]: The expensive version of this lesson is the framework extracted from a single application, which spends years contorting every *other* application to fit the accidental shape of the first one.
