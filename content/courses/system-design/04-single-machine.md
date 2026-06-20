---
title: "Anatomy of a Single Machine"
description: "What a server actually is, from a designer's point of view: what a core does in a nanosecond, why the memory hierarchy is one long trade of speed for space, what the network card really limits, and how to read a cloud instance's spec sheet and turn every number into the work it can do."
section: "Building Blocks"
order: 4
---

Admiral Grace Hopper, the computing pioneer, used to teach with a prop. She would hand out short pieces of wire, each about a foot long, and tell the room, "this is a nanosecond." The wire was the distance light travels in a billionth of a second, roughly thirty centimeters, and she used it to explain to admirals why a signal bounced off a satellite came back so late, and why they should never waste a microsecond, because a microsecond was a thousand of those wires laid end to end. She wanted people who thought in ships and oceans to feel how small a unit of time a computer actually lives in.

Hold that wire in your mind, because a modern CPU core lives exactly there. In the length of one of those wires, in one nanosecond, a single core can do a few small operations. It is almost unfairly fast. And yet it spends most of its working life doing nothing at all, just waiting, because nearly everything it needs to touch is further away than one wire. The value it wants is in main memory, a hundred wires away. Or on a disk, ten million wires away. Or on another machine across an ocean, and now we are back to Hopper's satellite.

That tension is the whole subject of this lesson. A server is not the featureless grey brick we draw on whiteboards and label "backend." It is a small, deeply lopsided world: one blazing core at the center, surrounded by storage that gets larger and slower the further out you go. And here is the part that matters for you as a designer, almost every performance decision you will ever make is really a decision about *where on that map a piece of data sits*. So let us stop drawing the brick and open the lid.

## What a server actually is

Strip away the branding and every server, your laptop, a cloud instance, a rack-mounted monster in a datacenter, is the same four things wired together.

- **One or more CPUs**, each carved into **cores**. The cores do the actual computing. This is the fast part, the part that waits.
- **A memory hierarchy**: a few tiny, instant stores right next to each core (registers and caches), backed by a large pool of **main memory**, RAM, that is fast but not instant.
- **Persistent storage**, an **SSD** today and sometimes still a spinning **disk**, which keeps your data when the power goes off and is vastly bigger and slower than RAM.
- **A network interface card**, the **NIC**, the single door through which everything enters and leaves the machine.

That is the entire cast. What makes it interesting is that these parts are not close to equal, and they are not arranged by accident. They are arranged along one axis, from small-and-instant to huge-and-slow, because of a single trade that runs through all of hardware: you can have speed, or you can have space, but you cannot have both in the same place at the same price. Every layer is a different compromise on that one trade, and the whole machine is built to hide the slow layers behind the fast ones. Once you see that, the rest of this lesson is just a tour of the layers, asking the same question at each one: how fast, how big, and what does it buy me.

## What a core does in a nanosecond

Start at the center, with the core, because everything else exists to keep the core fed.

A core runs on a clock, and a modern one ticks around three billion times a second, three gigahertz. Each tick is a third of a nanosecond. In that sliver of time a good core can often finish more than one instruction, because it works on several at once in an assembly line, so a fair mental model is that a single core chews through *a few simple operations every nanosecond*, billions of them a second. Adding numbers, comparing them, moving a few bytes around. That is genuinely, physically fast. Light itself only moves one foot in that time.

Now here is the cruel twist that shapes everything. The core is so fast that almost nothing else can keep up with it, so it waits. When the value it needs is not in the tiny store right beside it and has to come from main memory, the core stalls for around a hundred nanoseconds. In those hundred nanoseconds it could have run a few hundred instructions, and instead it did nothing useful. Wait on the SSD and it is idle long enough to have run hundreds of thousands of instructions. Wait on a spinning disk and it is tens of millions. The fastest component in the building spends most of its life tapping its foot.

> A CPU core is a sprinter forced to live in a slow city. Its raw speed is almost never the thing that limits you. What limits you is how often it has to stop and wait for data to arrive from somewhere further out. Performance work, nearly all of it, is the work of keeping the core's data close so it stops waiting.

This single fact reframes the most-quoted number on any spec sheet: the core count. A real server today has *dozens* of cores. It is worth being precise about what that buys, because it is the thing people most often get backwards.

More cores do not make any single request faster. A core is a core. What more cores buy you is the ability to do **more things at the same time**: serve more requests in parallel, each one still taking exactly as long as it did before. Cores are about throughput, not latency. If one user's request takes 20 milliseconds on one core, it still takes 20 milliseconds, but with 16 cores you can be handling 16 such requests in the same 20 milliseconds. This is why a busy web server loves many cores, and why a single task that genuinely cannot be split into parallel pieces runs no faster on a 64-core machine than on a laptop. There is even a law for it, Amdahl's law, which says the part of your work that must happen in sequence sets a hard floor on how much faster more cores can ever make you.

One more piece of honesty about that core count, because it will save you from a real mistake when reading cloud specs. The number a provider advertises is usually **vCPUs**, not physical cores, and on most instances a vCPU is one hardware thread, with two threads sharing one physical core. So a box that lists 32 vCPUs has roughly 16 actual cores doing the work. The two threads on a core share its machinery and help mostly when one thread is stalled waiting on memory, which, as we just saw, is often. The rule of thumb: read "32 vCPU" as "about 16 cores," and you will estimate capacity far more honestly. (A few instance families, like AWS's Graviton chips, give one core per vCPU with no sharing, so always check.)

A quick note on why machines come stacked with cores in the first place, since it explains the shape of every server you will ever rent. For decades, chips simply got faster each year, the clock ticked quicker, and your code sped up for free. Around the mid-2000s that stopped: pushing the clock higher made chips run too hot to cool affordably, the so-called power wall. Manufacturers could no longer sell you a faster core, so they started selling you *more* cores instead. The free lunch was over, as one famous essay put it, and ever since, getting more work out of a machine has meant using its many cores well rather than waiting for one to get quicker. That historical accident is why concurrency is now a core skill and not a niche one.

## The memory hierarchy, seen as places, not numbers

The previous lesson, [Important Numbers](/learn/system-design/03-important-numbers), gave you the latency ladder: memory around a hundred nanoseconds, SSD around a hundred microseconds, a disk seek around ten milliseconds, each step a big jump slower than the one above. I will not re-list those figures here. Instead I want to change what they *mean* to you.

Stop reading the hierarchy as a table of speeds, and start reading it as a set of **places where a piece of data can physically live**. Each place has a size and a distance from the core, and they trade those two off against each other without exception. Right next to the core sit the registers and the small caches, L1, L2, L3: only kilobytes to a few dozen megabytes, but reachable in a handful of nanoseconds. A step out is main memory: hundreds of gigabytes, but a hundred nanoseconds away. A step further is the SSD: terabytes, but a thousand times slower again. And past the NIC, the next machine and eventually the whole planet, where space is effectively infinite and time is measured in milliseconds.

![The anatomy of one server. The CPU with its cores and shared L3 cache is the fastest and smallest storage; RAM is larger and about a hundred nanoseconds away; the SSD is larger still and a hundred microseconds away; the NIC is the door to everything else at 10 to 25 gigabits per second. Beyond the machine, another machine in the same datacenter is about half a millisecond away and across the world is about 150 milliseconds.](/learn/system-design/server-anatomy.svg)

*One machine, drawn by distance from a core rather than by where the parts physically bolt in. The closer to the core, the faster and smaller the place data can live. Crossing the NIC, the dashed boundary, is where the network and real distance begin.*

Once you see the levels as places, the most important design habit in this whole field becomes obvious: **know which level your hot data lives at, and put it as high up as you can afford.** That sentence is doing an enormous amount of work, so let me make it concrete. A lookup table you keep in RAM answers in a hundred nanoseconds. The same table left on disk answers ten thousand times slower. Nothing about your code changed; the only difference is which shelf the data sat on. An astonishing amount of "make it faster" turns out to be "move it one shelf up," and an astonishing amount of "why did it suddenly get slow" turns out to be "the data quietly fell one shelf down."

> Naming which level a piece of data lives at is half of performance. The other half is keeping the data you touch most often at the highest level it will fit. Almost every tool in the rest of this course, an index, a cache, a replica, a CDN, is a device for moving hot data up the hierarchy or closer to the user.

And here is the lovely thing that ties this lesson to the next one. The hardware cache, the L1, L2, L3 sitting beside the core, is doing automatically, at the scale of bytes and nanoseconds, the exact thing you are about to learn to do by hand at the scale of gigabytes and milliseconds. When you put Redis in front of your database, you are building, with your own hands, another layer of the same hierarchy: a small fast copy of hot data, kept close, to avoid a slow trip further out. Caching is not a trick bolted onto systems. It is the memory hierarchy, extended by you, out past the edge of the machine.

## The one trade behind all of it: speed for space

Step back and look at the whole ladder at once and you will notice it is a single idea repeated. Registers are tiny and instant. The planet is infinite and slow. Every level in between is one more point on the same curve, buying space by giving up speed, or buying speed by giving up space. There is no level that is fast *and* huge *and* cheap, because if such a thing existed we would build the whole computer out of it and throw the rest away.

This is why design at every scale rhymes. Inside the chip, the hardware keeps the hot instructions in cache and leaves the cold ones in RAM. Inside your service, you keep the hot rows in Redis and leave the cold ones in the database. Across the planet, a CDN keeps the hot videos at an edge near the user and leaves the cold catalog in a central store. Same move, three different altitudes. Every one of them is a bet that a small, recently used slice of the data will be asked for again soon, so it is worth keeping that slice somewhere fast and small. When the bet is right, everything feels instant. When it is wrong, you pay the full price of the slow layer, and the system falls off a cliff. Most of the craft is in making that bet well, which is precisely what the caching lesson is about.

## The NIC: the machine's front door

We have toured everything inside the box. Now the one part that connects it to the rest of the world, and the one people most often forget to budget for.

The network interface card, the NIC, is the door. Today it is typically rated at 10 to 25 gigabits per second on a serious server. The first thing to do with that number is the conversion from the previous lesson, because networking is sold in **bits** and storage is measured in **bytes**, a factor of eight apart. Divide by eight: 10 gigabits per second is about 1.25 gigabytes per second, and 25 gigabits is about 3 gigabytes per second. That is how fast bytes can leave the machine, full stop, no matter how clever the code inside is.

There are really two different limits hiding in the NIC, and confusing them is a classic mistake. One is raw **bandwidth**, the bytes per second above, which bites when you serve large things: images, video, big files. The other is the per-request **overhead**, the cost of accepting a connection and shuffling many small packets, which bites when you serve a flood of tiny things: a torrent of small API calls can saturate a machine's ability to handle packets long before it runs out of raw bandwidth. Bandwidth is about the size of what you send; overhead is about the *number* of things you send.

Why does this matter so much? Because a machine can run out of any of its resources first, and the NIC is the one that hides. We happily talk about a server being CPU-bound or running out of memory, but a box can just as easily be **network-bound**, with cores sitting idle because the door is jammed. Watch how fast the egress limit arrives:

```text
NIC capacity (10 Gbps)         ≈ 1.25 GB/s out

serving 10 KB API responses:
  1.25 GB/s ÷ 10 KB            ≈ 125,000 responses/sec   (plenty)

serving 1 MB images:
  1.25 GB/s ÷ 1 MB             ≈ 1,250 images/sec         (that is the ceiling)
```

The same machine that could happily fling 125,000 small JSON responses a second can serve barely a thousand full-size images a second, and not because it ran out of thinking, but because it ran out of *door*. This is exactly the wall we hit estimating a video service two lessons ago, where the bytes alone forced a CDN. Now you can see why at the level of a single box: serving heavy content is a bandwidth problem, and one NIC is a hard ceiling on bandwidth. The fix is never a faster core; it is more doors (more machines) or, better, keeping the heavy bytes close to the user so they never come through your door at all.

## What one real box actually buys you

Time to put the whole machine together and answer the practical question a designer actually asks: faced with one server, roughly how much can it do? This is the skill the lesson has been building toward, and it is just the estimation method from earlier pointed at a spec sheet. Let us take a midrange general-purpose cloud instance, something close to an AWS m-series box, and read its four numbers out loud, turning each into capacity with the ratios from [Important Numbers](/learn/system-design/03-important-numbers).

Our box, roughly: **32 vCPUs** (so about 16 real cores), **128 GB of RAM**, **a few terabytes of NVMe SSD**, and a NIC rated **up to about 12.5 Gbps**. Now translate, one line at a time.

```text
CORES   16 cores, and say a simple request needs ~1 ms of CPU
        16 cores × (1 request / 1 ms) ≈ 16,000 requests/sec
        lighter, cached requests go higher; heavy ones go lower
        → tens of thousands of simple requests per second

RAM     128 GB, holding small items of ~1 KB each
        128 GB ÷ 1 KB ≈ 128 million items, call it ~100 million
        → a cache big enough for a hundred million hot objects

SSD     a few TB of NVMe, ~100k to 1M random reads/sec (from lesson 4)
        → 100,000+ lookups/sec against data far too big for RAM

NIC     12.5 Gbps ≈ 1.5 GB/s out
        at 10 KB/response  → ~150,000 responses/sec
        at 1 MB/image      → ~1,500 images/sec
        → the egress ceiling, and it is low for heavy content
```

![Reading one box's spec sheet for a midrange m-series instance. Thirty-two vCPUs, about sixteen cores, buy tens of thousands of simple requests per second. One hundred and twenty-eight gigabytes of RAM hold roughly a hundred million small items. A few terabytes of NVMe SSD give over a hundred thousand random reads per second. A NIC rated up to about 12.5 gigabits per second pushes roughly 1.5 gigabytes per second out, the egress ceiling.](/learn/system-design/instance-to-capacity.svg)

*Four specs, four ceilings, each on a different kind of work. The number that matters is whichever ceiling your particular workload hits first, and it is rarely the one people brag about.*

Sit with those numbers, because they carry the single most useful lesson in this whole part of the course. **One ordinary box is enormous.** Tens of thousands of requests a second, a hundred million things cached in memory, six figures of disk lookups a second. A huge fraction of the systems that engineers reflexively reach for a cluster to build would fit, comfortably, with headroom, on one machine like this. The instinct to immediately distribute is usually wrong, and it is expensive, because the moment you split work across machines you have invited the network and all its hard problems, partial failure, coordination, things being in two states at once, into your design. Those problems are the entire back half of this course, and you should pay their price only when a real number, not a reflex, tells you one box genuinely will not hold the load.

This is also why the four-ceiling view matters more than any single figure. A box does not have "a" capacity; it has four different ceilings, and your workload will press on one of them hardest. A chat backend with tiny messages will hit the CPU and packet limits. A photo server will hit the NIC long before anything else. An analytics job over a huge dataset will hit the SSD. The senior move is to ask, for *this* workload, which ceiling comes first, and design against that one. The smallest ceiling is the real limit, and it is usually not the one on the marketing page.

## Where it bites

A few traps live in this material, and each has bitten real teams. Knowing them is the difference between a clean estimate and a confident wrong one.

- **vCPU is not a core.** Treat an advertised vCPU count as roughly half that many real cores on most instances, or you will overestimate compute by two times before you start.
- **"Up to" is a warning label.** Smaller cloud instances list network and disk as "up to X," which means short bursts, not a rate you can sustain. Lean on the *baseline* number for steady load, and treat the burst as a brief favor, not a budget.
- **Noisy neighbors are real.** On shared instances your machine sits on the same physical hardware as strangers, and a greedy neighbor can quietly steal the throughput you measured yesterday. Repeatable performance is a reason people pay for dedicated or larger instances.
- **The working set falling out of RAM is a cliff, not a slope.** As long as the data you touch often fits in memory, you are fast. The moment it grows just past what RAM holds, your hottest reads start spilling to the SSD, a thousandfold slower, and latency does not drift up, it falls off a wall. Watching the size of your hot set against your RAM is one of the highest-value things you can monitor.
- **Coordination eats cores.** Sixteen cores only help if the work actually runs in parallel. Threads fighting over the same lock, or piling up waiting on one shared resource, can leave most of those cores idle while throughput flatlines. More cores are potential, not a guarantee.
- **Memory bandwidth is a ceiling too.** Beyond latency, there is a limit on how many bytes per second can move between the cores and RAM. Workloads that stream through huge amounts of memory can saturate that channel while the cores still look busy. It is the rarest of these to hit, but the most baffling when you do.

## What to keep in your head

If the tables fade, these are the few things that should stay, because they are the ones you will actually reason with.

- **A core is a sprinter that spends its life waiting.** It does a few operations per nanosecond, then stalls for a hundred of them on a memory miss. Performance is mostly the art of keeping its data close so it stops waiting.
- **Cores buy throughput, not latency.** More cores mean more requests at once, not a faster single request. Read advertised "vCPUs" as about half as many real cores.
- **The hierarchy is one trade, speed for space, repeated.** Registers, caches, RAM, SSD, the network: each is bigger and slower than the last. Know which level your hot data lives at, and keep it as high as it will fit.
- **The NIC is a hidden ceiling.** 10 Gbps is about 1.25 GB/s out. That is generous for small responses and brutal for large ones, which is the whole reason CDNs exist.
- **One box is huge.** Tens of thousands of requests a second, a hundred million cached objects, a NIC that is your real limit for heavy content. Reach for a cluster only when a number, not a nervous habit, says one machine cannot cope.

## Study and build

Reading about a machine is not the same as feeling its size, so do this one, it takes fifteen minutes and it sticks.

1. Open a cloud provider's instance list. The [AWS EC2 instance types page](https://aws.amazon.com/ec2/instance-types/) is a good start; the general-purpose **m-series** is the honest "normal server." Pick one specific size and write down its four numbers: vCPUs, memory, storage, and network bandwidth.
2. Translate each number into a capacity, exactly as we did above. Halve the vCPUs to estimate real cores, then guess requests per second. Divide the memory by your rough item size to get how many things you could cache. Convert the network rating from bits to bytes and work out how many responses of your typical size it can push. Write the four ceilings down.
3. Now pick a real product you understand, your side project, a tool at work, a service you use, and estimate its busy-hour load with the method from [Back-of-the-Envelope Estimation](/learn/system-design/02-estimation). Then ask the question this lesson exists to make you ask: *could this run on one box like the one I just speced?* You will be surprised how often the honest answer is yes, and the times the answer is a clear no are exactly the times distribution is worth its cost.

Do that two or three times with different instance sizes and different products, and the spec sheet stops being a wall of jargon. It becomes a set of ceilings you can read at a glance, which is the entire point.

## Where this comes from

Everything here is grounded in how real hardware behaves, and the sources below are where to go when you want the rigorous version rather than the designer's sketch. Most are free.

- **[What Every Programmer Should Know About Memory](https://www.akkadia.org/drepper/cpumemory.pdf)** by Ulrich Drepper (free PDF). The deep, canonical treatment of cores, caches, and why the memory hierarchy is shaped the way it is. Dense, and worth it.
- **[Latency Numbers Every Programmer Should Know](https://gist.github.com/jboner/2841832)** (free). The same anchor list from the previous lesson, and the quickest way to re-feel the gaps between the levels.
- **[The Free Lunch Is Over](http://www.gotw.ca/publications/concurrency-ddj.htm)** by Herb Sutter (free article). The clearest account of why clock speeds stalled and machines grew many cores instead, which is the reason concurrency became unavoidable.
- **[Computer Systems: A Programmer's Perspective](https://csapp.cs.cmu.edu/)** by Bryant and O'Hallaron (book). The textbook that makes the machine concrete: cores, caches, memory, and how code actually runs on them. If you read one book to back this lesson, read this.
- **[Brendan Gregg's Systems Performance](https://www.brendangregg.com/systems-performance-2nd-edition-book.html)** (book, with much free material on his site). The reference for measuring a real machine rather than estimating it, for when "roughly how much can this box do" becomes "exactly how much, and where is it stuck."
- **[AWS EC2 instance types](https://aws.amazon.com/ec2/instance-types/)** (free). The live spec sheets for the build exercise above. Pair it with your own cloud bill, which is the most honest teacher of all.

You now know what is actually inside the brick we keep drawing, and you can read one server's spec sheet and say, roughly, how much work it will hold. That is the unit of scale. Everything from here on is about what happens when one of these is not enough, and the very first move, the highest-leverage one, is to stop the machine from doing slow work it has already done once. That is the next lesson: [Caching](/learn/system-design/05-caching).
