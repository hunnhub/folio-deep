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

## Paying only for what you need

Moving to AWS removes everything below the waterline. What remains is the bill, and two habits keep it small: run each resource at the right size, and run it only while it is needed.

An **instance** is one virtual server on Amazon EC2. Instances come in sizes, each with a set amount of processor and memory, and a bigger size costs more per hour. **Rightsizing** is AWS's name for "matching instance types and sizes to your workload performance and capacity requirements at the lowest possible cost".

Companies moving from their own data centers often copy their old server sizes, and those were bought for the peak with years of growth on top. The result is instances that sit mostly idle.

![Rightsizing one instance. Before: 8 CPUs and 32 GB of memory, with the CPU never above 18% and memory never above 30%, for about $280 a month. After resizing to half the size, 4 CPUs and 16 GB: the CPU peaks at 36% and memory at 60%, for about $140 a month.](/learn/clf-c02/04-rightsizing.svg)

The instance on the left never used more than 18% of its processor in a month. Half the size still leaves room at the busiest hour, and halves the bill. On premises the same discovery saves nothing, because the big server is already bought. On AWS you stop the instance, pick a smaller size and start it again, a change of minutes, and the lower price applies from then on. It works the other way too: an instance too small for its work moves up a size.

Rightsizing is never finished, because workloads change. **AWS Compute Optimizer** does the watching: it studies how your instances are actually used and recommends sizes, marking each one as over-provisioned, under-provisioned or optimized. AWS Cost Explorer, covered in lesson 34, makes similar recommendations.

The second habit is to stop paying for hours nobody uses. People forget to switch things off; schedules don't.

![One test environment over one week. Always on, it is billed for all 168 hours although it is used only in weekday office hours. Scheduled to switch off at night and at weekends, it is billed for 60 hours, about 36% of the week, for the same use.](/learn/clf-c02/04-office-hours.svg)

A test environment that runs all week is billed for 168 hours. Switched off automatically outside office hours, 8:00 to 20:00 on weekdays, it is billed for 60: about 36% of the cost for exactly the same testing. On premises the same switch saves almost nothing, since the server is bought and the room is cooled either way.

Automation saves money in more places than a schedule:

- **Infrastructure as code.** With AWS CloudFormation you describe servers, networks and databases in a template file, and AWS builds them the same way every time. A whole environment can be created for a test and deleted afterwards, so nothing forgotten keeps running. Lesson 09 covers it.
- **Fewer mistakes.** A template repeats the same steps exactly. Manual setups drift, and every outage and every hour spent fixing one costs money.
- **Scaling.** AWS Auto Scaling adds capacity when demand rises and removes it when demand falls, so the bill follows traffic without anyone watching. Lesson 19 covers the service.
- **Managed services.** In a managed service AWS runs the routine operations. With Amazon RDS, for example, AWS sets up the database, patches it and takes backups, work your staff would otherwise do by hand. That is the staff line in the TCO table getting smaller.

> [!WARNING]
> Rightsize before you commit. A discount for committing to an instance for years is a discount on whatever size you commit to, so committing to an oversized instance locks the waste in.

## How the exam asks it

Questions on cloud economics describe a cost problem and ask which idea, option or service fits. Read the stem for these phrases:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "pay only for what is used", "costs that follow usage", "no upfront investment" | Variable expense: trade fixed expense for variable expense | Economies of scale, which is about lower unit prices |
| "power, cooling, floor space, hardware refresh, data center staff" | On-premises costs that belong in a TCO comparison | Putting AWS charges, such as data transfer, on the on-premises side |
| "compare the full cost of our data center with AWS", "business case" | Total cost of ownership; Migration Evaluator builds the business case | Comparing the server quote with the AWS bill |
| "already owns licenses", "reuse existing licenses" | Bring your own license (BYOL) | License included, which pays for the license again |
| "no licenses to buy or track", "license cost in the hourly price" | License included | BYOL, which needs licenses you own |
| "low CPU utilization", "oversized", "match the instance to the workload" | Rightsizing; Compute Optimizer recommends sizes | Auto Scaling, which changes the number of instances, not their size |
| "repeatable", "fewer manual errors", "switch off outside business hours" | Automation: templates such as CloudFormation, and schedules | Buying a bigger instance |
| "lower prices because AWS is so large" | Economies of scale | Variable expense, which is about when you pay |

Here is the TCO question in its most common form. One option is the trap from the table.

```exam-question
{
  "task": "1.4",
  "stem": "A finance manager compares the purchase price of 20 new servers with an estimate of the AWS bill for running the same workload for five years, and concludes that buying the servers is cheaper. What is the main flaw in this comparison?",
  "cues": ["purchase price", "concludes that buying the servers is cheaper"],
  "options": [
    { "text": "It should compare AWS's prices with other cloud providers' prices instead.", "why": "Comparing providers answers a different question. The flaw is in what was counted on the on-premises side." },
    { "text": "It leaves out on-premises costs such as power, cooling, space, repairs and staff, which AWS's prices already include.", "correct": true, "why": "A fair comparison uses the total cost of ownership. The server price is only the tip, while the AWS bill already covers the power, buildings and hardware work." },
    { "text": "It should add the cost of building AWS's data centers to the AWS estimate.", "why": "AWS pays for its own data centers and builds that into its prices. Adding it again would count it twice." },
    { "text": "It should use the value of the servers after depreciation.", "why": "Depreciation only spreads the purchase price over the years in the accounts. It still leaves out every running cost." }
  ],
  "rule": "Compare the AWS bill with the total cost of ownership on premises, never with the price of the servers alone."
}
```

Licensing questions hang on one detail in the stem: whether the company already owns licenses.

```exam-question
{
  "task": "1.4",
  "stem": "A company runs Microsoft SQL Server in its data center and owns licenses that its vendor terms allow it to use on AWS. It is moving the database to Amazon EC2 and wants to avoid paying for SQL Server licenses twice. Which approach should it choose?",
  "cues": ["owns licenses", "avoid paying for SQL Server licenses twice"],
  "options": [
    { "text": "License-included Amazon EC2 instances", "why": "The hourly price would include a new SQL Server license, so the company would pay again for software it already owns." },
    { "text": "Reserved Instances for the database servers", "why": "That is a discount on compute for steady use. It does not change who pays for the SQL Server license." },
    { "text": "AWS License Manager, to obtain the licenses from AWS at no charge", "why": "License Manager tracks how many licenses are in use against how many you own. It does not hand out licenses." },
    { "text": "Bring your own license (BYOL)", "correct": true, "why": "BYOL reuses the licenses the company already owns, so AWS charges only for the infrastructure." }
  ],
  "rule": "Owns licenses that may move: BYOL. No licenses, or no wish to manage them: license included."
}
```

## Key takeaways

- Running your own data center means capital expense on hardware plus operating costs that are mostly fixed; AWS turns both into a variable expense that follows use.
- The server price is a small part of on-premises cost: power, cooling, space, network gear, licenses, hardware refresh, repairs, idle capacity and staff make up the rest.
- Total cost of ownership compares everything it costs to own and run IT yourself with everything the same work costs on AWS, including the move, and Migration Evaluator builds that business case at no charge.
- Bring your own license reuses licenses the company already owns; license included rents the license inside the hourly price.
- Rightsizing matches instance size to real use, takes minutes on AWS, and AWS Compute Optimizer recommends the sizes.
- Automation cuts cost by switching off what nobody uses, scaling with demand, and saving staff time and mistakes through templates and managed services.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.4",
  "stem": "AWS Compute Optimizer reports that a company's Amazon EC2 instance has not used more than 15% of its CPU or 25% of its memory in the past month. The application performs well. What should the company do to lower the cost of this instance?",
  "cues": ["not used more than 15% of its CPU", "lower the cost"],
  "options": [
    { "text": "Put the instance in an Auto Scaling group so more instances are added at busy times.", "why": "Auto Scaling changes how many instances run. The problem here is that one instance is far bigger than its work." },
    { "text": "Commit to the current instance size for three years to get a discount.", "why": "A discount on an oversized instance locks the waste in for years. Rightsize first, then consider commitments (lesson 32)." },
    { "text": "Change the instance to a smaller size that still covers its busiest hour.", "correct": true, "why": "This is rightsizing: matching the size to real use. On AWS it takes minutes, and the lower price applies from then on." },
    { "text": "Move the application to a larger instance to leave room for growth.", "why": "The instance is already mostly idle. A larger size raises the bill for capacity nobody uses." }
  ],
  "rule": "A mostly idle instance gets rightsized down. Auto Scaling changes the number of instances; rightsizing changes their size."
}
```

```exam-question
{
  "task": "1.4",
  "stem": "A company builds each test environment by hand, which takes two days and often produces settings that differ from production. The test servers then run all week, including nights and weekends. Which benefits will the company gain by automating its environments on AWS?",
  "cues": ["by hand", "including nights and weekends"],
  "options": [
    { "text": "Environments built from templates come out the same every time, so fewer setup errors reach production.", "correct": true, "why": "Infrastructure as code, such as AWS CloudFormation, repeats the same steps exactly and removes the drift of manual setups." },
    { "text": "AWS becomes responsible for testing the company's application.", "why": "Testing your own application stays your job. Automation builds the environment; it does not test the code." },
    { "text": "The test servers no longer need software licenses.", "why": "Licensed software needs a license wherever it runs, whether included in the price or brought along." },
    { "text": "Test servers can start and stop on a schedule, so nights and weekends are no longer billed.", "correct": true, "why": "With pay-as-you-go pricing, hours a server is off cost nothing. Weekday office hours are about a third of the week." },
    { "text": "The company's AWS bill becomes the same fixed amount every month.", "why": "Automation makes the bill follow use more closely. A fixed monthly cost is the on-premises pattern." }
  ],
  "rule": "Automation saves twice: fewer manual errors, and resources that switch off when nobody needs them."
}
```

```exam-question
{
  "task": "1.4",
  "stem": "A company's finance team wants infrastructure costs that go down in months when its app has fewer users, and it does not want to spend a large sum on hardware before launch. Which statement describes how AWS meets both needs?",
  "cues": ["go down in months when its app has fewer users", "large sum on hardware before launch"],
  "options": [
    { "text": "AWS's size lets it buy hardware cheaply, so the company pays less when it buys servers.", "why": "That describes economies of scale, which lowers unit prices. It neither removes the upfront purchase nor makes costs follow use." },
    { "text": "The company pays an operating expense that varies with use, instead of a capital expense up front.", "correct": true, "why": "Pay-as-you-go turns an upfront capital expense into a variable operating expense: nothing before launch, less in quiet months." },
    { "text": "The company signs a fixed monthly contract with AWS sized for its busiest month.", "why": "A fixed amount sized for the peak is the on-premises pattern again. AWS needs no contract to start." },
    { "text": "The company buys servers from AWS and depreciates them over three years.", "why": "Buying and depreciating hardware is capital expense, the thing the team wants to avoid. On AWS you rent resources by use." }
  ],
  "rule": "Nothing up front plus a bill that follows use is variable expense. Lower unit prices are economies of scale."
}
```
