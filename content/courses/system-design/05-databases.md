---
title: "Databases: SQL, NoSQL, and Scaling"
description: "Picking a data store and making it survive scale: indexing, replication, sharding, and the trade-offs that actually bite."
section: "Building Blocks"
order: 5
---

The database is usually the part of a system that breaks first under load, because it is the one piece that holds state and cannot simply be cloned. Most of database design at scale is about working around that fact.

## SQL or NoSQL

The first decision is the shape of your store. The honest summary:

| | Relational (SQL) | Document / key-value (NoSQL) |
| --- | --- | --- |
| Schema | Fixed, enforced | Flexible |
| Joins | First-class | Avoid; denormalize instead |
| Consistency | Strong by default | Often eventual |
| Scales by | Vertically, then sharding | Horizontally by design |
| Best when | Relationships and transactions matter | Huge volume, simple access patterns |

Default to a relational database. It is well understood, keeps your data honest with constraints, and handles more scale than people expect. Reach for NoSQL when you have a specific access pattern at a volume SQL struggles with, not because it sounds modern.

## Indexing: the cheapest win

Before any fancy scaling, add the right **index**. An index is a sorted lookup structure (usually a B-tree) that turns a full-table scan into a direct jump.

```sql
-- Without an index this scans every row.
SELECT * FROM links WHERE short_code = 'a1B2c3';

-- This makes the lookup effectively instant.
CREATE INDEX idx_links_short_code ON links (short_code);
```

The cost is that every write must also update the index, so index the columns you filter and join on, not every column.

## Replication and sharding

Two moves take a database past one machine:

- **Replication** copies data to follower databases. Writes go to the primary; reads spread across the replicas. This scales reads and gives you a standby if the primary fails. The catch is **replication lag**: a replica can be a moment behind, so a user might not immediately see their own write.
- **Sharding** splits the data itself across machines by some key, for example user id. Each shard holds a slice. This is how you scale writes and storage past one box, but it is genuinely hard: cross-shard queries and transactions become painful, so you shard only when the numbers force you to.

The order is the lesson. Index first, then add read replicas, then cache, and only shard when nothing else is left. Each step buys a lot of headroom, and the later steps cost a lot of complexity.
