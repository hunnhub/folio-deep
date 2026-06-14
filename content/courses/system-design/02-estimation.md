---
title: "Back-of-the-Envelope Estimation"
description: "The handful of numbers and the simple math that turn vague requirements into capacity you can design for."
section: "Foundations"
order: 2
---

Estimation sounds like a parlor trick, but it is the step that picks your architecture. You do not need precision. You need the right order of magnitude, because the design for a thousand requests per second is genuinely different from the design for ten.

## Numbers worth memorizing

A few reference points carry most of the weight:

| Quantity | Rough value |
| --- | --- |
| Reads from memory | nanoseconds |
| Reads from SSD | tens of microseconds |
| Round trip within a datacenter | under a millisecond |
| Round trip between continents | over 100 milliseconds |
| Seconds in a day | ~86,400, call it 100,000 |
| 1 million / 1 billion | 10^6 / 10^9 |

That "100,000 seconds in a day" shortcut is the one you will use constantly.

## Worked example: QPS

Say a service gets **5 million** writes per day. Average writes per second:

```text
5,000,000 writes/day ÷ 100,000 s/day = 50 writes/sec
```

Now apply two rules of thumb: traffic is read-heavy (assume 100 reads per write here) and peak is roughly 2x the average.

```text
reads/sec  = 50 × 100      = 5,000 reads/sec average
peak reads = 5,000 × 2     = 10,000 reads/sec at peak
```

Ten thousand reads per second tells you immediately that a single database will struggle, and that a cache in front of it is not optional. You reached an architectural decision with arithmetic, before drawing a single box.

## Storage

The same approach sizes your database. If each record is about 500 bytes and you add 5 million per day:

```text
per day  = 5,000,000 × 500 bytes ≈ 2.5 GB/day
per year = 2.5 GB × 365          ≈ 0.9 TB/year
```

Under a terabyte a year is comfortable for one well-indexed database for a long time, which means sharding is a later problem, not a day-one one. Knowing that keeps you from over-building.

The skill is not the multiplication. It is letting the numbers, not your instincts, decide when something is needed.
