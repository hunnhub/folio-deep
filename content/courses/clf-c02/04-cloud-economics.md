---
title: "Cloud economics: where the money goes"
description: "Fixed versus variable costs, everything a server costs beyond its price, total cost of ownership, bring your own license versus license included, rightsizing, and how automation cuts the bill."
section: "Cloud Concepts"
order: 4
---

A logistics company needs servers for a new warehouse system. The quote says twenty servers at about $8,000 each, so $160,000, and the finance director approves it expecting that to be roughly the cost. Five years later the system has cost several times that, and nobody overspent. The quote was simply the only part of the cost anyone wrote down.

The rest arrived month after month: electricity, cooling, the room, the network, repair contracts, licenses, and above all the people who kept it running. Cloud economics asks one question: what does it really cost to run IT yourself, and what changes when you rent it from AWS instead?

> [!IDEA]
> A server's price is only the tip of what it costs to own, so compare AWS with the total cost of running your own, then keep the AWS bill low by running only what you need, at the right size, only while you need it.

## Fixed costs and variable costs

[Lesson 01](/learn/clf-c02/01-why-the-cloud-exists) gave you two words for money: a server bought up front is a capital expense, and a service paid as you use it is an operating expense. Accountants add a second pair, and the exam uses both.

Think of owning a car versus taking taxis. The car is bought up front, and its insurance and parking cost the same whether you drive it every day or leave it in the garage. Taxis cost nothing until you ride, and a month with no rides costs nothing at all.

- **Capital expenditure** (CapEx) is money spent up front on something you own and use for years: servers, storage, a data center. The accounts spread that cost over the years of use, which is called **depreciation**.
- **Operating expenditure** (OpEx) is money spent running the business day to day: salaries, electricity, rent, or a cloud bill.
- A **fixed cost** stays the same however much you use. A **variable cost** rises and falls with use.

The pairs answer different questions. CapEx or OpEx says what kind of spending it is: buying an asset, or paying to run. Fixed or variable says how it behaves when use changes. The table puts them together.

| | Your own data center | AWS |
| --- | --- | --- |
| What you spend | CapEx on hardware, plus OpEx on power, space and staff | OpEx: a monthly bill for what you used |
| When you pay | Before the first customer arrives | After you use it, month by month |
| When use halves | Costs stay almost the same: they are mostly fixed | The bill falls with it: it is variable |
| If the project fails | The hardware is already bought | Delete the resources and the charges stop |
| Cash tied up | A large sum, for years | Nothing up front |

Look at the first row again. Running your own data center is not all CapEx: electricity and salaries are operating expenses too. But they are fixed, because a server room draws power and needs its people whether the servers are busy or idle. That is why AWS words the advantage "trade fixed expense for variable expense". Some AWS material still says "trade capital expense for variable expense"; it is the same advantage.

A variable cost only helps if your usage can actually follow demand. In the cloud it can, because capacity is elastic: you add and remove resources within minutes. Lesson 03 explains elasticity; here the point is what it does to the bill.

> [!NOTE]
> Variable does not always mean smaller. A server that runs flat out every hour of the year gains little from paying by the hour, and AWS offers discounts for committing to steady use. Lesson 32 covers those pricing models. The difference is that on AWS a commitment is your choice, not the entry price.
