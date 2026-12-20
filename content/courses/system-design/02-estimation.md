---
title: "Back-of-the-Envelope Estimation"
description: "How to turn a vague requirement into a number you can design against, using nothing but multiply, divide, and a few anchors. The method, the shortcuts, two worked examples checked against real published figures, and the discipline of being usefully wrong on purpose."
section: "Foundations"
order: 2
---

On the morning of the first atomic bomb test in July 1945, the physicist Enrico Fermi stood about ten miles from the tower, and as the shockwave rolled past he did something that sounds almost childish. He let a handful of torn paper scraps fall from his hand and watched how far the blast wind carried them. A few seconds of arithmetic later he announced the bomb's energy: around ten kilotons of TNT. The instrument teams, with their gauges and film and weeks of careful analysis, eventually landed near twenty. Fermi, with confetti, had been right to within a factor of two, in about the time it takes to read this sentence.

That is the whole skill this lesson is about, and I love that story because it kills the main excuse up front. You do not need data, instruments, or a spreadsheet to get a useful number. You need a method for turning things you roughly know into things you do not, and the willingness to be approximately right instead of precisely stuck. In system design this is the single cheapest superpower you can buy, because the number you produce in thirty seconds is the thing that quietly chooses your entire architecture.

> The design for ten requests per second and the design for ten thousand are not the same design at two sizes. They are different systems. Estimation is how you find out which one you are building, before you have built either.

The previous lesson, [How to Approach Any System Design Problem](/learn/system-design/01-how-to-approach), made "estimate the scale" step two of the loop and then waved at it. This lesson is that step, in full. And a deliberate division of labor: this lesson is the *method*, the multiply-and-divide that turns a requirement into capacity. The very next one, [Important Numbers](/learn/system-design/03-important-numbers), is the *values*, the anchor figures you feed into the method. Method without numbers is empty, numbers without method are trivia, so we do the method first and the numbers next.

## The entire method is two operations

Here is the part that disappoints people who expected something clever: estimation is just multiplication and division, wrapped around one good habit. The habit is the Fermi move, and it goes like this.

You cannot guess "how many tweets per second does Twitter handle." That number is not in your head. But you *can* guess the pieces it is built from. How many people use it daily? How often does each one post? You decompose the scary unknown into a short chain of small guesses you are willing to make, you multiply the chain together to get a total over some span of time, and then you divide by that span to turn it into a rate. That is the entire pipeline.

![The estimation pipeline. Daily users times posts per user gives posts per day, divided by 100,000 seconds in a day gives per second, times a peak factor gives the number you size for.](/learn/system-design/estimation-pipeline.svg)

*Every estimate you will ever do is this shape. The hard part is never the arithmetic, it is choosing the few honest guesses on the left. Get those into the right ballpark and the rest is bookkeeping.*

Notice what the pipeline is really telling you: your effort belongs on the inputs, not the output. Once you have committed to "about 250 million daily users, posting about twice a day," the answer is forced, and grinding the multiplication to six decimal places adds nothing. So the skill splits in two. First, picking inputs that are in the right ballpark. Second, knowing a handful of shortcuts so the multiplying and dividing happen in your head, fast enough to do it live in a meeting without breaking the conversation.

## The shortcuts that make it fast

These are the moves that turn estimation from a spreadsheet chore into mental arithmetic. None of them is precise. All of them are precise enough.

**Round to one significant figure, immediately.** The moment a number shows up, crush it to a single digit times a power of ten. 86,400 becomes 100,000. 365 becomes... well, sometimes 365, but often "call it a few hundred." 512 bytes becomes "about half a kilobyte." Carrying extra digits through a chain of guesses is false precision, it makes the answer look trustworthy when its foundation is a shrug. One significant figure keeps you honest and keeps the math in your head.

**A day is about 100,000 seconds.** This is the single most useful conversion in the whole field, so it earns its own paragraph. A day is 86,400 seconds, which is close enough to 100,000 (ten to the fifth) that you should simply treat them as equal. The error is fourteen percent and you will never care. What this buys you is a one step bridge between the numbers humans talk in (per day, per month) and the number machines feel (per second):

> To go from "per day" to "per second," divide by 100,000. A million events a day is about ten per second. A billion a day is about ten thousand per second. Burn this in, and half of all estimation becomes instant.

**Reads almost always dwarf writes.** In most consumer systems, far more people look at a thing than create it. The ratio is routinely 100 to 1 and often much more. So when someone gives you a write rate, the read rate is usually the bigger, scarier number hiding behind it, and it is the one your design has to survive. When you do not know the ratio, assuming somewhere between 10:1 and 100:1 is a defensible starting point you can state out loud.

**Peak is not average, so size for peak.** Traffic is not a calm flat line, it follows the sun and the clock. People pile in at lunch and in the evening and vanish at 4am. Your busiest second can be several times your average second. A crude and common move is to multiply the average by two or three to approximate the peak, and to remember that this is a *floor*, not a ceiling, because a viral moment can blow past it (we will watch exactly that happen to Twitter in a minute). You provision for the peak, because the average never paged anyone at midnight.

**Networking is bits, storage is bytes, and the gap is eight.** A one gigabit per second link does not move one gigabyte per second, it moves about 125 megabytes per second, because there are eight bits in a byte. This factor of eight is the most common silent error in bandwidth estimates, so whenever you cross between "how fast is the wire" and "how big is the data," divide or multiply by eight and say which way you went.

That is the whole toolkit. Now let us point it at the three questions you almost always have to answer.

## The three numbers you usually need

Estimation in system design nearly always comes down to sizing three things, and each one has a little recipe. The reason you bother is that each number points straight at a different architectural decision.

```mermaid
flowchart TD
    R[Vague requirement:<br/>how many daily users?] --> Q[Throughput<br/>reads and writes per second]
    R --> S[Storage<br/>bytes per year]
    R --> B[Bandwidth<br/>egress per second]
    Q --> A1[a cache? a queue? how many servers?]
    S --> A2[one database, or shards?]
    B --> A3[do we need a CDN?]
```

**Throughput (queries per second).** Take the daily active users, multiply by how many actions each one does per day, and divide by 100,000 to get the average per second. Split it into reads and writes, because they hit different parts of the system, then multiply the peak factor on top. This number decides whether one server copes, whether you need a cache, and how much you have to spread the load.

**Storage per year.** Take the writes per day, multiply by the size of one stored item, multiply by 365 for the year. Then, and people forget this constantly, multiply by an overhead factor of three to five, because the raw data is never the real footprint. Indexes keep their own copies of the columns they sort, replication keeps the whole thing two or three times over for safety, and verbose formats like JSON bloat everything. This number decides whether your data fits on one machine for years, or forces sharding on day one.

**Bandwidth, especially egress.** Take the reads per second, multiply by the size of each response, and you have bytes per second flowing *out* of your system. Convert to bits if you want to compare against network links. This is the number that ambushes teams, because it is invisible until you compute it, and then it sometimes turns out to be the dominant constraint in the entire design.

Three recipes, three decisions. Let me run all three on a real system, and then, in the spirit of the exercise at the end, let us check our homework against numbers the company actually published.

## Worked example: estimate Twitter, then check the answer

Say we are sizing a microblogging service like Twitter. We will use nothing but the shortcuts above and a few honest guesses, and I will state every assumption out loud so you can argue with it, which is exactly the habit from the last lesson.

**Start with the writes.** I will assume 250 million daily active users, and that the average user posts about twice a day. Most people lurk and never post, a few post constantly, and two is my rough average for the whole population.

```text
tweets/day      = 250,000,000 users × 2 posts   = 500,000,000 tweets/day
write QPS (avg) = 500,000,000 ÷ 100,000          ≈ 5,000 tweets/sec
write QPS (peak)= 5,000 × 3                       ≈ 15,000 tweets/sec
```

**Now the reads, where the real load lives.** People read timelines far more than they post. I will assume each daily user opens the app about ten times a day, and each refresh loads about fifty tweets onto the screen.

```text
tweet-reads/day = 250,000,000 × 10 sessions × 50 tweets = 125,000,000,000 /day
read QPS (avg)  = 125,000,000,000 ÷ 100,000              ≈ 1,250,000 reads/sec
read : write    = 1,250,000 : 5,000                       ≈ 250 : 1
```

There it is, the read-heavy shape we predicted, about 250 reads for every write. That single ratio already tells us the read path is the thing to obsess over, and that a write-optimized design would be solving the wrong problem.

**Then storage, for the tweets themselves.** A tweet is small. The text caps at 280 characters, so call it 280 bytes, and with the metadata around it (ids, the author, timestamps, counts) plus the indexes, round one stored tweet to about 1 KB.

```text
per day  = 500,000,000 tweets × 1 KB    ≈ 500 GB/day
per year = 500 GB × 365                  ≈ 180 TB/year
× 3 for replication                      ≈ 550 TB/year
```

Half a petabyte a year sounds like a lot until you remember this is the *entire textual history of the service*, and it is genuinely modest for a fleet of databases. The lesson hiding here is important: the headline content, the tweets, is cheap to store. The mountain is the media, the images and video attached to those tweets, which is one or two orders of magnitude larger and belongs in object storage, not a database. The estimate told us where the real storage cost is, and it is not where the product's attention is.

**Finally egress, the silent one.** Those 1.25 million tweet-reads per second each ship roughly a kilobyte of data to someone's phone.

```text
egress = 1,250,000 reads/sec × 1 KB  ≈ 1.25 GB/sec
in bits = 1.25 GB/sec × 8             ≈ 10 Gbps
```

Ten gigabits per second, the entire output of one big network card, just for the *text*. Add the images and video and you are at hundreds of gigabits, which no single datacenter wants to push to the open internet. The egress number did not suggest a CDN, it demanded one.

**Now the satisfying part: did we get it right?** Back in 2013, Twitter's own engineering team published their traffic, and it is a gift for this exercise. They reported a steady-state average of [5,700 tweets per second](https://blog.x.com/engineering/en_us/a/2013/new-tweets-per-second-record-and-how). Our estimate, from two guesses and a division, was 5,000. We landed within fifteen percent of a number the company measured with real instruments, which is far better than this method even promises. Order of magnitude was never in doubt, and that is the point.

But the same post contains the more valuable lesson. During a single moment of a television broadcast in Japan, Twitter hit a peak of **143,199 tweets per second**. Look at that against the 5,700 average: the peak was not two or three times the average, it was twenty-five times. Our tidy "times three" rule of thumb would have under-built the system by nearly an order of magnitude.

> This is why you treat the peak multiplier as a floor and design with headroom, not as a precise ceiling. Averages are comfortable and averages are a trap. The systems that stay up are sized for the worst second of the worst day, not the typical one.

## When egress is the whole story: a streaming example

The Twitter example had egress as a supporting character. In some systems it is the entire plot, and a thirty second estimate is all it takes to see it. Picture a video service, and ask what it costs just to push the bytes.

A single 1080p stream runs at roughly 5 megabits per second. Now imagine a modest one million people watching at the same time.

```text
total bitrate = 1,000,000 viewers × 5 Mbps = 5,000,000 Mbps = 5 Tbps
in bytes      = 5 Tbps ÷ 8                   ≈ 625 GB/sec
servers (NIC) = 625 GB/sec ÷ 1.25 GB/sec     ≈ 500 servers, just to move bytes
```

Five hundred servers' worth of raw network capacity, for one million viewers, before you have transcoded a single frame or stored anything. Real platforms serve *tens of millions* concurrently, so the number balloons into territory where no central cluster can keep up. The architecture is no longer a choice. You must push the content to the edge, into servers that sit physically close to viewers, because the speed of light and the cost of long-haul bandwidth leave no other option.

And you can check this one against reality too. According to [Sandvine's Global Internet Phenomena report](https://www.prnewswire.com/news-releases/sandvines-2023-global-internet-phenomena-report-shows-24-jump-in-video-traffic-with-netflix-volume-overtaking-youtube-301723445.html), Netflix alone is responsible for roughly fifteen percent of all downstream internet traffic on Earth. That is not a number you serve from a few datacenters, and it is exactly why Netflix built its own CDN, Open Connect, and placed its boxes inside internet providers around the world. The egress estimate, done years earlier on the back of an envelope, would have told them the same thing the global traffic charts now confirm.

## The trade-off: precision versus speed

Here is the judgment this lesson is really teaching, the thing underneath the arithmetic. Every estimate is a trade between how precise it is and how fast you got it, and almost always, fast and rough wins. The reason is subtle and worth sitting with.

You are never actually estimating a number. You are estimating a *decision*.

![The band of good enough. Being off by two times sits in a central zone where the decision holds. Being off by a thousand sits in red zones on either side where you choose the wrong architecture.](/learn/system-design/band-of-good-enough.svg)

*The question is never "what is the exact number." It is "would the answer change my design." If 8,000 and 16,000 lead to the same architecture, the difference between them is noise, and chasing it is wasted effort.*

This reframes everything. Ask whether the system needs a cache, and the honest answer is the same whether the load is 8,000 requests per second or 16,000, because both are comfortably past what one database serves and comfortably within what a cache fixes. Being off by two times did not change a single decision, so that precision was worthless. But be off by a *thousand* times, mistake 5,000 for 5 million, and you have crossed from "one well-tuned server" to "a sharded, replicated fleet with a team to run it." Now the error is catastrophic, because it chose the wrong architecture.

> Estimate only as precisely as the decision in front of you requires. If the answer is obviously "one box" or obviously "a giant cluster," stop calculating. You already have what you came for.

Three habits keep your rough estimates trustworthy:

- **Find the term that dominates.** In a chain of guesses, one usually swings the answer far more than the others. Spend your care there and let the rest stay sloppy. If storage is driven mostly by video size, agonize over the video size and shrug at the metadata.
- **Bound it from both sides.** Sanity-check with a quick "it has to be more than X and less than Y." If your answer falls outside the bounds, you made an arithmetic slip, almost always a misplaced power of ten or a bits-versus-bytes mixup. The bounds catch the catastrophic errors, which are the only ones that matter.
- **Write the assumptions down.** An estimate is only as defensible as its inputs. "5,000 writes per second, assuming 250M users posting twice a day" is a number a colleague can correct in one sentence. A bare "5,000" is a number nobody can check, including you, in a month.

## How estimates go wrong

Every one of these is a real, common way a back-of-the-envelope calculation betrays the person doing it. They are worth knowing by name so you can feel them coming.

- **False precision.** Carrying "4,718,200" out of a calculation that began with "let's say a few million users." The digits are lies dressed as rigor. Round to one and move on.
- **Sizing for the average.** Forgetting the peak, building for the typical second, and falling over on the busy one. Remember Twitter's 25x.
- **Forgetting overhead.** Quoting raw data size as storage size, then being shocked when indexes and replication and JSON triple or quintuple the bill. Always apply the 3 to 5x factor.
- **Bits versus bytes.** The factor-of-eight error, usually in a bandwidth estimate, that makes you off by 8x in the direction of a very bad afternoon.
- **Estimating the wrong thing.** Producing a beautifully precise number that does not actually drive any decision, while the number that does drive the decision goes unestimated.
- **Anchoring instead of deriving.** Repeating a figure someone said in a meeting ("we have millions of users") as if it were measured, instead of building it up from parts you can defend.

## What to keep in your head

If you forget everything else, keep these. They regenerate the rest.

- **The method is multiply then divide.** Decompose the unknown into guessable pieces, multiply them into a total, divide by time for a rate. Care about the guesses, not the arithmetic.
- **A day is 100,000 seconds.** Divide per-day by 100,000 to get per-second. This one trick covers half of all estimation.
- **Three numbers, three decisions.** Throughput points at caches and server counts, storage-per-year points at sharding, egress points at a CDN. Always reach for all three.
- **Reads dwarf writes, and peak dwarfs average.** Size the read path, and size it for the worst second, not the typical one.
- **Multiply raw storage by 3 to 5, and mind the factor of 8** between bytes and bits.
- **You are estimating a decision, not a number.** Off by 2x is usually fine. Off by 1000x picks the wrong architecture. Aim for the right power of ten and stop polishing.

## Your turn: estimate something, then check the homework

This is the exercise that actually wires it in, and it is the most satisfying one in the course because reality grades you at the end.

Pick an app you use every day. Then, on paper, with nothing but the shortcuts above, estimate its three numbers:

1. **Throughput.** Guess its daily active users and how many core actions each does. Derive the writes per second, then the reads per second, and state your read-to-write ratio. Remember to size a peak.
2. **Storage per year.** Guess the size of one stored item, multiply out the year, and apply your 3 to 5x overhead factor.
3. **Egress.** Guess the size of a typical response, multiply by your read rate, and convert to bits. Decide for yourself whether that number quietly demands a CDN.

Then go and check. Search for the company's engineering blog, its earnings calls, or reports like the Sandvine one above. For a sense of how reachable these figures are, WhatsApp's team has publicly said it delivers roughly [100 billion messages a day](https://techcrunch.com/2020/10/29/whatsapp-is-now-delivering-roughly-100-billion-messages-a-day/), which is about a million messages a second on average, a number you can now derive and verify in your head. Compare your estimate to whatever you find, and do not aim to match it. Aim only to be in the same order of magnitude. When you are, you will trust this method for life. When you are not, the gap is the most valuable thing in the exercise, because chasing down *why* you were off by 100x is where the real learning lives. Re-derive, then check. That is the loop from the very first lesson, pointed at numbers.

You now have the method. What you are still missing is the set of anchor values to plug into it, how fast memory really is, how much one server can chew through, how big a photo or a movie actually is. That is precisely the next lesson, [Important Numbers](/learn/system-design/03-important-numbers), and it is where these rough calculations get their hard edges.

## Where to go deeper

All of these are either free or a cheap classic, and not one of them is a question bank.

- **[napkin-math](https://github.com/sirupsen/napkin-math)** by Simon Eskildsen (free). A focused project built to drill this exact skill, with a curated set of numbers and worked examples. The single best place to practice until the flinch becomes automatic.
- **Programming Pearls** by Jon Bentley (book), especially the column titled "The Back of the Envelope." The classic computer-science treatment of estimation, decades old and still the clearest.
- **Guesstimation** by Lawrence Weinstein and John Adam (book, Princeton University Press). A whole book of Fermi problems worked from scratch, for when you want to train the muscle on the world at large, not just on servers.
- **The real numbers I checked against, straight from the source:** Twitter's [tweets-per-second record](https://blog.x.com/engineering/en_us/a/2013/new-tweets-per-second-record-and-how), the [Sandvine internet traffic report](https://www.prnewswire.com/news-releases/sandvines-2023-global-internet-phenomena-report-shows-24-jump-in-video-traffic-with-netflix-volume-overtaking-youtube-301723445.html), and WhatsApp's [100 billion messages a day](https://techcrunch.com/2020/10/29/whatsapp-is-now-delivering-roughly-100-billion-messages-a-day/). Reading how real systems report their own scale is half of learning to estimate it.
