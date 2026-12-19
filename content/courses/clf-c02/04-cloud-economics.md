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

## What a server really costs

The warehouse quote showed only the servers. Here is everything else a company pays to keep servers running in its own building.

![An iceberg. Above the waterline, a small tip labelled server price, the number on the quote. Below the waterline, a much larger mass: power, cooling, space and racks, network gear, licenses, hardware refresh, repairs and spares, idle capacity, and the people to run it all. A bracket spanning the whole iceberg is labelled total cost of ownership.](/learn/clf-c02/04-cost-iceberg.svg)

Each item below the waterline is a real bill:

- **Power and cooling.** Servers turn electricity into heat, and the air conditioning that removes the heat runs on electricity too. Both run around the clock.
- **Space and racks.** A room with racks, raised floors and fire suppression, or rented space in someone else's data center, paid for whether the racks are full or empty.
- **Network gear.** Switches, firewalls, cabling and the internet lines into the building.
- **Licenses.** Operating systems, databases and management tools, often priced per server or per processor core.
- **Hardware refresh.** Servers wear out and fall behind, so every few years they are replaced and the purchase starts again.
- **Repairs and spares.** Maintenance contracts, replacement disks and power supplies.
- **Idle capacity.** As lesson 01's capacity lab showed, servers bought for the peak sit idle much of the year, and every cost above is paid for them too.
- **People.** Administrators, network engineers, technicians, and someone on call at 3 a.m. when a disk fails, paid every month the servers exist.

Adding all of it up gives the **total cost of ownership** (TCO): every cost of buying, running and eventually replacing something over its whole life, not only its price. A fair comparison puts the on-premises TCO next to the full cost of the same work on AWS, including the one-time cost of moving. Here is the warehouse system again, with illustrative numbers over five years.

| Five years, for illustration | Own data center | AWS |
| --- | --- | --- |
| Servers, storage and network gear | $220,000 | none bought |
| Pay-as-you-go usage: compute, storage, data transfer | none | $250,000 |
| Power and cooling | $90,000 | in AWS's prices |
| Space and racks | $60,000 | in AWS's prices |
| Repairs, spares and maintenance contracts | $50,000 | in AWS's prices |
| Software licenses | $70,000 | $70,000 |
| Staff time spent on infrastructure | $300,000 | $120,000 |
| Moving to AWS and training, one time | none | $40,000 |
| Total cost of ownership | $790,000 | $480,000 |

Read only the first two rows and AWS looks more expensive: $250,000 of usage against $220,000 of hardware. That is the classic mistake, comparing the cloud bill with the server quote. The AWS bill already contains the power, cooling, space and repairs, because AWS pays for them and builds them into its prices. Compare the totals and the answer reverses.

Staff time does not fall to zero. Someone still designs, secures and runs the application and the AWS account. What disappears is the hardware work: racking servers, swapping disks, planning the next refresh.

Why can AWS's prices absorb all that power, space and hardware? Economies of scale, from lesson 01: AWS buys for hundreds of thousands of customers at once, so it pays less per server and per kilowatt than any single company can, and passes that on as lower prices. Keep it apart from variable cost: scale explains how much each unit costs, variable cost explains when and how you pay for it.

To build this comparison from a company's real servers, AWS offers **Migration Evaluator**, a service at no charge that inventories what runs on premises, measures how busy it is, and produces a business case comparing today's costs with AWS, license options included. Lesson 06 places it among the migration tools.

## Licenses: bring your own, or included

A lot of business software is licensed: Microsoft Windows Server, Microsoft SQL Server, Oracle Database. Moving to AWS does not make those licenses go away, but it gives you two ways to pay for them.

```concept-cards
{
  "title": "Two ways to license software on AWS",
  "cards": [
    {
      "tag": "Reuse",
      "name": "Bring your own license (BYOL)",
      "body": "Use licenses the company already owns, under the software vendor's terms. AWS charges only for the infrastructure, so software already paid for is not bought twice. Some licenses may only move to servers dedicated to you.",
      "cues": ["already owns licenses", "existing licenses", "reuse licenses"],
      "not": "License included, where the license is rented with the instance and the company owns nothing."
    },
    {
      "tag": "Rent",
      "name": "License included",
      "body": "The license cost is built into the hourly price of the Amazon EC2 instance or Amazon RDS database. There is nothing to buy or track, and when the instance stops, the license charge stops with it.",
      "cues": ["no existing licenses", "no licenses to manage", "license in the hourly price"],
      "not": "BYOL, which only saves money when the company already holds licenses it is allowed to move."
    }
  ]
}
```

The choice turns on one question: does the company already own licenses it is allowed to bring? If it does, BYOL avoids paying twice for the same software. If it does not, or the workload is short-lived or changes size often, license included is simpler and needs no upfront purchase.

The vendor's terms decide what can move. Some licenses may run only on a **Dedicated Host**, a physical EC2 server reserved for one customer; lesson 32 compares the dedicated options. To stay within the terms, **AWS License Manager** tracks how many licenses are in use against how many the company owns, and can block launches that would go over the limit.
