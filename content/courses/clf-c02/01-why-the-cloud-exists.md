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

## Why Amazon built it

In the early 2000s, Amazon.com had a problem that had nothing to do with selling books. Every team that wanted to build a new feature first spent months building the same plumbing: servers, storage, databases, networks. The work was slow, hard and identical across teams, and none of it made Amazon better for its customers. Amazon called it **undifferentiated heavy lifting**: work every company has to do that makes no company different.

The fix was to build that plumbing once, as simple services any program could use over the internet, and then to sell the same services to everyone else. Amazon S3, for storing files, launched in March 2006. Amazon EC2, for renting virtual servers, followed in August 2006. Most of what you will learn in this guide grew out of those two ideas: storage you don't manage, and computers you rent instead of buy.

You may have heard that AWS began as Amazon renting out spare servers it only needed for the holiday rush. Amazon's CTO, Werner Vogels, has called that a myth: AWS was built as its own product from the start, and within months it needed far more capacity than Amazon.com had spare.

> [!NOTE]
> The exam never asks for dates. It does ask about the idea behind them: AWS takes on the heavy lifting so you can spend your effort on what makes your business different. That idea returns below as one of the six advantages.
