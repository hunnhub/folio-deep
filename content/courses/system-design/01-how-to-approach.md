---
title: "How to Approach Any System Design Problem"
description: "A repeatable five-step method so you never freeze at a blank page: clarify, estimate, sketch, go deep, and find where it breaks. Plus the one judgment call that separates a real design from a recited one, knowing where to go deep and what to leave shallow."
section: "Foundations"
order: 1
---

Give two engineers the same sentence, "design something that lets people share photos," and watch the first sixty seconds. One of them picks up the marker and freezes. The sentence is enormous, every word in it could be the place to start, so none of them is, and the blank whiteboard just stares back. The other one starts talking almost at once, asking small and slightly annoying questions. How many photos a day? Can you edit one after posting? Does the feed have to feel instant, or is a second fine? Forty minutes later that second engineer has a design you could actually build, and the first one has a box labelled "backend" and a rising sense of panic.

The gap between them is not talent. It is not years on the job either, and it is certainly not that the second engineer had this exact question memorised. The gap is that one of them was trying to *remember an answer* and the other was *running a process*.

That is the entire lesson, so let me say it plainly before we earn it: the blank page is only frightening if you believe you are supposed to pull the finished design out of your head. You are not. Nobody can. What you are actually supposed to do is run a loop that produces the design for you, one small question at a time, and the loop is the same every single time no matter what you are asked to build.

> An expert is not someone who walks in knowing the answer. An expert is someone who trusts a process that reliably *finds* the answer, even for a problem they have never seen before.

This is the method we will run for the rest of the course. Every building block, every case study, every "design X" later on is just this same loop pointed at a harder target. Learn it once here, on something tiny, and you never face the blank page again.

## The method in one picture

Here is the whole thing. Five steps, run in order, and then looped.

```mermaid
flowchart LR
    A[1 - Clarify<br/>what are we really building?] --> B[2 - Estimate<br/>put numbers on it]
    B --> C[3 - Sketch<br/>boxes and arrows]
    C --> D[4 - Go deep<br/>on the hard part]
    D --> E[5 - Find the break<br/>where does it fall over?]
    E -.->|then go round again| C
```

Read left to right, that is: figure out what you are building, put numbers on it, draw it small, dig into the one part that is genuinely hard, then hunt for where it breaks. The dashed arrow is the important bit. Step 5 is not the end. Naming a weakness sends you back to redraw and re-deepen, and each lap around the loop the design gets a little tougher and you understand it a little better.

A note on time, because it changes how you spend each step. In a 45 minute interview you are racing, so you give each step a few minutes and the whole thing is a sprint. In real life you might live in this loop for months. The steps are identical, only the clock is different, which is exactly why learning the method beats cramming any specific design. If you have come across [Hello Interview's delivery framework](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery), this will feel familiar. Theirs is tuned tightly for the interview and even budgets the minutes per step, ours is tuned for understanding, but the bones are the same and their free writeup is genuinely good, so read it as a companion to this.

To keep the method from staying abstract, I am going to run it, start to finish, on the single most boring feature on your phone: the **like button**. The little heart under a post. It looks like nothing. By the end you will see it hides every interesting question in this course, which is the whole point, because the systems you will be asked about are mostly boring features that got big.

## Step 1 - Clarify: solve the right problem, not a nearby one

The most expensive mistake in this whole field is not a bad cache or a wrong database. It is confidently solving a problem nobody asked you to solve. You build a beautiful thing for millions of users and it turns out they needed it for thousands, or you optimise for writes when the system is drowning in reads. So before anything else, you pin down what "this" even is, and you split that into two very different kinds of question.

**Functional requirements** are what the system *does*, the features, written as plain "a user should be able to..." sentences. **Non-functional requirements** are how *well* it has to do them: how fast, how many, how reliably, how fresh. Beginners obsess over the first kind and barely mention the second. The whole rest of system design lives in the second kind.

| | Functional (what it does) | Non-functional (how well) |
| --- | --- | --- |
| Reads as | "A user should be able to..." | "The system should be..." |
| For the like button | tap to like, tap again to unlike, see the total count | handle a flood of taps, feel instant, survive a viral post |
| Decides | which boxes exist at all | how big and how clever each box has to be |
| Where beginners go | here, almost entirely | here is where the actual design is |

Two habits make this step pay off, and both feel counterintuitive at first.

The first is to **scope down, not up**. A junior instinct is to expand the problem, to volunteer comments and hashtags and notifications, because covering more feels like competence. It is the opposite. The skill is cutting the problem to its hard core and saying out loud what you are *not* building. "I am going to handle liking and the count, and I am explicitly ignoring spam, abuse, and analytics for now." That sentence is not a weakness. It is you taking control of the scope instead of drowning in it.

The second is to **state every assumption out loud**. You will never get all the answers, and you are not meant to. When you do not know something, you assume, and you say the assumption where someone can hear it: "I will assume a like is permanent and public, not private." Here is the underlying reason this matters so much, and it is worth burning in:

> An explicit assumption is something a reviewer can correct in one sentence. A hidden assumption is a bug sitting quietly in production, waiting. Saying the quiet part out loud is most of the difference between a senior and a junior in a design room.

Run on the like button, step 1 takes thirty seconds and sounds like this. *Functional: a user can like a post, unlike it, and see the total likes. Non-functional: this is read far more than it is written, because far more people see a count than tap it, the count should feel instant on tap, and it has to survive one post going viral. I am assuming likes are public and that the count being off by a few for a second is completely fine.* That last assumption is small and it will turn out to decide the entire design, which is exactly why you say it now.

## Step 2 - Estimate: put numbers on it before you draw a single box

You cannot tell whether something is hard until you know how big it is. A system serving a hundred people and one serving a hundred million are not the same system at different sizes, they are different systems, and the numbers are what tell them apart. So before you draw, you count. Roughly, on the back of an envelope, off by a bit and proud of it.

The next lesson, [Back-of-the-Envelope Estimation](/learn/system-design/02-estimation), is entirely about how to do this well, and the one after, [Important Numbers](/learn/system-design/03-important-numbers), gives you the anchor figures to plug in. So here I will keep it deliberately short and just show what the numbers buy you.

Say our app has a lot of users and they generate, very roughly, 500 million likes a day. There is one arithmetic trick from the numbers lesson that I will steal early: a day is about 100,000 seconds, so to go from "per day" to "per second" you divide by 100,000. That gives us about 5,000 likes written per second on average. Traffic is never flat though, it bunches up in the evening, so size for a peak of maybe three times that, call it 15,000 writes per second. Now the reads. Far more people *see* a like count than create one, easily fifty times more, so we are looking at hundreds of thousands of reads per second.

Look at what just happened. We have not drawn anything, and the shape of the problem has already announced itself: this is overwhelmingly a *read* system, the writes spike, and a single popular post concentrates a frightening amount of both into one tiny place. The numbers did that, not a diagram. This is the habit that quietly separates good designers, they reach for arithmetic before they reach for boxes, because the arithmetic is what tells them which boxes will hurt.

## Step 3 - Sketch: boxes and arrows, kept deliberately small

Only now do you draw, and the rule is to keep it small enough to fit on one screen and to trace the happy path, the normal successful request, with nothing fancy bolted on. Every box you place has to earn its place. If you cannot say in one sentence why a component is there, it should not be there yet. This is where the discipline from the first lesson bites: adding parts you cannot justify is not sophistication, it is [cosplaying Google](/learn/system-design/00-why-system-design), and it is the most common way beginners drown a simple problem.

For the like button, the naive happy path is honestly just this:

```mermaid
flowchart LR
    A[App: tap like] --> B[Load balancer]
    B --> C[Like service]
    C -->|"+1"| D[(Counts database)]
    C -->|read total| E{Counter cache}
    E -->|miss| D
```

A tap goes through a load balancer to a stateless service. The service records the like and asks a cache for the current total, falling back to the database on a miss. That is it. It is almost insultingly simple, and that is correct. The sketch is *breadth*. Its job is to show every part once, shallow, so you can see the whole shape. It is not supposed to be impressive. It is supposed to be a map you can now point at and ask the only question that matters next: which one of these boxes is going to fall over first?

## Step 4 - Go deep where it matters (and this is the real trade-off)

Here is the judgment call this entire lesson is built around, the one that takes the longest to learn.

You have finite time and finite attention, always. In an interview it is brutally finite. And you have, sitting in front of you, a sketch with five or six boxes in it. You cannot design all of them to the same depth. If you try, one of two bad things happens: you run out of clock having said shallow, obvious things about everything, or you disappear down a rabbit hole on a box that never mattered while the real problem goes untouched. Spreading your attention evenly feels responsible and it is actually a failure mode with a name, analysis paralysis.

So you choose. You go deep on the one or two parts that genuinely decide this system, and you deliberately leave the rest shallow. That word *deliberately* is doing a lot of work. Leaving the load balancer undiscussed is not laziness if you have decided, on purpose, that it is a solved and boring part of *this* problem.

![Breadth versus depth. A row of shallow boxes for the whole system, with a deep stack of questions drilled under just the database, the one part that decides the design.](/learn/system-design/breadth-vs-depth.svg)

*Sketch everything once, shallow. Then pick the part that breaks and dig only there. Spreading your depth evenly across every box is not thoroughness, it is how you run out of time having said nothing.*

How do you find the part worth your depth? Three questions point straight at it almost every time:

- **Where do the numbers pile up?** In step 2, the reads and the viral spike both concentrated on popular posts. Follow the concentration.
- **Where does the state live?** Stateless boxes like the service and the load balancer are easy, you just run more of them. The hard part is almost always the thing holding data that cannot simply be cloned, which the first lesson warned you about. Here that is the counts.
- **What is unique to this problem?** Strip away everything generic and ask what makes *this* design itself. For a like button it is the brutal hotness of a single counter. For something else it is something else entirely, and that movement is the whole game:

> The hard part is never in the same place twice. It is key generation for a URL shortener, live connection handling for a chat app, the fan-out of the feed for Twitter. Finding it is step 4. Designing the rest of the system around it is everything after.

For our running example, the answer is loud: the hard part is storing and incrementing the count, specifically when one post gets hot. So that is where we spend our depth, and we cheerfully leave auth, the API shape, and the load balancer as shallow boxes. We have chosen. Now we pressure-test the choice.

## Step 5 - Find where it breaks, because that is when a design is actually done

Most people think a design is finished when it works on the happy path. It is not. It is finished when you can point at it and say, out loud, where it falls over first and what you would do about it. A design whose failure mode you cannot name is not a safe design, it is an untested guess that has not been unlucky yet.

I keep one image in my head for this.

![Black and white photo of the Tacoma Narrows Bridge roadway twisting violently and collapsing in the wind in 1940.](https://upload.wikimedia.org/wikipedia/commons/4/4a/Tacoma-narrows-bridge-collapse.jpg)

*The Tacoma Narrows Bridge tearing itself apart in a steady wind, November 1940, four months after it opened. It passed its static load tests. Cars drove over it. Then it met the one condition nobody on the design had seriously asked about, a sustained crosswind, and shook itself to pieces. Footage by Barney Elliott and Harbine Monroe, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tacoma-narrows-bridge-collapse.jpg).*

The bridge "worked." It held weight, it opened, it carried traffic. The engineers had simply never named the failure mode, so they never designed against it. Your systems fail the same way, not on the happy path you tested a hundred times, but on the question you never asked. Step 5 is forcing yourself to ask it.

The method is mechanical and it always works: walk the request path from the sketch, and at each hop ask "what happens here when load climbs?" The answer is nearly always wherever state concentrates. For the like button, walk it and the break is obvious the moment you go looking. A post goes viral, and fifty thousand people tap like on the *same post* within the *same second*.

```mermaid
sequenceDiagram
    participant Fans as 50k fans, same second
    participant Svc as Like service
    participant DB as Counts database
    Fans->>Svc: like post 123 (x 50,000)
    Svc->>DB: UPDATE counts SET n = n + 1 WHERE post = 123
    Note over DB: every one of those writes<br/>touches the exact same row
    DB-->>Svc: ...they queue behind one lock...
    Note over Fans,DB: this single hot row is where it breaks first
```

Every one of those 50,000 writes wants to change the *same single row*, the count for post 123. Databases protect a row being updated with a lock, so instead of running in parallel, all those writes line up and wait their turn behind one another. The row becomes a hot spot, a queue forms, latency climbs, and the system that breezed through 15,000 *spread-out* writes a second falls over on a few thousand aimed at one place. And the read side has the mirror version of the same disease: the moment that hot post's cached count expires, thousands of readers miss the cache in the same instant and stampede the database together, which is precisely the [cache stampede](/learn/system-design/00-why-system-design) the first lesson walked you into. Same wall, viewed from the read side.

Notice what we did *not* do. We did not memorise "like buttons have a hot key problem." We walked the path, asked where it breaks, and *derived* it. That is the muscle. And here is the payoff of naming it: once you can say "it breaks at the hot single counter," you suddenly have a target, and the fixes suggest themselves, batch many increments into one write, split the counter across several rows and add them up later, or accept an approximate count for the giant posts where nobody can tell 2.0 million from 2.1 million anyway. We will not design those here, that is what the later building-block lessons are for. The point of step 5 is not to solve the break. It is to *find and name it*, because a named break is a problem you can work on and an unnamed one is an outage waiting for a date.

## The loop closes

That naming is what kicks you back around the loop. "It breaks at the hot counter" sends you back to step 4 to deepen the counter design, maybe back to step 3 to add a small queue in front of the writes, and then you immediately ask the new question: where does *this* sturdier version break first? Maybe now it is the queue backing up, or the approximate counts drifting too far. Round you go again.

You stop not when the design is perfect, because it never is, but when every remaining break is one you have looked at and judged acceptable *for these requirements*. A like count that is occasionally off by three for half a second is fine, so you stop there happily. A bank balance that is occasionally off by three dollars is a catastrophe, so for that system you would keep looping long past where you stopped for likes. The requirements from step 1 are what tell you when you are allowed to be done, which is why step 1 was never optional.

## The ways this quietly goes wrong

Every one of these is a real habit I have watched cost people real designs. They are just the five steps, failed.

- **Jumping to boxes before clarifying.** Drawing a load balancer and three databases before you know what you are building. You will produce a confident, detailed answer to the wrong question.
- **Designing for a scale you do not have.** Reaching for shards and queues on a problem that fits on one machine. The first lesson called this cosplaying Google, and it is the single most common rookie tell.
- **Drawing before counting.** Skipping the numbers and then being unable to say which box hurts, because you never gave yourself the evidence.
- **Going deep everywhere.** Treating all six boxes as equally interesting, running out of time, and saying nothing that mattered. Depth without choosing where is just slow.
- **Hiding your assumptions.** Designing silently against "obviously a like is public" without ever saying it, so nobody can catch the place where that was wrong.
- **Calling it done at "it works."** Stopping at the happy path and never naming the failure mode. That is the Tacoma Narrows mistake, and it is the most expensive one on this list.

## Your turn: run the loop on your phone

Reading this did almost nothing for you. Running it will do everything, so here is the exercise, and it is small on purpose.

Open your phone, pick one app, and pick *one* feature of it. Not the whole app, one feature: the like, the little "seen" tick under a message, the search box, the unread badge. Then run the five steps in a notebook, by hand:

1. **Clarify.** What does this feature do, in "a user should be able to..." sentences, and what does it have to do *well*? Write down one assumption you are making.
2. **Estimate.** Guess the numbers. Off by a lot is fine. Is it read-heavy or write-heavy?
3. **Sketch.** Draw the happy path small. Every box gets a one-line reason.
4. **Go deep.** Circle the one box that scares you. Say why it is the hard part and not the others.
5. **Find the break.** Walk the path and finish the whole exercise with a single sentence: **"this breaks first when ___."**

That last sentence is the entire skill, compressed. If you can write it honestly about a feature on your phone, you can write it about a system in an interview or a system in production, because it is the same sentence. Do this ten times on ten different features and something quiet happens: the blank page stops existing for you. You will have replaced "what is the answer" with "let me run the loop," which is the only upgrade that actually lasts.

The next lesson turns the vaguest step of all, "guess the numbers," into something you can do quickly and trust: [Back-of-the-Envelope Estimation](/learn/system-design/02-estimation). Because, as we just saw with a single viral post, the numbers are what decide everything else.

## Where to go deeper

You do not need any of these to follow the course, but if you want to see this same idea from other angles, these are worth your time, and all four are free or a cheap classic.

- **[Hello Interview, the Delivery Framework](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery)** (free). The same loop, tuned for the interview clock, with concrete time budgets per step. The cleanest short writeup of the method anywhere.
- **[The System Design Primer](https://github.com/donnemartin/system-design-primer)** (free). Its "how to approach a system design interview question" section is the same skeleton, and the rest of the repo is the best free reference to keep open.
- **[How to Solve It](https://en.wikipedia.org/wiki/How_to_Solve_It)** by George Pólya (a cheap classic, 1945). This is where the whole "have a method instead of staring" idea comes from, written about mathematics, but it is the grandparent of every framework in this lesson: understand the problem, make a plan, carry it out, look back.
- **[The Checklist Manifesto](https://en.wikipedia.org/wiki/The_Checklist_Manifesto)** by Atul Gawande (book). The argument, from surgery and aviation, that a dumb repeatable process reliably beats a brilliant improviser. That is the case for this whole lesson, made in a different field.
