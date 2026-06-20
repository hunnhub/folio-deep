# System Design, From the Ground Up: My Learning Roadmap

This is my private map, not a course page. It does not render in the site (it lives outside `content/`). It exists so that when I finish one lesson I know exactly what the next one is, why it comes next, and what idea it is supposed to plant.

## How I use this

For each lesson I run the same loop, the one from lesson 0:

1. **Draft with AI** using the brief below. Each entry already says what the lesson must answer, what to cover, the trade-off to sharpen, and a real system to study. That is the prompt.
2. **Build the tiny version and break it.** The brief gives me a hands-on task. A toy that argues back teaches more than the article did.
3. **Go to the primary sources** to go deeper, then come back and fix what I got wrong. Re-derive, do not recall.

Rules I am holding myself to, so this stays the real thing and not a question bank:

- **One hard idea per lesson.** If a lesson needs two, it is two lessons.
- **Every block earns its place with a trade-off**, never "here is a cache, memorize it."
- **Numbers before boxes.** Estimate first, draw second.
- **Callbacks over repetition.** Later lessons lean on the latency ladder, the knee, the nines, fan-out. They are noted so the through-lines stay visible.

## The shape of the path

The order is a dependency graph, not a list. You cannot reason about replication until you have felt how slow the network is, and you cannot feel that until you know what one machine actually does. So the path starts at a single computer and works outward to the planet.

```mermaid
flowchart TD
    A[I. Foundations<br/>mindset, method, numbers] --> B[II. The Ground It Runs On<br/>one machine, the network]
    B --> C[III. Building Blocks<br/>stateless services, LB, cache, queues]
    C --> D[IV. Storing Data at Scale<br/>engines, indexes, replication, sharding]
    D --> E[V. Distributed Systems<br/>failure, consistency, consensus]
    E --> F[VI. Keeping It Alive<br/>reliability and operations]
    F --> G[VII. Architecture and Boundaries<br/>how to cut the system]
    G --> H[VIII. Case Studies<br/>graded, one new constraint each]
```

## How my current files map

I have eight files. Two are real, six are placeholders. They all slot into the bigger map cleanly:

| Current file | Becomes | Status |
| --- | --- | --- |
| `00-why-system-design.md` | Lesson 1 | done, keep |
| `01-how-to-approach.md` | Lesson 2 | flesh out |
| `02-estimation.md` | Lesson 3 | flesh out |
| `03-important-numbers.md` | Lesson 4 | done, keep |
| `04-caching.md` | Lesson 14 | flesh out, and it splits (14 to 16) |
| `05-load-balancing.md` | Lesson 12 | flesh out |
| `06-databases.md` | Lessons 19 to 25 | this one placeholder is really seven lessons |
| `07-url-shortener.md` | Lesson 42 | flesh out, becomes the template for case studies |

The numbering below is **learning order**, not filenames. I will keep filenames sensible as I go (likely a two-digit prefix per part), but the order is what matters. If the full list ever feels too long to publish as one course, the natural cut points are the part boundaries, and Parts I to IV alone are a complete first course.

---

# Part I — Foundations

*The mindset, the method, and the numbers. This part is not about systems, it is about how to think about them so nothing later has to be memorized.*

### 1. Why System Design, and How to Actually Learn It  `done`
**Through-line:** What is this subject really, when do I need it, and how do I learn it so it sticks?
**Covers:** trade-offs as the whole game, the physics that shapes systems, the knee, "you are not Google," interview vs real system design, the learning loop.
**Already written.** It is the north star for everything below.

### 2. How to Approach Any System Design Problem  `flesh out`
**Through-line:** How do I never face a blank page?
**Covers:** the five-step loop (clarify, estimate, sketch, go deep, find the bottleneck); functional vs non-functional requirements; stating assumptions out loud; the idea that a design is finished only when I can say where it breaks.
**Trade-off:** breadth vs depth in a fixed time. Where do I choose to go deep, and what do I deliberately leave shallow?
**Study & build:** take one app on my phone and run the five steps on it in a notebook, ending with one sentence naming where it breaks first.

### 3. Back-of-the-Envelope Estimation  `flesh out`
**Through-line:** How do I turn a vague requirement into a number before writing code?
**Covers:** the multiply-and-divide method; QPS from daily actives; storage per year; bandwidth; the "per day divided by 100k is per second" trick; sizing for peak, not average.
**Trade-off:** precision vs speed. Right power of ten beats a precise wrong model. Knowing when "off by 2x" is fine and "off by 1000x" is fatal.
**Study & build:** estimate the QPS, storage/year, and egress of an app I use, then look up any public numbers and see how close the order of magnitude was.

### 4. Important Numbers: A Feel for Scale  `done`
**Through-line:** Which dozen anchors and ratios let me reason on the spot?
**Covers:** latency ladder, throughput ceilings, data sizes, the time denominators, availability nines, tail latency, a full worked envelope.
**Already written.** Everything downstream calls back to this. Memory ~100ns, SSD ~100us, disk ~10ms, cross-world ~150ms is the spine.

---

# Part II — The Ground It Runs On

*Most system design content starts at "draw a load balancer." That is starting in the middle. This part is the ground floor almost nobody teaches: what one machine is, how it serves many people at once, and what the network actually costs. Skip it and every later trade-off is something I memorize instead of something I feel.*

### 5. Anatomy of a Single Machine
**Through-line:** What is a "server," concretely, from a designer's point of view?
**Covers:** CPU cores and what a core does in a nanosecond; the memory hierarchy as a designer sees it (registers, caches, RAM, SSD, disk); the NIC; what "dozens of cores, hundreds of GB of RAM, terabytes of SSD, 10 to 25 Gbps" really buys; how this maps onto the latency ladder from lesson 4.
**Trade-off:** the entire memory hierarchy is one long trade of speed for space. Naming which level a piece of data lives at is half of performance.
**Study & build:** find the specs of one cloud instance type (say an AWS m-series) and translate each number into "how many requests could this serve" using lesson 4's ratios.

### 6. Concurrency on One Box: Processes, Threads, and the Event Loop
**Through-line:** How does one machine serve thousands of users at the same time?
**Covers:** processes vs threads; blocking vs non-blocking I/O; CPU-bound vs I/O-bound work; the event loop and why Node and Nginx use it; the cost of a context switch; the C10K problem; why "waiting" is not "working." (Pairs with my post *The Event Loop Without Hand-Waving*.)
**Trade-off:** thread-per-request (simple, memory-heavy) vs event loop (efficient, harder to reason about, one blocking call poisons everything).
**Study & build:** write a server two ways, one thread-per-request and one async, then throw a slow handler at each and watch which one falls over and how.

### 7. Vertical Scaling and Its Limits
**Through-line:** How far does one big machine actually get me, and what wall do I hit first?
**Covers:** scaling up before scaling out; why one box goes further than people think (callback to the throughput ladder); the real walls (CPU saturation, RAM, the serial round-trip bottleneck from lesson 4, connection limits, and the single point of failure); the cost curve of bigger boxes.
**Trade-off:** vertical (simple, no distributed-systems tax, but a ceiling and a single point of failure) vs horizontal (no ceiling, but now everything in Parts IV and V applies).
**Study & build:** take last lesson's server, load-test it, find the resource that saturates first, and write down the exact number where it bends. That bend is my knee.

### 8. The Network Is the Computer: IP, TCP, and UDP
**Through-line:** What actually happens when one machine talks to another, and why is it the slow, unreliable part?
**Covers:** packets and IP; the TCP three-way handshake and why the first request pays for it; TCP reliability and ordering vs UDP speed and "fire and forget"; ports and sockets; what a "connection" costs to open and keep; head-of-line blocking.
**Trade-off:** TCP (reliable, ordered, slower to start) vs UDP (fast, lossy, used by DNS, video, QUIC). Reliability is not free.
**Study & build:** open a connection and watch the handshake in Wireshark or `tcpdump`; measure the latency difference between a fresh connection and a reused one.

### 9. DNS, and How a Request Finds a Server
**Through-line:** I typed a name, so how did the request find an IP, and how is that itself a scaling tool?
**Covers:** the resolution chain (resolver, root, TLD, authoritative); TTLs and caching; DNS as a crude load balancer and failover mechanism; anycast; why DNS changes are slow to propagate.
**Trade-off:** TTL length. Short TTL means fast failover but more lookups and load; long TTL means cheap but slow to react when a server dies.
**Study & build:** `dig` a few large sites, read their TTLs and multiple A records, and reason about what their DNS setup says about their failover strategy.

### 10. HTTP, TLS, and the Request/Response Lifecycle
**Through-line:** What is the protocol the whole web runs on, and why is statelessness the gift that makes scaling possible?
**Covers:** HTTP methods, status codes, headers; HTTP/1.1 vs HTTP/2 (multiplexing) vs HTTP/3 (QUIC over UDP); keep-alive and connection reuse; the TLS handshake and its round-trip cost; why HTTP being stateless is what lets me run many identical servers.
**Trade-off:** statelessness pushes state somewhere else (sessions, tokens, the database) but in exchange any server can handle any request, which is the foundation of Part III.
**Study & build:** make the same request over HTTP/1.1 and HTTP/2, watch connection reuse in the browser network panel, and measure how much a cold TLS handshake adds.

---

# Part III — Building Blocks

*The reusable parts that show up in almost every system. The discipline here: never define a block, always derive when to reach for it and what it costs.*

### 11. Stateless Services and Horizontal Scaling
**Through-line:** What is the one move that turns "one server" into "as many as I need"?
**Covers:** stateless vs stateful services; cattle not pets; where session state goes when the app holds none (sticky sessions vs shared session store vs tokens); why this is the precondition for load balancing.
**Trade-off:** moving state out adds a hop (a shared store) but buys the ability to add and kill servers freely. The hop is the price of elasticity.
**Study & build:** run two copies of a stateful app behind a round-robin proxy, watch logins break, then fix it by externalizing the session and see it heal.

### 12. Load Balancing  `flesh out`
**Through-line:** Given many identical servers, how do I spread traffic, and who balances the balancer?
**Covers:** L4 (transport) vs L7 (application) balancing; algorithms (round-robin, least-connections, hashing); health checks and draining; sticky sessions; the LB as a single point of failure and how to make it highly available.
**Trade-off:** L4 (fast, dumb, cannot read the request) vs L7 (smart routing, TLS termination, more work per request). And: even distribution vs session affinity.
**Study & build:** put a real LB (Nginx or HAProxy) in front of three servers, kill one mid-traffic, and confirm health checks route around it.

### 13. Reverse Proxies, API Gateways, and the Edge
**Through-line:** What lives at the front door of a system, and why is it not just a load balancer?
**Covers:** forward vs reverse proxy; what a reverse proxy adds (TLS termination, compression, caching, routing); the API gateway pattern (auth, rate limiting, request shaping, aggregation); what belongs at the edge vs the origin.
**Trade-off:** a gateway centralizes cross-cutting concerns (good) but becomes a chokepoint and a single thing that can take everything down (risk).
**Study & build:** configure a reverse proxy to terminate TLS, cache a static route, and route `/api` and `/static` to different backends.

### 14. Caching  `flesh out`
**Through-line:** Why is this the single highest-leverage tool I have, and where do I put one?
**Covers:** why caching wins (callback: memory is ~1000x closer than disk, ~1,000,000x closer than the other side of the world); the cache layers (client, CDN, reverse proxy, application, database); patterns (cache-aside, read-through, write-through, write-back, write-around); eviction (LRU, LFU, TTL).
**Trade-off:** speed bought with freshness. The moment I cache, there are two copies of the truth and they will disagree. Fine for a profile, fatal for a balance.
**Study & build:** add a cache-aside layer to a slow endpoint, measure the latency drop and the hit rate, then change the underlying data and watch it serve stale.

### 15. Cache Invalidation, Stampedes, and Hot Keys
**Through-line:** Caching is easy until you have to keep it correct under load. How does it actually bite?
**Covers:** the two hard problems (naming things, invalidation); TTL vs explicit invalidation vs write-through; the cache stampede / thundering herd (callback to lesson 1's profile example) and fixes (locking, request coalescing, early recompute); hot keys and the celebrity problem; negative caching.
**Trade-off:** aggressive TTLs (fresh, more misses, more origin load) vs long TTLs (cheap, staler). And consistency vs availability of the cache itself.
**Study & build:** reproduce a stampede by expiring a hot key while hammering it, watch the origin get crushed, then add request coalescing and watch it survive.

### 16. CDNs and Serving Bytes Close to Users
**Through-line:** The speed of light is a hard floor, so how do I make things feel instant across the planet?
**Covers:** edge caching and points of presence; push vs pull CDNs; cache keys and cache-control headers; static vs dynamic content at the edge; why the photo app in lesson 4 did not suggest a CDN, it mandated one (callback).
**Trade-off:** moving data to the edge cuts latency but multiplies the copies to invalidate and the cost. Edge freshness vs origin simplicity.
**Study & build:** put a real CDN in front of an asset, measure latency from a far-away region before and after, and test how a purge propagates.

### 17. Message Queues and Asynchronous Work
**Through-line:** When should work stop being part of the request, and what does decoupling buy me?
**Covers:** synchronous vs asynchronous; what a queue gives (decoupling producers from consumers, buffering spikes, smoothing load, retrying failures); when to make work async (email, image processing, anything slow the user need not wait for); the basic producer-queue-consumer shape.
**Trade-off:** async buys resilience and smoother load but costs simplicity and immediacy. Now the user gets "we are working on it" instead of an answer, and I have a new piece that can back up.
**Study & build:** move a slow step (say thumbnailing) out of the request path into a queue and worker, then spike the input and watch the queue absorb what would have melted the synchronous version.

### 18. Streams, Delivery Guarantees, Ordering, and Backpressure
**Through-line:** Once work is async, what are the real guarantees, and where does it go wrong?
**Covers:** queues (RabbitMQ, SQS) vs logs/streams (Kafka); at-most-once vs at-least-once vs the myth of exactly-once; ordering guarantees and partitions; consumer groups; dead-letter queues; idempotent consumers; backpressure when consumers fall behind.
**Trade-off:** stronger delivery and ordering guarantees cost throughput and add coordination. At-least-once plus idempotency is usually the honest sweet spot.
**Study & build:** make a consumer crash mid-message and prove it either drops or duplicates, then add an idempotency key so reprocessing is safe.

---

# Part IV — Storing Data at Scale

*The database is the part that breaks first under load, because it is the one piece that holds state and cannot simply be cloned. This is the heart of the whole subject, which is why my single "Databases" placeholder becomes seven lessons. This is also where Designing Data-Intensive Applications becomes my main companion.*

### 19. How Databases Actually Store Data: Pages, B-Trees, and LSM-Trees
**Through-line:** What is happening on disk when I write a row, and why does that decide everything above it?
**Covers:** pages and the disk/memory boundary; B-trees (read-optimized, update in place) vs LSM-trees (write-optimized, append and compact); the write-ahead log; why "sequential beats random" (callback to lesson 4) shapes engine design; how this maps to Postgres vs Cassandra/RocksDB.
**Trade-off:** read-optimized vs write-optimized storage. You cannot be best at both, and the workload decides which to favor.
**Study & build:** insert a few million rows into a B-tree store and an LSM store, then compare read-heavy and write-heavy workloads and watch the curves cross.

### 20. Indexing, Deeply
**Through-line:** What is an index really, and why is it the cheapest scaling win and a hidden write tax?
**Covers:** index as a sorted side structure; B-tree vs hash vs inverted indexes; primary vs secondary; composite and covering indexes; the query planner using or ignoring an index; the cost every index adds to every write.
**Trade-off:** every index speeds reads and slows writes and eats space. Index the columns you filter and join on, not every column.
**Study & build:** run a query with `EXPLAIN`, watch the full scan, add the right index, watch it become a seek, then measure how much that index slowed inserts.

### 21. The Relational Model, ACID, and Transactions
**Through-line:** What does a relational database guarantee that keeps my data honest, and when do I truly need it?
**Covers:** tables, keys, normalization; ACID; transactions; isolation levels (read committed, repeatable read, serializable) and the anomalies each prevents (dirty/non-repeatable reads, phantoms); optimistic vs pessimistic locking.
**Trade-off:** stronger isolation prevents more anomalies but costs concurrency and throughput. Most systems do not need serializable, and that is a deliberate choice, not an accident.
**Study & build:** run two concurrent transactions that corrupt a balance under a weak isolation level, then raise the level and watch the anomaly disappear, and the throughput drop.

### 22. SQL vs NoSQL, Honestly  `flesh out`
**Through-line:** How do I actually choose a data store, past the buzzwords?
**Covers:** the real decision (access patterns and scale, not fashion); the four NoSQL families (key-value, document, wide-column, graph) and what each is genuinely good at; denormalization; "default to boring relational and reach for NoSQL when a specific access pattern at a specific volume forces it."
**Trade-off:** SQL (relationships, transactions, flexibility of query) vs NoSQL (horizontal scale, simple fast access patterns, schema flexibility). You usually trade ad-hoc query power for scale.
**Study & build:** model the same domain (say a social graph or a product catalog) in both a relational schema and a document store, and feel which queries each makes easy or painful.

### 23. Replication: Copies for Reads and for Survival
**Through-line:** How do I get a database past one machine for reads and for failure?
**Covers:** leader-follower, multi-leader, leaderless replication; synchronous vs asynchronous; replication lag and the read-your-own-writes problem; failover and split-brain; how replication relates to the availability nines (callback).
**Trade-off:** async replication (fast writes, but a replica can be behind and failover can lose data) vs sync (durable, but slower and more fragile to a slow replica).
**Study & build:** set up a primary and replica, write to the primary, immediately read the replica, and catch the stale read. Then reason about how a user would experience that.

### 24. Partitioning and Sharding
**Through-line:** How do I split data itself across machines when one box cannot hold it or write it fast enough?
**Covers:** range vs hash partitioning; consistent hashing and why it beats naive modulo when nodes change; the partition key choice; rebalancing; the hot-shard / celebrity problem (callback to hot keys); why cross-shard queries and transactions are genuinely painful.
**Trade-off:** sharding buys near-unlimited write and storage scale and charges you cross-shard joins, distributed transactions, and rebalancing pain. Shard last, only when nothing else is left.
**Study & build:** shard a dataset by a bad key, create a hot shard on purpose, watch one node carry everything, then re-key and rebalance.

### 25. Beyond the Row Store: Blob, Search, Time-Series, and Graph
**Through-line:** When is a general database the wrong tool, and what replaces it?
**Covers:** object/blob storage for large files and why petabytes of images never go in a database (callback to lesson 4's photo app); inverted indexes and search engines (Elasticsearch); time-series databases; graph databases; polyglot persistence and its cost.
**Trade-off:** specialized stores are dramatically better at their one job and add operational surface area, another system to run, back up, and reason about.
**Study & build:** store image metadata in a database and the bytes in object storage, wire the two together, and serve a file through a signed URL.

---

# Part V — Thinking in Distributed Systems

*The deep "why it is hard." Up to here, scaling felt like adding parts. Now the parts have to agree with each other over an unreliable network with no shared clock, and that is a different and harder world. This is the part that separates people who have run real systems from people who have read about them.*

### 26. Why Distributed Systems Are Hard: Partial Failure and the Fallacies
**Through-line:** What changes the moment my system spans more than one machine?
**Covers:** the eight fallacies of distributed computing; the network is unreliable, slow, and insecure; there is no global clock; partial failure (some parts up, some down, some just slow) as the normal case, not the exception; why "is it down or just slow" is unanswerable in general.
**Trade-off:** every machine I add buys capacity and charges me a new way to fail. More parts in a row means lower combined availability (callback to the multiplying nines).
**Study & build:** introduce a network partition between two services with `tc`/`toxiproxy` and watch a system that assumed the network was reliable do something deeply wrong.

### 27. Time, Order, and Causality
**Through-line:** In a system with no shared clock, what does "happened before" even mean?
**Covers:** why wall-clock time lies across machines (clock skew, NTP); logical clocks (Lamport); vector clocks; happens-before and causality; how this underlies conflict resolution in replication.
**Trade-off:** physical clocks (intuitive, wrong across machines) vs logical clocks (correct ordering, no human meaning). You cannot have both cheaply.
**Study & build:** generate events on two machines using only wall-clock timestamps, produce an ordering that is provably wrong, then redo it with a logical counter.

### 28. Consistency Models, From Strong to Eventual
**Through-line:** "Consistency" is not one thing, so what is the actual spectrum and what does each level cost?
**Covers:** linearizable, sequential, causal, read-your-writes, monotonic reads, eventual; what each guarantees and forbids; which real systems pick which; why "eventual" is a precise promise, not a hand-wave.
**Trade-off:** stronger consistency costs latency and availability (the heart of the next lesson). Most consumer reads are fine eventual; money usually is not.
**Study & build:** take the replication lab from lesson 23 and classify exactly which consistency level the reader is getting, then change a setting to move one rung up the spectrum.

### 29. CAP and PACELC, Done Properly
**Through-line:** What does the famous theorem actually say, past the T-shirt version?
**Covers:** consistency, availability, partition tolerance, and why partition tolerance is not optional in the real world; the real choice (during a partition, choose consistency or availability); PACELC and the part CAP forgets (even with no partition, you trade latency against consistency); how Dynamo-style and Spanner-style systems sit on opposite ends.
**Trade-off:** the whole lesson is the trade-off. The skill is saying which one a given feature should pick and why, not reciting the letters.
**Study & build:** for three features I use (a like count, a password change, a bank transfer), decide CP or AP and defend each choice in one sentence.

### 30. Consensus, Quorums, and Agreement
**Through-line:** How do machines agree on a single value when any of them can fail?
**Covers:** why agreement is needed (a single leader, a config, a lock); quorums and the R + W > N rule; Paxos and Raft at the mental-model level (leader election, log replication), not the proof; where consensus quietly lives (etcd, ZooKeeper, Consul).
**Trade-off:** consensus buys correctness under failure and charges latency (every decision needs a majority round trip) and complexity. You use it for the few things that must be exactly right.
**Study & build:** run a three-node etcd or a Raft toy, kill the leader, watch a new one get elected, then partition it and watch the minority side refuse to make progress.

### 31. Idempotency, Exactly-Once, and Distributed Transactions
**Through-line:** How do I make an operation safe to retry across services when the network can lie about whether it worked?
**Covers:** why exactly-once delivery is a myth and what people really mean (effectively-once via idempotency); idempotency keys; two-phase commit and why it blocks; the saga pattern for long-running cross-service workflows; the dual-write problem and the outbox pattern; change data capture.
**Trade-off:** distributed transactions (strong, but slow and fragile, a stuck coordinator blocks everyone) vs sagas (resilient, but eventually consistent and you must design compensations).
**Study & build:** build a two-step "charge then ship" flow, kill it between steps, observe the money/goods inconsistency, then make it safe with an idempotency key and a saga compensation.

---

# Part VI — Keeping It Alive

*Designing a system is the easy half. The hard half is that it has to keep its promises at 3am while a database is on fire. This part is the operational reality: failure as a given, the toolkit for surviving it, and the instruments for seeing what is happening.*

### 32. Designing for Failure: Redundancy and Failover
**Through-line:** If everything fails eventually, how do I build something that stays up anyway?
**Covers:** failure as the normal case; redundancy (N+1, active-passive vs active-active); failover and its risks; eliminating single points of failure; blast radius and isolation; the availability math (serial dependencies multiply down, redundant copies multiply the failures away, callback to lesson 4).
**Trade-off:** every nine costs roughly ten times the last. The real question is never "more nines," it is "how many does this actually need and what will I pay."
**Study & build:** take a system with one obvious single point of failure, add a redundant copy with failover, then calculate the before-and-after availability with the nines math.

### 33. Timeouts, Retries, Backoff, and Circuit Breakers
**Through-line:** When a dependency is slow or down, how does my service avoid going down with it?
**Covers:** why every remote call needs a timeout; retries and the retry-storm trap; exponential backoff with jitter; circuit breakers; bulkheads to isolate failures; failing fast vs hanging.
**Trade-off:** retries improve success on transient blips but can amplify an overload into a self-inflicted DDoS. Backoff plus jitter plus a breaker is how you get the upside without the storm.
**Study & build:** point a service at a dependency I can make slow, watch naive retries amplify the pain, then add timeout, backoff, jitter, and a breaker and watch it degrade gracefully instead.

### 34. Rate Limiting, Load Shedding, and Backpressure
**Through-line:** When more load arrives than I can serve, how do I stay up by serving less instead of falling over?
**Covers:** the knee, and why a system past it does not slow down, it collapses (callback to lesson 1); token bucket and leaky bucket; where to enforce limits (edge, gateway, service); load shedding low-value work first; graceful degradation; backpressure as the signal to slow producers.
**Trade-off:** rejecting or degrading some requests on purpose to keep the rest healthy. A fast "no" beats a slow collapse.
**Study & build:** implement a token-bucket limiter, drive traffic past the knee, and show that with shedding the system holds a flat latency while without it everything times out.

### 35. Observability: Logs, Metrics, and Traces
**Through-line:** I cannot fix what I cannot see, so what do I measure and how?
**Covers:** the three pillars (logs, metrics, traces) and what each answers; structured logging; the RED and USE methods; distributed tracing across services; why I alert on p99 not averages (callback to tail latency); SLIs and SLOs as the definition of "good enough"; alert on symptoms, not causes.
**Trade-off:** more instrumentation means more insight and more cost and noise. The skill is measuring the few signals that actually predict user pain.
**Study & build:** add metrics and a trace to a two-service call, deliberately slow one service, and find the culprit from the dashboard alone without reading code.

### 36. Capacity, Autoscaling, and the Knee
**Through-line:** How much do I provision, and can the system size itself?
**Covers:** capacity planning from the estimation in lessons 3 and 4; headroom and why you run below the knee; horizontal autoscaling and its lag (it reacts after the spike, not before); scaling stateful vs stateless tiers; the cost of idle capacity vs the cost of an outage.
**Trade-off:** tight provisioning saves money and risks the knee under a spike; generous provisioning is safe and wasteful. Autoscaling helps but cannot beat a spike faster than it can boot.
**Study & build:** load-test to find the knee, set an autoscaler with a target below it, then hit it with a sudden spike and measure how long the gap between "overloaded" and "new capacity ready" actually is.

### 37. Shipping Safely: Deploys, Migrations, and Feature Flags
**Through-line:** Most outages come from changes, so how do I change a live system without breaking it?
**Covers:** blue-green, canary, and rolling deploys; backward-compatible (expand-contract) schema migrations; feature flags and gradual rollout; fast rollback; why a five-nines budget can vanish in one bad deploy (callback).
**Trade-off:** moving fast vs blast radius. Canaries and flags cost process and indirection but shrink the cost of being wrong from "everyone" to "one percent."
**Study & build:** perform an expand-contract migration (add column, dual-write, backfill, switch reads, drop old) on a running app without downtime, then practice a one-command rollback.

---

# Part VII — Architecture and Boundaries

*How to cut a system into pieces. This is where judgment matters most and where "you are not Google" does the most work, because the wrong boundaries cost more than almost any other mistake in this list.*

### 38. Monolith, Microservices, or In Between
**Through-line:** Should this be one deployable or many, and what does splitting really cost?
**Covers:** the honest trade-offs; the modular monolith as the underrated default; Conway's law; the distributed-monolith anti-pattern; what microservices actually buy (independent scaling and deploys, team autonomy) and charge (network calls, distributed failure, every problem in Part V); when the split is worth it.
**Trade-off:** monolith (simple to build and reason about, scales as one lump, couples teams) vs microservices (independent and scalable, and now you own a distributed system with all of Part V's taxes).
**Study & build:** take a small monolith and split one genuinely independent capability out as a service, then list everything that got harder (a deploy, a transaction, a debugging session).

### 39. Service Boundaries and Data Ownership
**Through-line:** If I do split, where do the seams go, and who owns the data?
**Covers:** coupling and cohesion; one database per service and why shared databases recreate the monolith; the dual-write problem again; events and change data capture as the integration seam (callback to outbox); domain-driven boundaries.
**Trade-off:** clean boundaries with data ownership give independence but force async integration and eventual consistency across services. Shared data is convenient and quietly fatal.
**Study & build:** find two services secretly sharing a table, give each its own store, and replace the shared read with an event or an API call.

### 40. API Design: REST, gRPC, GraphQL, and Versioning
**Through-line:** How do parts of the system talk, and how do I change that contract without breaking callers?
**Covers:** REST vs gRPC vs GraphQL and what each is good at; synchronous request/response vs async messaging; pagination, filtering, idempotent endpoints; versioning and backward compatibility; the backend-for-frontend pattern; designing for the caller.
**Trade-off:** REST (simple, universal, cacheable) vs gRPC (fast, typed, internal, awkward through browsers) vs GraphQL (flexible for clients, complex to cache and secure on the server).
**Study & build:** design one endpoint three ways, then evolve its schema in a backward-compatible step and prove an old client still works.

### 41. Security as a Cross-Cutting Concern
**Through-line:** How do I keep the system and its data safe without it being a bolt-on at the end?
**Covers:** authentication vs authorization; sessions vs tokens (JWT) and the trade-offs of each; OAuth and OpenID Connect at a high level; TLS everywhere; secrets management; encryption in transit and at rest; defensive rate limiting and abuse prevention (callback to lesson 34); multi-tenancy and isolation; least privilege.
**Trade-off:** stateless tokens (scalable, no lookup, but hard to revoke) vs server sessions (revocable, but a lookup and shared state on every request).
**Study & build:** add token auth to an API, then implement revocation, and feel exactly why stateless logout is the hard part.

---

# Part VIII — Case Studies

*Now I put it together. These are graded on purpose: each one adds one new dominant constraint on top of the last, so I am never juggling two new hard things at once. The first one sets the template (clarify, estimate, sketch, go deep, break) that every later one reuses. This is the "do it a hundred times on a hundred systems" half of the loop.*

### 42. Design a URL Shortener  `flesh out`
**New constraint:** the basics, cleanly. A read-heavy system where the only real puzzle is key generation.
**Covers:** clarify and estimate (callback to the method); short-code generation (counter + base62 vs hashing vs collisions); the read-heavy cache path; the database choice; custom aliases and expiry.
**Build & break:** ship a working shortener in fifty lines, then break it by making two requests generate the same code, and fix the key generation.

### 43. Design a Pastebin / Image Host
**New constraint:** large blobs, separated from metadata.
**Covers:** object storage for the bytes, database for the metadata (callback to lesson 25); upload and download paths; signed URLs; TTL and expiry; size limits.
**Build & break:** store and serve a file via object storage and a metadata row, then break it by deleting the blob but not the row, and design the cleanup.

### 44. Design a Distributed Rate Limiter
**New constraint:** correct shared state across many machines.
**Covers:** token bucket in a shared store (Redis); the race between two nodes reading the same counter; the consistency vs latency trade-off in miniature; sliding window vs fixed window.
**Build & break:** run the limiter across two nodes, create a race that lets a burst through, then fix it with an atomic operation.

### 45. Design a Web Crawler
**New constraint:** unbounded work managed with queues.
**Covers:** the frontier as a queue; deduplication of URLs at scale; politeness and rate limiting per host; BFS across the web; handling traps and failures.
**Build & break:** crawl a small site, watch it loop on a cycle or hammer one host, then add dedup and politeness.

### 46. Design a News Feed / Twitter Timeline
**New constraint:** the fan-out problem, the hardest read/write trade-off in the book.
**Covers:** fan-out on write (precompute each follower's feed) vs fan-out on read (assemble at request time); the celebrity problem (callback to hot keys) and the hybrid answer; ranking; pagination.
**Build & break:** build fan-out on write, then add a user with ten million followers and watch a single post melt the write path, then design the hybrid fix.

### 47. Design a Chat System (WhatsApp / Slack)
**New constraint:** long-lived connections and real-time delivery.
**Covers:** WebSockets and persistent connections at scale; presence (online/offline); message ordering; delivery and read receipts; offline delivery and history; which database fits messages (callback to Discord's MongoDB to Cassandra to ScyllaDB journey from lesson 1).
**Build & break:** build a two-user chat over WebSockets, then break ordering by delivering messages out of order under load, and fix it.

### 48. Design a Notification / Fan-out System
**New constraint:** reliable multi-channel delivery with no duplicates.
**Covers:** queues and workers per channel (push, email, SMS); idempotency and dedup (callback to lesson 31); retries and dead-letter handling; user preferences and rate limiting per user.
**Build & break:** send a notification, force a worker retry, observe the duplicate the user receives, then make delivery idempotent.

### 49. Design Typeahead / Search Autocomplete
**New constraint:** a hard latency budget.
**Covers:** the 100ms "feels instant" budget (callback to tail latency); tries and prefix trees; inverted indexes; ranking suggestions by popularity; caching hot prefixes at the edge.
**Build & break:** build prefix search over a word list, measure p99 latency, then grow the dataset until you blow the 100ms budget and have to change the data structure.

### 50. Design Nearby / Ride-Hailing (Geo)
**New constraint:** spatial data and real-time matching.
**Covers:** geospatial indexing (geohash, quadtree, S2); "find drivers near me" queries; real-time location updates; matching riders to drivers; the write load of constant location pings.
**Build & break:** index points and run a radius query, then flood it with moving points and watch the naive index degrade, and switch to a spatial one.

### 51. Design Video Streaming (YouTube / Netflix)
**New constraint:** massive blobs served globally, plus a processing pipeline.
**Covers:** the upload-transcode-store pipeline; adaptive bitrate streaming; CDN at the limit (callback to lesson 16); storage tiers for hot vs cold content; the bandwidth math (callback to the photo-app envelope).
**Build & break:** estimate the egress for a modest viewer count, discover from the number alone that self-serving is impossible, and design the CDN tier that the bandwidth mandates.

### 52. Design a Distributed Key-Value Store (Dynamo / Redis)  `capstone`
**New constraint:** none new. This is the integration exam.
**Covers:** consistent hashing for partitioning (lesson 24); replication and quorums (lessons 23, 30); tunable consistency and conflict resolution with vector clocks (lessons 27, 28); gossip and failure detection (lesson 26); the whole of Parts IV and V in one system.
**Build & break:** sketch the full design, then walk a write through a node failure and a network partition and show exactly what a reader sees, citing the right lesson at each step. If I can derive this, I have understood the course.

### 53. Design Collaborative Editing (Google Docs)  `stretch`
**New constraint:** real-time consistency on shared mutable state. The frontier.
**Covers:** the concurrent-edit conflict; operational transformation vs CRDTs; presence and cursors; offline edits and merge; why this is genuinely hard and still researched.
**Build & break:** make two clients edit the same line at once, watch them diverge, then apply a CRDT and watch them converge.

---

# Closer

### 54. How to Keep Going: Reading Systems in the Wild
**Through-line:** The course ends, the loop does not. How do I keep getting better without me?
**Covers:** reading engineering blogs and postmortems as the real curriculum (Discord, Cloudflare, Stripe, Figma, Netflix); how to read an unfamiliar architecture and find its one hard part; estimating a system before reading its writeup; building my own taste for "boring on purpose."
**The point:** by here I should not need the guide. Pick a real system, trace one request, ask why this not that, build a toy, break it, repeat on something harder. That was always the whole method.

---

# Primary sources to lean on (in rough order of use)

These are the real thing, not question banks. Most are free. I pull from them after drafting each lesson, then come back and correct what I got wrong.

- **The System Design Primer** (free, GitHub). Broad reference, best kept open while writing Parts III and VIII.
- **Designing Data-Intensive Applications**, Martin Kleppmann (book). The deep "why" under Parts IV and V. The single most worth buying.
- **The Tail at Scale**, Dean and Barroso (free paper). For lessons 4, 34, 35.
- **Latency Numbers Every Programmer Should Know** and Colin Scott's interactive version (free). For Parts I and II.
- **napkin-math**, Simon Eskildsen (free). For drilling lesson 3 and 4.
- **The Google SRE Book** (free). For Part VI.
- **Jepsen** (free). For Part V, what consistency really means once you go distributed.
- **Real engineering blogs and public postmortems** (free). The whole of Part VIII and lesson 54. Dan Luu for honest failure writing.

# A note to myself on scope

This is fifty-four lessons. That is a multi-year project if I write each one properly, and that is fine, the point was never to finish fast. If it ever needs to ship as a course sooner, Parts I through IV plus three or four case studies is a complete, honest first course on their own, and Parts V through VIII are the advanced follow-up. Do not pad, do not rush, and do not let the list become a checklist to chant. Write each one only when I can already say where the system breaks.
