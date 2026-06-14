---
title: "How to Approach Any System Design Problem"
description: "A repeatable framework so you never stare at a blank page: clarify, estimate, sketch, go deep, then break it."
section: "Foundations"
order: 1
---

The hardest part of system design is the blank page. The fix is to never start from one. Good engineers run the same loop on every problem, and the loop is what we will use for the rest of this course.

## The five steps

1. **Clarify the requirements.** Separate what the system must do (functional) from how well it must do it (non-functional: scale, latency, availability). Most bad designs come from solving the wrong problem confidently.
2. **Estimate the scale.** Turn the requirements into numbers: reads per second, writes per second, storage per year. We cover the math in the next lesson. The numbers decide the architecture.
3. **Sketch the high level.** Draw the boxes and arrows: clients, a load balancer, services, caches, databases. Keep it small enough to fit on one screen.
4. **Go deep where it matters.** Pick the one or two parts that are actually hard for this problem and design them properly. For a URL shortener that is key generation; for a chat app it is connection handling.
5. **Find the bottlenecks.** Walk the request path and ask where it breaks first under load. Then add the cache, queue, replica, or shard that relieves it.

> A design is not finished when it works. It is finished when you can say where it breaks and what you would do about it.

## Functional vs non-functional

The questions worth asking up front:

| Ask about | Example |
| --- | --- |
| Core features | "Can users edit a link after creating it?" |
| Scale | "How many new links per day? How many reads per link?" |
| Read/write ratio | "Is this read-heavy or write-heavy?" |
| Latency budget | "How fast must a redirect feel?" |
| Consistency | "Is it okay if a new link takes a second to appear everywhere?" |

You will not get all the answers, and that is fine. State your assumptions out loud and design to them. An explicit assumption is something a reviewer can correct; a hidden one is a bug waiting in production.

In the next lesson we put numbers on these requirements, because the difference between a hundred users and a hundred million is the difference between a single server and everything else in this course.
