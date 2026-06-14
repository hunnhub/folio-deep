---
title: "The Event Loop, Without the Hand-Waving"
description: "Promises don’t run ‘later’ in some vague sense. They run at a precise, predictable moment. Here is the model that makes asynchronous JavaScript stop being mysterious."
date: "2026-03-08"
tags: ["JavaScript", "Systems"]
---

Most explanations of the JavaScript event loop stop exactly where it gets interesting. They tell you that JavaScript is single-threaded, that the event loop "handles async stuff", and that you shouldn't block it. All true, all useless when you are staring at output that printed in the wrong order.

The good news is that the real model is small. Once you hold it precisely, the surprises disappear and you can *predict* the order of asynchronous code instead of running it to find out.

## Three places code can live

At any instant, your asynchronous program is described by three structures.

![A diagram of the event loop: the call stack drains, the microtask queue empties completely, then one macrotask runs, and the cycle repeats.](/event-loop.svg)

The **call stack** is the part everyone knows: the synchronous frames currently executing. While anything is on the stack, *nothing else can run*. There is no preemption.

The other two are queues, and the entire mystery of async JavaScript lives in the difference between them:

- The **microtask queue** holds the continuations of promises — every `.then` callback, every line after an `await`, plus `queueMicrotask`.
- The **macrotask queue** holds everything else the host hands you: `setTimeout`, I/O completions, UI events.

## The one rule that explains everything

The event loop runs a tiny, rigid algorithm. Burn it into memory and you will never be surprised again:

> Run synchronous code to completion. Then drain the **entire** microtask queue. Then take **one** macrotask, run it to completion, and drain the entire microtask queue again. Repeat.

The asymmetry is the whole point. Microtasks are drained *completely* between every other unit of work; macrotasks are taken *one at a time*. That is why a promise chain always finishes before the next timer fires, no matter how you nest them.

Let me make it concrete.

```js title="ordering.js" showLineNumbers
console.log("1: sync");

setTimeout(() => console.log("2: timeout"), 0);

Promise.resolve().then(() => console.log("3: promise"));

console.log("4: sync");
```

People guess `1, 2, 3, 4` because the timeout was registered first. The actual output is:

```text
1: sync
4: sync
3: promise
2: timeout
```

Walk it through the rule. Lines 1 and 4 are synchronous, so they run first, in order. The timeout's callback goes to the *macrotask* queue; the promise's callback goes to the *microtask* queue. When the stack empties, the loop drains microtasks **before** touching macrotasks — so `3` beats `2`, even though the timer was scheduled earlier and asked for `0` milliseconds.

### Why `await` is just `.then` in disguise

The trick to reading `async`/`await` is to remember that everything after an `await` is a microtask — it is the `.then` callback the syntax is hiding.

```js
async function run() {
  console.log("a");
  await null;          // suspend; the rest becomes a microtask
  console.log("b");    // runs after the current sync code, before timers
}

run();
console.log("c");      // still synchronous
// → a, c, b
```

`console.log("a")` runs synchronously because everything up to the first `await` does. The `await` then schedules the remainder as a microtask and *returns control to the caller*, so `c` prints before `b`. The function did not "pause the program"; it paused *itself* and let the stack unwind.

## Microtasks vs. macrotasks at a glance

| | Microtasks | Macrotasks |
| --- | --- | --- |
| Examples | `.then`, `await`, `queueMicrotask` | `setTimeout`, I/O, events |
| Drained | **all of them**, every tick | **one** per tick |
| Can starve the loop | yes, if one schedules another forever | no |
| Runs before render | yes | the next one runs after |

That "can starve the loop" row is not academic. A microtask that schedules another microtask, which schedules another, will never let a macrotask — or a paint — run:

```js
function starve() {
  Promise.resolve().then(starve); // the page now freezes
}
```

The loop dutifully drains the microtask queue *completely* before doing anything else, and the queue never empties. No timer fires. No frame renders. The tab hangs, and it is technically working exactly as designed.[^1]

## Why this is worth holding precisely

This is not trivia. The model pays off the moment you need to reason about real behaviour:

- **Batching state updates** until the current synchronous work finishes — frameworks lean on microtask timing to do exactly this.
- **Yielding to the browser** so a long task does not block paint, by deliberately scheduling a *macrotask* instead of a microtask.
- **Debugging "why did this log out of order"**, which stops being a mystery and becomes a two-line trace through the rule above.

The event loop is not a black box labelled "async stuff happens here". It is a short, deterministic algorithm. Learn the algorithm, and asynchronous JavaScript becomes something you can read off the page.

[^1]: This is the asynchronous cousin of the infinite `while (true)` loop — except it can sneak past code review, because each individual callback looks harmless and returns immediately.
