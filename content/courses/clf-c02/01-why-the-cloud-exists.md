---
title: "Why the cloud exists"
description: "What AWS means by cloud computing, the capacity problem it was built to solve, and the six advantages the exam asks about by name."
section: "Cloud Concepts"
order: 1
---

Picture an online shop in 2005. Before it can sell anything, it needs servers. It orders them, waits weeks for delivery, installs them in a rented room with enough power and cooling, and hires people to keep them running. And it has to decide how many to buy before it knows how many customers will come.

Buy too few, and the site falls over on the busiest day of the year. Buy too many, and the extra machines sit idle for eleven months, already paid for. Every company that ran software had this problem, and almost all of them solved it the same expensive way. The cloud exists to make that guess unnecessary.

> [!IDEA]
> The cloud turns servers from something you buy in advance into something you rent by the second, so you pay for what you actually used instead of what you guessed.

## What "cloud computing" means

AWS defines cloud computing in one sentence, and the exam reuses its phrases. Each phrase replaces something a company used to do itself. Read the sentence, then each card.

```definition
{
  "term": "Cloud computing",
  "by": "AWS's definition",
  "sentence": "Cloud computing is the on-demand delivery of IT resources over the internet with pay-as-you-go pricing.",
  "parts": [
    {
      "phrase": "on-demand",
      "means": "You get a resource the moment you ask for it, usually within minutes, and hand it back when you are done.",
      "contrast": "Ordering servers and waiting weeks for them to be delivered and installed."
    },
    {
      "phrase": "IT resources",
      "means": "Servers, storage, databases and networking, plus ready-made services built on them, such as speech recognition or sending email.",
      "contrast": "Buying, installing and maintaining every machine yourself."
    },
    {
      "phrase": "over the internet",
      "means": "The resources run in AWS's data centers. You reach and control them through a website, a command line or code.",
      "contrast": "Hardware in a building you rent, power, cool and guard yourself."
    },
    {
      "phrase": "pay-as-you-go pricing",
      "means": "You pay for what you use, often by the second or the hour, with no long-term contract required.",
      "contrast": "Paying for years of capacity up front, whether you use it or not."
    }
  ],
  "contrastLabel": "Instead of, on premises"
}
```

Running your own hardware in your own building, or in space you rent in someone else's data center, is called **on premises**, usually shortened to on-prem. A **data center** is simply a building full of servers, with the power, cooling, network and security they need. Whenever the exam compares the cloud with something, it compares it with on premises.
