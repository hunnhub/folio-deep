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

## The capacity guess, in one picture

Before the cloud, every launch began with one question: how many servers do we buy? The lab below is a year in the life of an online shop. Each column is a month, and its height is how many servers the shop needs that month. November and December are the holiday rush.

Try each strategy and watch three things: the striped part (servers paid for but never used), the dashed part (customers the shop couldn't serve), and the bill.

```capacity-lab
{
  "title": "A year of servers for an online shop",
  "intro": "Each column is one month: how many servers the shop needs. Illustrative prices: an owned server costs $100 a month all in, a rented one $130.",
  "unit": "servers",
  "period": "month",
  "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "demand": [30, 26, 28, 30, 32, 30, 28, 30, 34, 40, 88, 100],
  "cost": { "own": 100, "rent": 130, "currency": "$" },
  "strategies": [
    {
      "label": "Buy for the peak",
      "capacity": "peak",
      "note": "You bought 100 servers so December never breaks. For ten months most of them do nothing, and you paid for all of them before the year began."
    },
    {
      "label": "Buy for the average",
      "capacity": "average",
      "note": "Fewer than half the servers and less than half the bill. But in November and December, the weeks that earn the most, the shop turns customers away."
    },
    {
      "label": "Rent what you use",
      "capacity": "follow",
      "headroom": 10,
      "note": "Capacity follows demand with 10% to spare. Each rented server costs 30% more than an owned one, yet the year costs far less than buying for the peak, and nobody is turned away."
    }
  ]
}
```

Buying for the peak never fails a customer, but 59% of what you paid for sits idle, and the whole $120,000 was spent before the first sale. Buying for the average looks cheapest at $50,400, until you notice it turned away 21% of the year's demand, all of it in the two months that matter most. Renting cost $71,240 with almost nothing wasted and nobody turned away.

Notice what happened to the price. Owning was the cheaper way to get *a server*. Renting was the cheaper way to get *the servers you needed*. That is the whole economic case for the cloud: on premises you pay for your guess, in the cloud you pay for what actually happened. The prices here are invented to keep the arithmetic simple, but the shape is real, and it sits behind most exam questions about cost.

Two terms come out of this picture. A server bought up front is a **capital expense** (CapEx): a large, fixed payment for something you own. Renting is an **operating expense** (OpEx): paid as you go, and it rises and falls with use. And capacity that grows and shrinks with demand, as in the third strategy, is called **elastic**. Lesson 03 is about elasticity, and lesson 04 about the money.
