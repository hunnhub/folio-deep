---
title: "Worked Example: Design a URL Shortener"
description: "Tie it all together: requirements, estimates, the key-generation problem, the schema, and the read path that makes redirects fast."
section: "Case Studies"
order: 6
---

Let us run the whole framework on a classic: a service like Bitly that turns a long URL into a short one and redirects visitors back to the original.

## 1. Requirements

**Functional:** create a short link for a long URL; redirect a short link to its original; links do not change once made.

**Non-functional:** redirects must be fast (this is the hot path), the service must be highly available, and short codes must be unique.

## 2. Estimate

Assume 5 million new links per day, read-heavy at 100 reads per write.

```text
writes/sec ≈ 5,000,000 / 100,000 ≈ 50/sec
reads/sec  ≈ 50 × 100            ≈ 5,000/sec (10,000 at peak)
storage    ≈ 5M × 500 bytes/day  ≈ 2.5 GB/day, under 1 TB/year
```

So: read-heavy, modest writes, modest storage. That points straight at a single indexed database with a cache in front, exactly the building blocks from earlier lessons.

## 3. High-level sketch

```mermaid
flowchart LR
    U[User] --> LB[Load balancer]
    LB --> S[Shortener service]
    S --> C{Cache}
    C -->|hit| U
    C -->|miss| DB[(Database)]
    DB --> S
```

## 4. The hard part: generating keys

The one genuinely interesting problem is producing a short, unique code. Two solid approaches:

| Approach | How | Trade-off |
| --- | --- | --- |
| Hash and truncate | Hash the URL, take the first few characters | Simple; must handle collisions |
| Counter + base62 | Encode an incrementing id in base62 | No collisions; reveals volume |

Base62 (`a-z A-Z 0-9`) is the trick that makes codes short: 62^7 is over 3 trillion combinations in just seven characters.

```ts title="base62.ts"
const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function encode(id: number): string {
  let code = "";
  while (id > 0) {
    code = ALPHABET[id % 62] + code;
    id = Math.floor(id / 62);
  }
  return code || "0";
}
```

## 5. Schema and read path

The store is tiny:

```sql
CREATE TABLE links (
  short_code VARCHAR(10) PRIMARY KEY,
  long_url   TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);
```

The redirect is the hot path, so it must be cache-first, using the cache-aside pattern from the caching lesson:

```ts
async function resolve(code: string): Promise<string | null> {
  const cached = await cache.get(code);
  if (cached) return cached;

  const row = await db.links.findByCode(code);
  if (!row) return null;
  await cache.set(code, row.long_url, { ttl: 86_400 });
  return row.long_url;
}
```

## 6. Where it breaks

Walk the path under load and the bottleneck is the database read on a cache miss. The cache absorbs the 10,000 reads per second; the database only sees misses. If even that grows, add read replicas before you ever consider sharding, because under a terabyte a year you are nowhere near needing it.

That is the whole method: clarify, estimate, sketch, go deep on the one hard part, then name the bottleneck. Every system in this course, and every one you will design, is the same five steps with different building blocks.
