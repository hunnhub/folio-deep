---
title: "Caching"
description: "Where to put a cache, the read and write patterns, and why the hardest part is knowing when to throw data away."
section: "Building Blocks"
order: 4
---

A cache is a small, fast copy of data kept close to where it is needed, so you avoid a slow or expensive lookup. It is the single highest-leverage tool for read-heavy systems, which is most systems.

## Where caches live

Caching happens at every layer of the request path:

- **Browser** caches static assets so they are not re-downloaded.
- **CDN** caches content at edges near users.
- **Application** caches results in memory or in a shared store like Redis.
- **Database** caches query results and keeps hot pages in memory.

When people say "add a cache" in a design, they usually mean an in-memory store like Redis sitting between the app and the database.

## The cache-aside pattern

The most common pattern is cache-aside: the application checks the cache first, and only touches the database on a miss.

```mermaid
flowchart TD
    A[Request] --> B{In cache?}
    B -->|hit| C[Return cached value]
    B -->|miss| D[Read from database]
    D --> E[Write value into cache]
    E --> C
```

In code it is just a few lines:

```ts title="cache-aside.ts"
async function getUser(id: string): Promise<User> {
  const cached = await cache.get(`user:${id}`);
  if (cached) return JSON.parse(cached);

  const user = await db.users.findById(id); // the slow path
  await cache.set(`user:${id}`, JSON.stringify(user), { ttl: 300 });
  return user;
}
```

## Write patterns and eviction

How you keep the cache and database in agreement is the real design decision:

| Strategy | How it works | Trade-off |
| --- | --- | --- |
| Cache-aside | App fills the cache on a miss | Simple; first read is slow |
| Write-through | Write to cache and database together | Consistent; slower writes |
| Write-back | Write to cache, flush to DB later | Fast writes; risk of data loss |

Because memory is finite, a cache evicts entries when full, usually with **LRU** (least recently used). And every entry should carry a **TTL** so stale data eventually expires on its own.

> There are only two hard things in computer science: cache invalidation and naming things.

That old joke is about this lesson. The cache is easy to fill and hard to keep honest. When the underlying data changes, you must either update or delete the cached copy, and getting that wrong is how users see yesterday's price today. Start with short TTLs and explicit deletes on write, and only reach for cleverness when the numbers from lesson two say you must.
