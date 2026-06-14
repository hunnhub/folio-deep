---
title: "A Field Guide to Debugging"
description: "Debugging feels like luck when you do it by instinct and like engineering when you do it by method. A practical system for finding the bug instead of flailing at it."
date: "2025-11-15"
tags: ["Debugging", "Craft"]
---

Watch two engineers debug the same problem and you will often see two completely different activities wearing the same name. One is changing things and rerunning, hoping the output turns green. The other is *narrowing* — methodically shrinking the space where the bug could be hiding until there is only one place left for it to be.

The first feels like work and is mostly luck. The second feels slower and is mostly engineering. This is a field guide to the second kind.

## The only goal: shrink the search space

A bug lives somewhere in a space of possibilities — some line, some input, some piece of state, some assumption. Debugging is *binary search over that space*. Every action you take should cut the space roughly in half. If an action can't tell you which half the bug is in, it is not debugging; it is fiddling.

> If you are not learning something from each change, you are not debugging — you are gambling, and the house edge is your afternoon.

Hold that as the test for everything below.

## The method

### 1. Reproduce it reliably, first

A bug you cannot reproduce on demand is a bug you cannot debug; you can only haunt it. Before anything else, find the smallest, fastest sequence that makes it happen *every time*.

```bash
# Don't debug against a 40-minute end-to-end run.
# Find the one command that fails in two seconds.
$ pytest tests/test_invoices.py::test_rounding -x -q
```

If reproduction is flaky, that *is* the first bug. Make it deterministic before you touch anything else — pin the seed, freeze the clock, isolate the input. Intermittent failures are almost always a clue about hidden state or ordering, not noise to be ignored.

### 2. Read the error. All of it.

The single highest-return habit in debugging is reading the entire error message and the full stack trace, slowly, before forming a theory. The answer is in there far more often than we expect, because we have trained ourselves to skim the noise and miss the one line that names the cause.

### 3. State your assumptions, then attack the cheapest one

Write down — actually write down — what you believe must be true for the code to work:

1. The function receives the input I think it receives.
2. The input has the shape I think it has.
3. The branch I think runs is the branch that runs.
4. The value is what I think it is when it reaches the failure.

Now find the **cheapest** assumption to test and test it. Usually that is a single, well-placed observation:

```python
# Not "let me rewrite this function."
# Just: is reality what I assumed at the boundary?
import logging
log = logging.getLogger(__name__)

def apply_discount(price, rate):
    log.debug("apply_discount price=%r rate=%r", price, rate)
    return price * (1 - rate)
```

Half the time the bug announces itself right here: `rate` is `"0.2"`, a string, not `0.2`. You did not fix anything yet, but you cut the search space in half, which is the entire job.

### 4. Bisect — through code, and through time

When intuition runs out, fall back on the most reliable tool you have: mechanical bisection.

- **In space:** comment out half the work, or hard-code a value midway through the pipeline. Does the bug survive? Now you know which half holds it. Repeat.
- **In time:** if it worked last week and fails today, let version control find the exact change for you.

```bash
$ git bisect start
$ git bisect bad                 # the current, broken commit
$ git bisect good v2.3.0         # a commit you know was fine
# git checks out the midpoint; you test and tell it good or bad,
# and it converges on the one commit that introduced the bug.
```

`git bisect` is binary search made literal. Over a hundred commits it will find the culprit in about seven steps. It does not care about your theories, which is precisely its value: it cannot be misled by a hunch.[^1]

### 5. Fix the cause, then prove it

When you find it, resist the urge to patch the symptom. A `try/except` that swallows the error makes the red go away without making the bug go away; it just relocates it somewhere darker. Find the actual cause, fix *that*, and then — this is the part we skip when we are relieved — **write the test that would have caught it.** A bug without a regression test is a bug that has scheduled its own return.

## The disciplines that make it faster

None of the above works if your relationship with the problem is adversarial. A few habits keep you honest:

- **Change one thing at a time.** Two simultaneous changes can cancel out and tell you nothing — or worse, fix it for a reason you'll never learn.
- **Keep a log.** A three-line note of what you tried and what you saw will save you from testing the same dead theory twice at hour two.
- **Explain it out loud.** The rubber duck works because articulation forces you to make your assumptions explicit, and the bug is almost always inside an assumption you never said aloud.
- **Know when to stop.** Past a certain point, a walk finds the bug faster than another hour of staring. Fatigue narrows the search space in the wrong direction.

---

The difference between flailing and debugging is not talent or experience. It is whether each step you take tells you something true about where the bug *isn't*. Do that consistently and the worst bugs become long, not hard — and "long but certain" beats "fast but lucky" every single time.

[^1]: Bisection assumes the bug was introduced by a single commit and that you can label each one cleanly. When both hold, it is close to magic; when they don't, fixing *that* is, once again, the first bug.
