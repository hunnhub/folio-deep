---
title: "Important Numbers: A Feel for Scale"
description: "The latency, throughput, data-size, and availability numbers that quietly decide every design, and the small set of ratios worth burning into memory so you can reason on the spot instead of guessing."
section: "Building Blocks"
order: 3
---

Picture a planning meeting. Someone proposes keeping every user's entire activity history in memory, permanently, so that lookups are always instant. It sounds bold and forward-thinking, the kind of idea that gets approving nods around a table. Then one quiet person does about ten seconds of arithmetic in the corner of a notebook: a hundred million users, a few kilobytes each, that is most of a terabyte of RAM, on every server, forever. We cannot pay for that. The room moves on. No ego, no argument. Just a number, and the number was right.

That tiny moment is the whole reason this lesson exists. The person who killed the bad idea was not smarter than everyone else and did not have a better memory. They just had a feel for scale, and they could turn a vague proposal into a rough number before anyone wrote a line of code. That skill is almost suspiciously cheap to acquire, and it is the difference between designing on evidence and designing on vibes.

Here is the part that surprised me when I started learning this properly: you do not need many numbers. You are not memorizing a reference manual. You need maybe a dozen anchor values lodged in your gut, and, far more importantly, the ratios between them. Because the questions that matter are almost never "what is the exact latency of an SSD." They are "is this idea off by a little or off by a thousand," and a thousand is the kind of wrong that ends projects.

## A handful of anchors beats a fat reference table

I know I spent the last lesson telling you to stop memorizing things, so let me square that circle, because it is the most important idea in this whole lesson.

You are not going to memorize a table of numbers and recite it. That fails for the same reason memorizing architectures fails: it evaporates, and it was never the useful part anyway. What you are after is something smaller and far more durable, a sense of scale. The reflex that makes you flinch when someone says "we will just loop over all the users on every request," because some background process in your head already multiplied it out and the answer was alarming.

The technical name for this is order-of-magnitude estimation, and physicists call its cousin Fermi estimation, after the trick of guessing an answer to within a power of ten using nothing but anchors you already trust. The goal is never the exact figure. The goal is the right number of zeros.

> Being wrong by two times is normal and almost always fine. Being wrong by a thousand times is the catastrophe these numbers exist to prevent. Aim for the right power of ten and stop polishing.

So treat everything below not as trivia to cram, but as anchors to internalize by using them. The previous lesson, [Back-of-the-Envelope Estimation](/learn/system-design/02-estimation), gave you the method, the simple multiply-and-divide that turns requirements into capacity. This lesson gives you the values you feed into that method, and the reasons they are what they are. Method without numbers is empty. Numbers without method are trivia. You want both.

## Powers of two and ten, the grammar of scale

Before any specific number, you need the grammar that all of them are written in, and it is just two families: powers of two, because computers count in binary, and powers of ten, because humans count requests and users and dollars in decimal. The single most useful fact in this entire lesson is the bridge between them.

Two to the tenth power is 1,024, which is so close to a thousand that you should simply treat them as equal. That one approximation unlocks everything else, because it means every ten powers of two is almost exactly three powers of ten.

| Power of two | Exact value | Roughly | Reads as |
| --- | --- | --- | --- |
| 2^10 | 1,024 | 10^3 | a thousand, one KB |
| 2^20 | 1,048,576 | 10^6 | a million, one MB |
| 2^30 | 1,073,741,824 | 10^9 | a billion, one GB |
| 2^32 | 4,294,967,296 | 4 x 10^9 | the IPv4 address space, a 32-bit limit |
| 2^40 | ~1.1 trillion | 10^12 | a trillion, one TB |
| 2^50 | ~1.13 x 10^15 | 10^15 | one PB |
| 2^64 | ~1.8 x 10^19 | 2 x 10^19 | the room a 64-bit id gives you |

Two of those rows are worth a second look, because they show up as real walls in real systems. Two to the 32 is about four billion, which is both why the world ran out of IPv4 addresses and why a counter stored in a 32-bit integer overflows after roughly two billion (it is signed, so you lose a bit to the sign). And two to the 64 is so vast, around eighteen quintillion, that it is effectively infinite for counting purposes, which is exactly why ID schemes reach for 64 bits and stop worrying.

The decimal side is simpler, but you have to keep the words straight, because estimation constantly mixes counts and sizes: a thousand is 10^3, a million is 10^6, a billion is 10^9, a trillion is 10^12. The data units climb the same ladder, a thousand at a time.

![A log-scale ladder of data sizes. One byte is a single character, one kilobyte is a short email, one megabyte is about a minute of music, one gigabyte is roughly an hour of video, one terabyte is a laptop's whole drive, and one petabyte is where the big platforms live.](/learn/system-design/bytes-ladder.svg)

*Each rung is about a thousand times the one below it, so the jump from a photo on your phone to a company's data warehouse is only four or five steps. The real-world anchors are deliberately rough; the point is the shape, not the decimals.*

One honest footnote, then we move on: a kilobyte is sometimes 1,000 bytes and sometimes 1,024, depending on whether you ask a hard-drive vendor or your operating system, and the pedantically correct binary units are kibibyte and mebibyte. For back-of-the-envelope work, use 1,000 and never think about it again. The error is two percent, and you are aiming for the right power of ten.

## Latency: the numbers physics hands you

Now the headline act, the one set of numbers that, once they live in your gut, makes half of system design feel obvious. These are the latencies of the operations a computer does constantly, and they were made famous by Jeff Dean at Google under the title "Numbers Everyone Should Know."

The problem is that they are all unimaginably small, nanoseconds and microseconds, so your intuition has nothing to grab. The fix, which I leaned on in the first lesson too, is to stretch time until one CPU cycle takes a full second, and then read the rest on a human scale.

![A chart scaling computer latencies to human time on a log scale: an L1 cache read felt as one second, main memory as two minutes, an SSD read as two days, a datacenter round trip as six days, a disk seek as four months, and a round trip across the world as five years.](/learn/system-design/latency-ladder.svg)

*The same operations a CPU does billions of times a second, slowed down until one cycle is one second. Humanized from the numbers Jeff Dean made famous; play with [Colin Scott's interactive version](https://colin-scott.github.io/personal_website/research/interactive_latency.html) to watch them drift across the years as hardware improves.*

Here is the same thing in the raw figures, which are the ones worth half-remembering. Do not try to hold the exact decimals. Hold the staircase, the way each line is one big step slower than the last.

| Operation | Roughly |
| --- | --- |
| L1 cache reference | 0.5 ns |
| Branch mispredict | 5 ns |
| L2 cache reference | 7 ns |
| Mutex lock and unlock | 25 ns |
| Main memory (RAM) reference | 100 ns |
| Compress 1 KB with a fast codec | 3 us |
| Send 1 KB over a 1 Gbps network | 10 us |
| Read 4 KB randomly from an SSD | 150 us |
| Read 1 MB sequentially from memory | 250 us |
| Round trip within one datacenter | 500 us |
| Read 1 MB sequentially from an SSD | 1 ms |
| Disk seek (spinning drive) | 10 ms |
| Read 1 MB sequentially from a spinning disk | 20 ms |
| Round trip across the world | 150 ms |

If you squint, every storage layer you can reach lines up into a hierarchy, and the gaps between the rungs are the whole story. This is the picture I keep in my head:

![The memory hierarchy as a table, from fastest and smallest to slowest and largest: CPU registers, L1, L2 and L3 caches, main memory, an NVMe SSD, the next rack over the network, a spinning hard disk seek, and finally across the world over the network.](/learn/system-design/memory-hierarchy.svg)

*Every step down trades speed for space. Registers are tiny and instant; the planet is enormous and slow. Order-of-magnitude figures from the latency-numbers tradition; your exact hardware will differ.*

Now extract the ratios, because the ratios are what you actually use:

- **Memory is about a thousand times faster than an SSD**, and an SSD is about a hundred times faster than a seek on a spinning disk. Reading from RAM is a sip of coffee; reading from disk is a change of seasons.
- **A round trip inside a datacenter is about half a millisecond.** A round trip across the planet is a few hundred. The difference is not the computers; it is the distance.
- **Sequential beats random, everywhere.** Reading a megabyte in one continuous sweep is far cheaper than a thousand scattered little reads, on every kind of storage, which is why databases work so hard to keep related data physically together.

That disk-seek number deserves a moment, because it is the one people forget is physical. Ten milliseconds is not the computer "thinking." It is a metal arm physically swinging across a spinning platter and waiting for the right sector to rotate underneath it, the way a record-player needle finds a track. That is why it is a hundred times slower than an SSD with no moving parts, and why "is it random or sequential" is one of the first questions a storage system asks.

And the cross-world number is not slowness you can engineer away, it is the speed of light. Light covers about 300,000 km per second in a vacuum, but only about two-thirds of that through glass fiber. New York to London is roughly 5,600 km, so a single one-way trip is already near 28 ms in fiber, and a round trip near 56 ms before a single router touches the packet. In practice you will see 70 ms or more.

> The speed of light is a hard floor, not a budget line. No amount of money makes a packet cross an ocean and back in under about 60 ms. When a service has to feel instant everywhere, the only real answer is to stop sending the request across the ocean: move the data closer to the user. That single constraint is the entire reason CDNs and edge computing exist.

## Throughput: how much one box really chews through

Latency is how long one thing takes. Throughput is how many things you can do per second, and the two are not the same, because you can run many slow things in parallel. This is the set of numbers that quietly punctures the "we need a thousand servers" fantasy, because a single modern machine is far more capable than people expect.

A normal server today is a beast: dozens of CPU cores, hundreds of gigabytes of RAM, several terabytes of fast SSD, and a network card pushing 10 or 25 gigabits per second. Before you reach for a cluster, it is worth asking whether the work simply fits on one of these. Very often it does.

![A log-scale ladder of how many operations one server handles per second: an in-memory lookup near ten million, a cache GET over the network near a hundred thousand, a simple cached web request near fifty thousand, a database read by primary key near ten thousand, a durable single-row write near a thousand, a complex query in the hundreds, and spinning-disk random reads near a hundred.](/learn/system-design/throughput-ladder.svg)

*The span from "touch memory" to "do real work on disk" is about five orders of magnitude. These are deliberately rough; throughput depends enormously on the exact work, so treat them as a starting guess, then measure.*

I want to be honest that this is the shakiest table in the lesson, because throughput swings wildly with the details of the workload. But as orders of magnitude to start a conversation, these hold up:

| Operation | Rough ceiling, one server |
| --- | --- |
| In-memory hash lookup | ~10,000,000 / s |
| Cache GET over the network (Redis, Memcached) | ~100,000 / s |
| Simple web request, mostly cached | ~10,000 to 50,000 / s |
| Database read by primary key | ~10,000 / s |
| Durable single-row write | ~1,000 / s |
| Complex query with joins and scans | hundreds / s |
| Spinning disk, random reads (IOPS) | ~100 / s |
| SATA SSD (IOPS) | ~10,000 to 100,000 / s |
| NVMe SSD (IOPS) | ~100,000 to 1,000,000 / s |

There is a trap hiding in here that catches everyone once. If a single network round trip inside a datacenter is half a millisecond, then a single connection doing requests one after another, waiting for each reply, tops out around 2,000 of them per second. Not because the server is weak, but because it spent almost all its time waiting. The fix is never a bigger server; it is to stop waiting serially: fire requests in parallel, pipeline them, or batch many into one. Recognizing a serial round-trip bottleneck on sight is a genuine senior-engineer reflex.

Bandwidth has its own handful of numbers, and they convert more cleanly than people expect once you remember that networking is sold in bits and storage is measured in bytes, a factor of eight apart.

| Link | Bandwidth | Time to move 1 GB | Time to move 1 TB |
| --- | --- | --- | --- |
| 1 Gbps | ~125 MB/s | ~8 s | ~2.2 hours |
| 10 Gbps | ~1.25 GB/s | ~0.8 s | ~13 min |

That last column explains an old joke that is also serious engineering advice: never underestimate the bandwidth of a truck full of hard drives. If you need to move a petabyte, shipping physical disks overnight genuinely beats sending it over the wire, and the major clouds will literally mail you a storage appliance for exactly this reason. High bandwidth, terrible latency. The distinction matters.

## How big is the data, really

Storage estimates fall apart without a feel for how big real things are, so here is a set of anchors for the objects you will actually be counting. Like everything here, they are approximate on purpose.

| Thing | Rough size |
| --- | --- |
| One ASCII character | 1 byte |
| One Unicode character (UTF-8) | 1 to 4 bytes |
| An integer or a Unix timestamp | 4 to 8 bytes |
| A UUID | 16 bytes |
| A short database row (id, a name, a few fields) | ~100 bytes to 1 KB |
| The text of one tweet | up to ~280 bytes |
| A typical JSON API response | 1 to 10 KB |
| A web page, HTML only | tens to hundreds of KB |
| A minute of music (MP3) | ~1 MB |
| A smartphone photo (JPEG) | 2 to 5 MB |
| A minute of 1080p video | ~50 to 100 MB |
| A two-hour HD movie | ~2 to 5 GB |
| All of English Wikipedia, text only | ~20 GB |

One warning that saves people from underestimating by a wide margin: the raw size of your data is almost never the size of your storage bill. Indexes add their own copies of the columns they sort. Replication keeps the whole thing two or three times over for safety. Verbose formats like JSON can be several times larger than the same data packed in a binary format. A safe habit for provisioning is to take your raw estimate and multiply by three to five before you trust it.

## Time, the denominators you keep dividing by

Almost every throughput estimate is some count divided by some stretch of time, so the seconds in common periods are quietly among the most-used numbers in the whole field. There is exactly one you must know cold, and the rest fall out of it.

| Period | Seconds | Round it to |
| --- | --- | --- |
| One hour | 3,600 | ~3.6 x 10^3 |
| One day | 86,400 | ~10^5 |
| One month | ~2.6 million | ~2.6 x 10^6 |
| One year | ~31.5 million | ~3 x 10^7 |

The one to burn in is a day, because 86,400 is close enough to 100,000 that you should just treat a day as ten to the fifth seconds. That single rounding turns a whole class of scary-looking conversions into mental arithmetic:

> To go from "per day" to "per second," divide by 100,000. A million events a day is about ten per second. A billion a day is about ten thousand per second. That is the most useful trick in this lesson, and it is just one number rounded off.

Two delightful asides, because numbers should occasionally be fun. A year is almost exactly pi times ten million seconds, accurate to better than half a percent, which is the kind of coincidence that makes you trust the universe a little less. And a back-of-the-envelope month is just "a day times thirty," around 2.6 million seconds, close enough.

Two more adjustments turn these clean averages into something honest, because real traffic is neither flat nor symmetric:

- **Peak is not average.** Traffic follows the sun and the clock; people pile in at lunch and in the evening and vanish at 4am. Your peak second can be several times your average second, so size for the peak. A common, crude move is to assume peak is two to three times average, or that most of a day's traffic lands in a handful of busy hours, then design for that.
- **Reads usually dwarf writes.** Most consumer systems are read-heavy, often by a factor of 100 to 1 or more: far more people view a photo than post one. That ratio is why so much of this guide obsesses over the read path, and why caching, a couple of lessons on, is the highest-leverage tool you have.

## Availability: what the nines actually cost

"Highly available" sounds like a quality, but engineers turn it into a number: the fraction of time the system is up, written as a string of nines. The jump from one nine to the next looks tiny on paper and is enormous in practice.

| Availability | Downtime per year | Downtime per month |
| --- | --- | --- |
| 99% (two nines) | 3.65 days | ~7.3 hours |
| 99.9% (three nines) | 8.76 hours | ~43.8 minutes |
| 99.99% (four nines) | ~52.6 minutes | ~4.4 minutes |
| 99.999% (five nines) | ~5.26 minutes | ~26 seconds |

Sit with the gap between two nines and five. Ninety-nine percent sounds great in a sentence and means your service is dark for three and a half days a year. Five nines means about five minutes a year, which is so little that a single bad deploy can blow your entire annual budget in one afternoon.

> Each extra nine costs roughly ten times more effort and money than the last. Going from 99% to 99.9% might be careful engineering. Going from 99.99% to 99.999% can mean multiple datacenters, automatic failover, and an on-call culture that runs your life. So the real design question is never "how do we get more nines," it is "how many nines does this actually need, and what are we willing to pay." A photo feed and a payment system have very different honest answers.

There is one more rule about nines that is genuinely counterintuitive and bites teams constantly. When you chain services together so that a request must pass through all of them, their availabilities multiply. Five services that are each up 99.9% of the time give you 0.999 to the fifth power, which is about 99.5%, noticeably worse than any single piece. More moving parts in a row means lower combined availability, not higher.

The way out is the opposite arrangement. Put components in parallel as redundant copies, where the system survives if any one of them is up, and now it is the failures that multiply, which is good: two independent things that each fail 1% of the time both fail only 0.01% of the time. This single idea, that serial dependencies multiply downward and redundant copies multiply the failures away, is the mathematical heart of why reliable systems are built from redundant parts.

## Tail latency: why averages lie

The last set of numbers is about percentiles, and it is the one that separates people who have run real systems from people who have only read about them.

When you measure how long requests take, the average is almost useless, because a handful of very slow requests drag it around while hiding behind it. What you want are percentiles. The p50, or median, is the request in the middle: half are faster, half slower. The p99 is the request that only one in a hundred is slower than. The p99.9 is one in a thousand. These tail percentiles are where the pain lives, because they are the experience of your unluckiest, and often your most active, users.

Here is the number that made this click for me, from a Google paper called "The Tail at Scale." Imagine a single page that, to render, has to make 100 calls to backend services, which is utterly ordinary at scale. Suppose each call is fast 99% of the time. What fraction of page loads are entirely fast? It is 0.99 to the hundredth power, which is about 0.37. So only around a third of your page loads have every call behave, and nearly two-thirds hit at least one slow call.

> At any real scale, your p99 is not an edge case, it is the common case. Rare events stop being rare once you do enough of them. This is why teams that are serious about speed optimize the tail, not the average: shaving the worst 1% is what actually makes the product feel fast.

And it is worth knowing what "fast" even means to a human, because these thresholds are the budget you are spending against. The numbers below have been stable across decades of research into how people perceive delay:

- **Under ~100 ms** feels instant. The user perceives no delay at all.
- **Up to ~1 second** keeps them in flow, though they notice the wait.
- **Beyond ~10 seconds** loses their attention entirely; they switch tasks or leave.

That first threshold is the one to design around. A response that must feel instant has a budget of roughly 100 ms, and you just saw how much of that a single cross-world round trip can eat. The budget is small and the costs are real, which is the whole reason to know these numbers before you start spending.

## A back-of-the-envelope, start to finish

Let me put all of it to work on one concrete problem, because the numbers only become real when you watch them decide something. Say we are sketching a photo-sharing app, and someone says we expect a hundred million daily active users. What does that actually demand? We will only use anchors from this lesson.

**Start with writes.** Say each active user posts two photos a day on average. That is 200 million new photos a day. Convert to per second with the one trick that matters, divide by 100,000: about 2,000 writes per second on average. Size for a peak of three times that, so call it 6,000 writes per second. Already useful, and we have not drawn a single box.

**Now reads, where the real load hides.** Say each user views 100 photos a day. That is 100 million users times 100, which is 10 billion views a day, or about 100,000 reads per second average, and perhaps 300,000 at peak. Notice the read-to-write ratio landed near 50 to 1, exactly the read-heavy shape we expected, which immediately tells us the read path is the thing to get right.

**Then storage, where the number gets scary.** Each photo, with its thumbnails and variants, is roughly 2 MB. Two hundred million a day times 2 MB is about 400 TB every single day. Over a year that is around 146 PB, and once we keep three copies for safety, call it over 400 PB a year. That number alone settles an architectural argument: you do not put petabytes of images in a database. They belong in dedicated object storage, with only their metadata in a database.

**Finally bandwidth, the silent killer.** Serving 100,000 photo reads a second at 2 MB each is about 200 GB per second flowing out. A single server with a 10 Gbps card pushes only about 1.25 GB per second, so you would need on the order of 160 servers just to move the bytes, and that is before you have rendered anything. No sane team serves that from its own machines; it serves it from a CDN that caches the photos close to users. The bandwidth number did not suggest a CDN, it mandated one.

Look at what just happened. Four short calculations, using nothing but the anchors in this lesson, and the architecture announced itself: object storage for the blobs, a sharded database for the lightweight metadata, aggressive caching on a read path that outweighs writes 50 to 1, and a CDN that is non-negotiable. We have not committed to a single specific technology, and we already know the shape of the system and where it will hurt. That is the entire payoff of carrying these numbers around, and it is the same muscle the [worked URL shortener](/learn/system-design/08-url-shortener) at the end of this guide leans on.

## What to actually keep in your head

If you remember nothing else, remember the ratios and the one or two anchors that generate the rest. This is the short list I would actually try to internalize, and the only honest way to do that is to keep using it until the flinch becomes automatic.

- **Latency staircase:** memory ~100 ns, SSD ~100 us, disk seek ~10 ms. Each is roughly a hundredfold step. A datacenter round trip is ~0.5 ms; across the world is ~100 to 150 ms, and that one is the speed of light, not a budget.
- **The bridge:** 2^10 is about a thousand, so every ten powers of two is about three powers of ten. KB, MB, GB, TB, PB each climb by a thousand.
- **Time:** a day is about 100,000 seconds, so divide per-day by 100,000 to get per-second. A year is about 30 million seconds.
- **Sizes:** a character is a byte, a UUID is 16, a typical row is around a kilobyte, a photo is a few megabytes, a movie is a few gigabytes. Multiply raw data by three to five for the real footprint.
- **Throughput:** one server handles tens of thousands of simple requests a second, around 10,000 indexed reads, around 1,000 durable writes. 1 Gbps is about 125 MB/s.
- **Availability:** each nine is ten times harder; 99.9% is about 8.8 hours down a year. Serial dependencies multiply availability down; redundant copies multiply the failures away.
- **Tail:** watch p99, not the average, because at fan-out the tail becomes the norm. Under 100 ms feels instant; past a second you are losing people.

Do not make flashcards of that. Instead, the next time you read about a system, stop and estimate it before you read the answer, the way we just estimated the photo app. You will be wrong, you will check, and the correction is what wires the number in. Re-derive, do not recall. That is the same loop from the first lesson, pointed at numbers.

## Where these numbers come from

Everything here is order-of-magnitude and everything here drifts as hardware improves, so the real skill is knowing the sources and re-checking against your own machines and your own cloud bill. These are the ones worth knowing, and most are free.

- **[Latency Numbers Every Programmer Should Know](https://gist.github.com/jboner/2841832)** (free). The canonical list, descended from Jeff Dean's talks. Pair it with [Colin Scott's interactive version](https://colin-scott.github.io/personal_website/research/interactive_latency.html), which shows how the figures have shifted over the years.
- **["The Tail at Scale"](https://research.google/pubs/the-tail-at-scale/)** by Dean and Barroso (free paper). The clearest explanation of why percentiles, not averages, are what matter once you fan out.
- **[napkin-math](https://github.com/sirupsen/napkin-math)** by Simon Eskildsen (free). A focused project for practicing exactly this skill, with a curated set of numbers and worked examples. The best place to actually drill it.
- **[The Datacenter as a Computer](https://www.morganclaypool.com/doi/10.2200/S00874ED3V01Y201809CAC046)** by Barroso, Clidaras, and Holzle (free book). Where these hardware realities come from, written by the people who built the machines.
- **Systems Performance** by Brendan Gregg (book). The deep version of "how fast is this really," for when you want to measure rather than estimate.

That is the feel for scale. You now have the anchors, the ratios, and the one or two tricks that regenerate the rest, plus a worked example of the whole thing turning requirements into an architecture. The recurring theme was that reads outnumber writes and that touching memory beats touching anything else by a thousandfold. Before you can exploit that with caches and replicas, it helps to open up the machine itself and see where all of these numbers physically live, which is exactly what the next lesson does: [Anatomy of a Single Machine](/learn/system-design/04-single-machine).
