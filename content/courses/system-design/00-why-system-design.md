---
title: "Why System Design, and How to Actually Learn It"
description: "The honest version: what system design really is, when you actually need it, why most of the content is junk, and how I am learning the real thing instead of memorizing diagrams for an interview."
section: "Foundations"
order: 0
---

Here is the strangest thing about building software: the moment it works is the moment the real problems start.

A feature running on my laptop is a solved problem. The same feature in front of a hundred thousand people, on patchy phone connections, spread across the planet, while some database in the middle is quietly on fire, is a completely different animal. The code can be byte for byte identical. The code was never the hard part. The hard part is everything around it.

That gap, the distance between "it works" and "it holds," is the whole subject. System design is just the set of decisions you make to cross it: how the pieces fit together so the thing keeps meeting its promises out in the real world, where there is always more traffic, more data, and more failure than any single machine can absorb.

I am writing this guide because I got tired of the other kind. The kind that hands you a parts catalog, makes you memorize what a load balancer is, and calls it understanding. This is my attempt to learn it properly and write down the version I wish someone had handed me. So before any boxes and arrows, let me make the case for why this is worth your time, and how to learn it so it actually sticks.

## The whole game is trade-offs

The first thing most system design content gets wrong is treating it like vocabulary. Here is a cache. Here is a queue. Here is a load balancer. Memorize the definitions and you are ready. That is like saying you can do carpentry because you can name the tools.

The actual skill is almost never knowing that a cache exists. It is deciding whether to put one here, and knowing exactly what you are giving up when you do.

Because everything in this field has a price tag. A cache buys you speed and charges you freshness: now there are two copies of the truth and they will, eventually, disagree. A second copy of your database buys you resilience and charges you consistency: a reader somewhere is going to see slightly stale data. More machines buy you capacity and charge you simplicity: congratulations, you now have a distributed system, and distributed systems fail in creative ways that single machines never do.

> There is rarely a right answer here. There are trade-offs, and the only real skill is naming the one in front of you and choosing on purpose instead of by accident.

This is the lens for the entire guide. Every time I introduce a building block, the lesson is not "what it is." It is "what it costs, and when that cost is worth paying." Hold onto that and most of the mystery drains out of the subject. Lose it and you end up cargo-culting architectures you do not understand, which is exactly the trap I want us to avoid.

## Why systems are shaped the way they are

People talk about "the cloud" like it is weather, some abstract substance your data floats around in. It is not. It is this:

![A long row of server racks in a data center, filled with blade servers and status lights.](/learn/system-design/datacenter.jpg)

*The cloud is rooms full of other people's computers. Photo: Wikimedia Foundation servers by Victor Grigas, CC BY-SA 3.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_35.jpg).*

Real machines, in real rooms, wired to other rooms by real cables. And those machines have a property you cannot argue your way out of: the components inside them run at wildly different speeds, and the gaps between them are enormous. Human intuition is useless here, because our sense of "fast" and "slow" tops out way too early. So borrow a trick I keep coming back to: stretch everything out until one CPU cycle takes one full second, and see how the rest feel on a human scale.

![A chart scaling computer latencies to human time on a log scale: an L1 cache read felt as one second, main memory as two minutes, an SSD read as two days, a datacenter round trip as six days, a disk seek as four months, and a round trip across the world as five years.](/learn/system-design/latency-ladder.svg)

*Memory feels like a coffee break. Disk feels like a season. Crossing the planet feels like finishing school. Humanized from the numbers Jeff Dean made famous; play with [Colin Scott's interactive version](https://colin-scott.github.io/personal_website/research/interactive_latency.html) to watch them shift across the years.*

Sit with that picture, because nearly every design decision falls out of it. Reading from memory is a sip of coffee. Reading from disk is a change of seasons. And that last bar, the round trip across the world, is not a metaphor. It is literal distance over literal cable:

![A world map showing the dense web of undersea fiber-optic cables connecting the continents.](/learn/system-design/submarine-cables.png)

*A request from Karachi to a server in Virginia rides these. Light is fast, but the planet is wide, and physics does not negotiate. Source: submarine cable map on [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Submarine_cable_map_umap.png), built on TeleGeography data.*

Once those numbers live in your gut instead of a table, the field stops feeling arbitrary. Why is caching the single biggest lever you have? Because memory is roughly a million times closer than the other side of the world. Why do good designs avoid the network when they can, and assume it has failed when they cannot? Because the network is the slow, unreliable part, every single time. Why does it matter so much where your data sits relative to where it is needed? Same chart.

You do not need to memorize the figures. You need the shape of them: memory is cheap, the network is expensive, and distance costs you dearly. Get that into your bones and you have already earned half of what this guide is here to teach. The other half is what happens when too many people show up at once.

## They do not slow down, they fall over

You would assume that as load climbs, a system gets gradually slower, a smooth ramp you can watch and react to. That assumption has ended a lot of weekends, mine included in spirit.

What actually happens is that the system stays fine, and fine, and fine, and then it does not.

![A line chart of response time against load. The line stays flat and low as load grows, then bends sharply upward at a point labelled the knee, crossing a dashed latency budget line into an overload zone.](/learn/system-design/the-knee.svg)

*Up to a point, more traffic is nearly free. Past it, a small nudge in load buys you a huge jump in latency. That bend is the knee, and most outages live just to the right of it.*

This is why "it runs fine for me" tells you almost nothing, and why this whole discipline is obsessed with putting numbers on load before building anything. A system humming along at 60 percent of capacity and one pinned at 95 percent look identical on a calm Tuesday. One of them shrugs off a traffic spike. The other one is the postmortem you will read about later. If you ever want a vivid education in this, go read public incident writeups, or anything on [Dan Luu's site](https://danluu.com); nothing teaches you the shape of the knee like watching smart people sail straight over it.

So the goal is not to build something that works once. It is to build something where you can say, out loud, where it breaks first and what you would do about it. Which raises the obvious question: does any of this apply to the thing you are actually building right now?

## When you actually need this, and when you are cosplaying Google

Honest answer, the one the cram content will never give you: most code you write does not need system design. A script, a small internal tool, a side project with twelve users. Build the simple thing and walk away. Reaching for shards and message queues there is not sophistication. It is the single most common rookie mistake in the field, and it costs real weeks of real life.

You are not Google. I am not Google. Almost nobody is Google, and Oz Nova wrote a whole, very good essay with that exact title to remind us. Dan McKinley's ["Choose Boring Technology"](https://mcfunley.com/choose-boring-technology) makes the same point from another angle: every shiny moving part you add is a part that can break at 3am. The skill includes knowing when to do less.

You genuinely need this thinking when one of these becomes true:

- **Scale becomes the hard part.** The feature is easy; serving it to a lot of people, or storing a mountain of data, is not.
- **Availability actually matters.** Something real breaks when you are down: money, safety, someone's trust.
- **Latency is the product.** The thing is only good if it is fast, for everyone, everywhere.
- **You join a team that already runs real systems.** Now you have to reason about an architecture you did not build, well enough to change it without breaking it.
- **You are interviewing.** Which is the part you actually asked me about, so let me not dodge it.

## Is this just interview theatre?

Here is where I get to be blunt, because you flagged the exact frustration I have. Two completely different things wear the name "system design," and most of the junk out there comes from quietly swapping one for the other.

| | Interview system design | Real system design |
| --- | --- | --- |
| Time you get | 45 minutes | Months, then years of upkeep |
| What wins | Sounding structured, hitting keywords | Choosing well, then living with the choice |
| The feedback | One yes or no from one stranger | Outages, cloud bills, on-call pages |
| Failing looks like | No offer | Real people having a bad day |
| The numbers | Invented on a whiteboard | Real traffic, real limits, real metrics |

They overlap, but they are not the same skill, and pretending they are is how learning quietly goes wrong.

And here is the pattern I cannot stand, the one that turned me off this topic for a while. The instant any subject becomes a gate you must clear to get hired, an entire industry grows up around helping people clear the gate with the least possible understanding. It happened to data structures and algorithms. It happened to object-oriented programming, to databases, to operating systems. Now it is system design's turn: "top 50 system design questions," "crack system design in seven days," decks of pre-drawn diagrams you are meant to recite back on command.

That content is optimized for exactly one outcome: sounding correct for forty-five minutes. It cannot be optimized for you understanding anything, because understanding does not compress into a checklist, and the checklist is what sells. So it sells. And it produces people who can chant "add a load balancer and a cache and shard the database" and cannot tell you why, or when not to, or what any of it actually costs.

> The subject is not the problem. The cramming is. The topic is real, deep, and genuinely useful. The packaging that promises it to you over a weekend is the part to throw in the bin.

So, is it only for interviews, the way algorithms can feel? No, and that is the good news. Algorithms earned their reputation as interview theatre because most working engineers rarely hand-roll a balanced tree. System design is the opposite. The interview is a thin, compressed shadow of something you will use constantly the moment you touch anything real. Real system design looks less like a clean whiteboard and more like Discord quietly migrating its messages from MongoDB to Cassandra, then years later to ScyllaDB, because they kept slamming into walls at a scale most of us will never see ([they wrote it all up](https://discord.com/blog/how-discord-stores-trillions-of-messages), and it is a better lesson than any question bank).

So use the interview as a deadline. Let it force you to sit down and study. Just do not let it decide what "studying" means. Learn the real thing and the interview falls out as a side effect. Cram for the interview alone and you will pass it and still not be able to do the job, which is a worse outcome than failing it.

## Stop trying to remember

You said something I want to underline, because it is the most correct instinct in your whole message: you will not remember the topics, and you would rather do real work that builds real thinking. Hold onto that. Most learners have it exactly backwards.

Memorized architectures evaporate. Six months after cramming, the specific diagram for "design Twitter" is gone, and honestly it was never worth much, because the real problem in front of you will not be Twitter. What does not evaporate is the thinking: the reflex to ask what the requirements really are, to put numbers on them, to find the one genuinely hard part, to name the trade-off and the bottleneck out loud. That reflex transfers to every system, including ones that do not exist yet.

So stop trying to remember and start trying to understand. The test of understanding is not "can I recall the answer." It is "can I rebuild the answer from the questions." If you can derive why a design looks the way it does, you never needed to memorize it, and you can re-derive it under pressure, which is the only kind of knowledge worth having in a room with an interviewer or a production incident.

The catch is that you cannot get there by reading. You get there by doing. So here is how I am actually going about it.

## How I am actually learning this

No memorizing. Just one loop, run over and over, on harder and harder systems.

![A five-step loop: pick a real system you use, trace one request end to end, ask why this and not that, build a tiny version yourself, break it on purpose, then repeat with a harder system.](/learn/system-design/learning-loop.svg)

*This is the whole method. It is slow, it is hands-on, and it is the only thing I have seen actually work.*

1. **Pick a real system you use.** Not "design Twitter" in the abstract. The actual app open on your phone. You already know how it behaves, which gives you a way to check your own reasoning.
2. **Trace one request end to end.** What happens, precisely, between you tapping a button and seeing a result? Name every hop. Wherever you cannot name it, you have just found the next thing to learn.
3. **Ask why this, not that.** At every hop: why a cache here? Why this database and not another? What breaks if you delete it? This one question, asked relentlessly, is most of the skill.
4. **Build a tiny version.** A toy is worth a hundred articles, because the toy argues back when you are wrong. Fifty lines of a working URL shortener will teach you more about key generation than any diagram.
5. **Break it on purpose.** Now make it fail. Pull the cache. Double the traffic in your head, or for real. Kill one of two servers. Watching where it breaks is how you learn where systems break, and that is most of the job.

Then do it again with something harder. That is genuinely it. That is how the people who are good at this got good. Let me run two steps of that loop in front of you, so it is not just a nice diagram.

## A worked thread: what happens when you open a profile

Take something boring: you open a profile page. Here is the path the first time anyone views it.

```mermaid
flowchart LR
    B[Browser] --> DNS[DNS lookup]
    DNS --> CDN[CDN / edge]
    CDN --> LB[Load balancer]
    LB --> S[Service]
    S --> C{Cache}
    C -->|hit| S
    C -->|miss| DB[(Database)]
    DB --> S
    S --> B
```

That is the map. Now the part that actually builds the thinking, the asking:

```mermaid
sequenceDiagram
    participant U as You
    participant App as Service
    participant Cache
    participant DB as Database
    U->>App: GET /deepak
    App->>Cache: read profile:deepak
    Cache-->>App: miss
    App->>DB: SELECT * WHERE handle = 'deepak'
    DB-->>App: the row
    App->>Cache: store profile:deepak for 60s
    App-->>U: the page, a little slow
    Note over U,DB: the next visitor hits the cache and never touches the database
```

- **Why is there a cache in front of the database at all?** Look back at the latency ladder. The database read is the expensive hop. If a million people open this profile, I would much rather pay for the slow read once and serve the other 999,999 out of memory.
- **What did that cost me?** Staleness. If I change my display name, the cache keeps serving the old one for up to sixty seconds. Fine for a profile. A disaster for a bank balance. That is a trade-off I chose, not a default I inherited.
- **Where does this break first under load?** The misses. The cache soaks up the reads, so the database only ever sees the first request for each profile. But when someone with millions of followers posts, all of those followers miss the cache in the same instant and stampede the database together. That failure has a name, a cache stampede, and notice what just happened: I did not recall it from a list. I walked a request, asked what breaks, and derived it.

That is the entire point of this guide, in miniature. Do that a hundred times, on a hundred systems, and you will not need me anymore. Which, genuinely, is the goal.

## How to use this thing

Work through the lessons in order; they are built to stack. The method first, then the math that turns vague requirements into hard numbers, then the building blocks, then worked examples that put it all together. Each one leans on the last.

A few practical notes, since this is meant to be lived in, not binged:

- **You do not have to finish in one sitting.** Mark a lesson complete and your place is saved on this device. Leave and come back.
- **Highlight as you read.** Select any text to keep it; highlights are saved per lesson, so the bits that mattered to you are waiting when you return.
- **Argue with it.** When a lesson makes a call, stop and ask whether you would have made the same one. Disagreeing well is the clearest sign it is working.

The next lesson, [How to Approach Any System Design Problem](/learn/system-design/01-how-to-approach), turns all of this into a repeatable method you can run on anything, so you never have to face the blank page again.

## Where to go deeper

You do not need any of these to follow the guide. But when you want to go past it, these are the real sources, not the question banks. Most are free.

- **[The System Design Primer](https://github.com/donnemartin/system-design-primer)** (free). The best place to start and the best thing to keep open as a reference. Broad, practical, well organized.
- **Designing Data-Intensive Applications** by Martin Kleppmann (book). The one worth buying. It is about the deep "why" under databases, replication, and consistency, and it quietly rewired how I think.
- **Real engineering blogs** (free). [Discord](https://discord.com/blog), Cloudflare, Stripe, Figma, Netflix. They write up how their systems actually work, trade-offs and all. This is the "read how the pros did it" half of the loop.
- **Postmortems** (free). Public incident writeups, and [Dan Luu](https://danluu.com) for honest writing about how real systems really fail.
- **The [Google SRE Book](https://sre.google/books/)** and **[Jepsen](https://jepsen.io)** (both free). For running systems reliably and for what "consistency" actually means once you go distributed. Save these for later; they are advanced on purpose.

That is the orientation. You know what system design is, why it is mostly trade-offs, the physics that shapes all of it, when you actually need it, why most of the content is junk, and how to learn the real thing instead. Now let us turn it into a method.
