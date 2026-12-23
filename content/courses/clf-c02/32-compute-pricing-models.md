---
title: "Paying for compute"
description: "How to match a workload to On-Demand, Spot, Reserved Instances, Savings Plans, Dedicated Hosts, Dedicated Instances or Capacity Reservations, and what happens to a commitment when plans change."
section: "Billing, Pricing and Support"
order: 32
---

The Harbor Post is a daily newspaper in a port city. Its website runs on Amazon EC2. Eight servers have been on day and night for three years. Then a new finance manager opens the AWS bill and asks: "We rent these eight servers all year, every year. Why do we pay the price for people who might leave tomorrow?"

She has a point. It is like living in a hotel for three years at the nightly rate. Somebody who is going to stay should sign a lease. But the paper has other work too, and a lease would be wrong for most of it. AWS rents out the same servers in several ways, and the exam asks which way fits which work.

> [!IDEA]
> The shape of the work decides how to pay. Commit to what never stops, use Spot for what may be interrupted, and pay On-Demand for the rest. Dedicated hardware and reserved capacity answer a rule or a deadline, not a high bill.

## The shape of the work comes first

Now and then a story goes viral, and eight servers aren't enough for a few hours. An archive project turns 120 years of printed pages into searchable text, and nobody minds whether that takes three weeks or five. On election night, the results page must have its servers, whatever happens. The program that lays out the printed pages has a license that counts processor cores. And the paper's printing house prints pay slips for the city, under a contract that forbids sharing hardware with other companies.

![Six shapes of work and the way to buy compute for each. Steady work all year: Savings Plans or Reserved Instances. Unpredictable or short work: On-Demand. Work that can stop and continue: Spot Instances. Work that must have room in one zone: a Capacity Reservation. Software whose license counts cores: a Dedicated Host. A rule against shared hardware: Dedicated Instances.](/learn/clf-c02/32-workload-to-option.svg)

Each row in the picture is one of these jobs. The upper three are about paying for the hours a server runs. The lower three ask for something special from the hardware, and there a lower price isn't the point.

**On-Demand** is the normal price. You pay for the time an instance runs and stop whenever you like. There is nothing to sign and nothing to pay up front. It suits work you can't predict, like the viral story, and short work, like a photo contest that runs for four months. It is also the safe start for a new application, because nobody knows yet how many servers it will need.

**Spot Instances** are servers that AWS has spare at the moment. They work like any other instance and cost up to 90% less, at a price that AWS sets. (Older study material still talks about bidding.) The catch is that AWS can take them back when it needs them. You get a warning two minutes before, and then the instance is stopped or deleted.

For the archive project, that is fine. Every scanned page is a small job in an Amazon SQS queue, as in [lesson 28](/learn/clf-c02/28-application-integration). If a server disappears in the middle of a page, that page goes back into the queue and another server picks it up. The paper loses a few minutes of work and saves most of the cost.

> [!WARNING]
> The question for Spot is not "is this work important?" but "what happens if it stops in two minutes?" Tests, image conversion and data analysis can usually start again. A database, a payment or the results page on election night can't.

## A promise in return for a lower price

Back to the finance manager's question. Here is one week of the website, with one viral story in it.

![One week of the newspaper website. Eight servers run at every hour of every day. Above them, more servers come and go: up to twelve on normal days, and twenty on Thursday when a story goes viral. The eight that never stop are worth a commitment. Everything above them is paid On-Demand.](/learn/clf-c02/32-commit-to-the-floor.svg)

Traffic goes up and down, but at least eight servers are always running. That floor is what a commitment is for. The paper promises AWS one or three years of steady use and gets a lower price in return. The servers above the floor stay On-Demand, because most of the week they don't exist. Committing to twenty would mean paying for a row of empty servers nearly all the time.

Say one server costs $0.10 an hour On-Demand. Eight of them, all year, cost about $7,000. With a commitment that takes 30% off, it is about $4,900.

There are two ways to commit, and they differ in **what you promise**.

| | Reserved Instances | Savings Plans |
| --- | --- | --- |
| You commit to | A certain kind of instance: its type, operating system and Region | An amount of money per hour |
| The paper would say | "Eight m7g.large servers with Linux in Frankfurt" | "$0.56 an hour" |
| The discount goes to | EC2 instances that match | Everything you run that the plan covers |

A **Reserved Instance** has a misleading name, because it isn't a server. It is a discount that waits on your bill. Whenever an instance runs that matches it, that instance is billed at the lower price.

A **Savings Plan** looks at money, not at machines. The $0.56 is eight servers at the discounted price of $0.07 each. Usage up to that amount is billed at the plan's lower prices, and usage above it at On-Demand prices. AWS now recommends Savings Plans, because they are more flexible, but the exam asks about both.

Either way, a promise is a promise. If the paper ever needs only six servers, it still pays for eight.

Both can last **one or three years**, and both can be paid in three ways: **All Upfront**, **Partial Upfront** or **No Upfront**, which means month by month. The more you promise, the lower the price. Three years beat one year, and paying early beats paying monthly. When the term is over, the servers keep running, at On-Demand prices again.

Savings Plans come in four kinds, which differ in what they cover.

| Savings Plan | What it covers | Discount up to |
| --- | --- | --- |
| **Compute** | EC2 in any family, size, operating system and Region, and also AWS Fargate and AWS Lambda | 66% |
| **EC2 Instance** | One instance family in one Region, in any size and operating system | 72% |
| **SageMaker AI** | Amazon SageMaker AI instances | 64% |
| **Database** | Amazon RDS, Aurora, DynamoDB and other database services | 35% |

Know the first two well. The paper wants to move half of its website into containers on Fargate next year. A Compute Savings Plan would follow it there. An EC2 Instance Savings Plan would not, but it is cheaper for as long as the servers stay in one family and one Region. More freedom, smaller discount: that trade is behind most of these choices.

> [!NOTE]
> The percentages are AWS's maximums at the time of writing, and the exam doesn't ask for them. Database Savings Plans, new since December 2025, are an exception to the terms above: one year only, with no upfront payment.

> [!TIP]
> Rightsize first, then commit. [Lesson 04](/learn/clf-c02/04-cloud-economics) showed a server twice as big as it needed to be. A discount on such a server locks the waste in for years.

## How far a Reserved Instance bends

Three years is a long time. Suppose the paper had bought eight Reserved Instances for its website, and then its plans changed.

| What changes | What helps |
| --- | --- |
| Another Availability Zone | A regional Reserved Instance follows by itself |
| Another size in the same family | A regional one follows by itself |
| Another family or operating system | A Convertible one can be exchanged |
| The servers aren't needed anymore | A Standard one can be sold |

So a lot depends on two choices you make when you buy.

**Standard or Convertible.** A **Standard** Reserved Instance has the bigger discount. You can't exchange it, but you can sell it to another customer on the Reserved Instance Marketplace from [lesson 12](/learn/clf-c02/12-root-mfa-and-identity-center). A **Convertible** one has a smaller discount and can't be sold. In return you can exchange it for one of equal or greater value with a different family or operating system. Neither kind can move to another Region.

**Regional or zonal.** A **regional** one gives its discount in every Availability Zone of the Region. For Linux on normal shared hardware it also has **instance size flexibility**: one reservation for an m7g.xlarge covers two m7g.large, because an xlarge is twice as big. A **zonal** one is tied to one zone and one size. In return, AWS keeps that capacity free for you there. The price is the same.

A discount can also move between accounts. The paper has several of them in one organization ([lesson 15](/learn/clf-c02/15-logging-auditing-governance)). The website's account owns the eight reservations, but after a redesign it needs only six servers. The app's account runs two servers of the same kind in the same Region, so the two unused discounts go there by themselves.

This works because AWS bills an organization as if it were one big account. The discount from a Reserved Instance or a Savings Plan goes first to the account that bought it, and what is left goes to the others.

The management account can **turn this sharing off**, for single accounts or for all of them. Then each department keeps what it paid for, but some of it can go to waste. Here, two paid reservations would apply to nothing, while the app pays On-Demand. Lesson 34 shows the shared bill itself.

## Hardware of your own, or capacity held for you

Of the last three jobs, two are about who else is on the machine.

![Three physical servers. By default, your instances share a server with instances of other customers. With Dedicated Instances, only your account runs on the server, but you cannot see its processors, and you pay per instance. With a Dedicated Host, the whole server is yours, you can see its sockets and cores, and you pay for the server.](/learn/clf-c02/32-who-shares-the-server.svg)

Normally, instances of many customers share a physical server, kept apart by the virtualization layer. For most work that is fine. For the pay slips it isn't, because the contract forbids it. **Dedicated Instances** run on hardware that only your account uses. You can't see which server that is, and after a stop and a start it may be another one. You pay per instance, plus an hourly fee for the Region. For a rule that only says "not shared", that is enough.

The layout program needs more. Its license, bought years ago, counts the processor cores of the machine it runs on. Other licenses count **sockets**, the places on the board where processors sit. Somebody has to be able to count them. A **Dedicated Host** is a whole physical server for you, with its sockets and cores in plain view. You decide which instances run on it, and you pay for the server, however many that is. [Lesson 04](/learn/clf-c02/04-cloud-economics) called this bringing your own license, and it is the typical reason to choose a Dedicated Host.

Election night is another kind of worry. On-Demand doesn't guarantee that a server is there when you ask. If AWS has no free capacity of that type in the zone, the launch fails. A **Capacity Reservation** holds a number of instances of one type free for you in one Availability Zone. The results page needs twenty, ten in each of two zones. So the paper makes two reservations on Saturday and cancels them on Monday. It pays the On-Demand price for all twenty from the moment it reserves them, whether they run or not.

"Reserved Instance" and "Capacity Reservation" sound alike, and the exam uses that.

| | Holds capacity | Lowers the price | Commitment |
| --- | --- | --- | --- |
| Capacity Reservation | Yes, in one zone | No | None needed |
| Zonal Reserved Instance | Yes, in one zone | Yes | 1 or 3 years |
| Regional Reserved Instance | No | Yes | 1 or 3 years |
| Savings Plan | No | Yes | 1 or 3 years |

They can be combined: a Capacity Reservation for the certainty, and a Savings Plan or a regional Reserved Instance for the price.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "unpredictable", "short-term", "can't be interrupted" | On-Demand | Reserved Instances, which outlast the project |
| "can be interrupted", "fault-tolerant", "flexible start time" | Spot Instances | On-Demand, which costs more |
| "steady state", "for three years" | Reserved Instances or Savings Plans | Spot, which is cheaper but may stop |
| "any family or Region", "EC2, Fargate and Lambda" | Compute Savings Plan | EC2 Instance Savings Plan |
| "change the instance family during the term" | Convertible Reserved Instance | Standard Reserved Instance |
| "per-socket or per-core license" | Dedicated Host | Dedicated Instances |
| "hardware not shared with other customers" | Dedicated Instances | A separate VPC, which isolates only the network |
| "make sure capacity is available", "for an event" | Capacity Reservation | Regional Reserved Instance |

Most questions hold two facts: how long the work lasts, and whether it may stop. Find both before you look at the options, because each one usually removes an answer.

```exam-question
{
  "task": "4.1",
  "stem": "A university will hold a one-time online entrance exam over six weeks. The number of students per day is hard to predict, and a running exam session must not be interrupted. Which purchasing option for its Amazon EC2 instances is the MOST cost-effective?",
  "cues": ["one-time", "six weeks", "must not be interrupted"],
  "options": [
    { "text": "Spot Instances", "why": "They have the lowest price, but AWS can take them back with two minutes of warning. Students would lose a running exam." },
    { "text": "Standard Reserved Instances for one year with No Upfront payment", "why": "No Upfront only means paying month by month. The university would still owe all twelve months for six weeks of use." },
    { "text": "On-Demand Instances", "correct": true, "why": "The university pays only for the hours it uses in those six weeks, nobody interrupts the servers, and it can add more on busy days." },
    { "text": "A Compute Savings Plan for three years", "why": "It has a good hourly price, but the promise to spend lasts for three years and the need ends after six weeks." }
  ],
  "rule": "Short work that must not stop: On-Demand. Every commitment lasts at least a year."
}
```

The next one is about two plans that differ only in what they cover.

```exam-question
{
  "task": "4.1",
  "stem": "A company has run its order system on Amazon EC2 at a steady level for years. Over the next year it will move parts of the system to AWS Fargate and AWS Lambda. It can commit to a steady hourly spend for three years. Which option keeps the discount during and after the move?",
  "cues": ["AWS Fargate and AWS Lambda", "commit to a steady hourly spend"],
  "options": [
    { "text": "An EC2 Instance Savings Plan", "why": "It covers one EC2 instance family in one Region. Every part that moves to Fargate or Lambda would leave the discount behind." },
    { "text": "A Compute Savings Plan", "correct": true, "why": "It covers EC2, Fargate and Lambda, so the same hourly commitment keeps paying off while the work moves from one to the other." },
    { "text": "Convertible Reserved Instances", "why": "They can be exchanged for other EC2 instance types, but no exchange turns them into a discount on Fargate or Lambda." },
    { "text": "On-Demand Capacity Reservations", "why": "They hold EC2 capacity in one Availability Zone. They give no discount and have nothing to do with Fargate or Lambda." }
  ],
  "rule": "Commitment across EC2, Fargate and Lambda: Compute Savings Plan. One EC2 family in one Region: EC2 Instance Savings Plan."
}
```

## Key takeaways

- On-Demand fits short or unpredictable work; Spot has the biggest discount and fits work that can stop with two minutes of warning.
- Reserved Instances commit you to a kind of instance and Savings Plans to an amount per hour, for one or three years.
- A Compute Savings Plan covers EC2 everywhere plus Fargate and Lambda; an EC2 Instance Savings Plan covers one family in one Region at a lower price.
- Convertible Reserved Instances can be exchanged and Standard ones can be sold; regional ones follow you across zones and sizes, and only zonal ones hold capacity.
- In an organization, unused discounts go to the other accounts, unless the management account turns sharing off.
- Dedicated Instances keep other customers off the hardware, a Dedicated Host also shows its sockets and cores, and a Capacity Reservation holds capacity without a discount.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "4.1",
  "stem": "An engineering company is moving a simulation program to AWS. It wants to keep using the licenses it already owns, and the vendor counts them by the physical cores of the server. The company must be able to show the vendor how many cores the program can use. Which option meets these requirements?",
  "cues": ["licenses it already owns", "physical cores of the server"],
  "options": [
    { "text": "Dedicated Instances", "why": "They keep other customers off the hardware, but the company can't see the server's cores, so it has nothing to show the vendor." },
    { "text": "Standard Reserved Instances", "why": "They lower the price of matching instances. The instances still run on servers whose cores the company can't see." },
    { "text": "On-Demand Capacity Reservations", "why": "They make sure that instances can start. They say nothing about the physical server underneath." },
    { "text": "A Dedicated Host", "correct": true, "why": "The company gets a whole physical server, sees its sockets and cores, and decides what runs on it. That is what licenses bound to hardware need." }
  ],
  "rule": "A license tied to sockets or cores: Dedicated Host. Only \"not shared with others\": Dedicated Instances."
}
```

```exam-question
{
  "task": "4.1",
  "stem": "A television station needs 60 Amazon EC2 instances in one Availability Zone for the live final of a talent show on Sunday evening. The station must be certain that all 60 can start. It will not need them again. What should it use?",
  "cues": ["must be certain that all 60 can start", "will not need them again"],
  "options": [
    { "text": "An On-Demand Capacity Reservation", "correct": true, "why": "It holds the 60 instances in that zone, and the station can cancel it after the show. It pays the On-Demand price for as long as the reservation exists." },
    { "text": "Regional Reserved Instances", "why": "A regional reservation is only a discount and holds no capacity. It would also run for at least a year after the show." },
    { "text": "Spot Instances", "why": "Spot depends on what is spare at that moment. The instances might not start, or might be taken back during the show." },
    { "text": "An EC2 Instance Savings Plan", "why": "A Savings Plan lowers the price in return for a commitment of one or three years. It doesn't make sure that anything can start." }
  ],
  "rule": "Certain capacity for a short time: Capacity Reservation. A discount for years: Reserved Instances or Savings Plans."
}
```

```exam-question
{
  "task": "4.1",
  "stem": "A company with many accounts in AWS Organizations bought Reserved Instances in its research account. The finance team sees that other departments also benefit from the discount. It wants only the research account to receive it. What should the company do?",
  "cues": ["other departments also benefit", "only the research account"],
  "options": [
    { "text": "Exchange the reservations for Convertible Reserved Instances", "why": "Standard ones can't be exchanged, and Convertible ones are shared across the organization in the same way." },
    { "text": "Change the reservations from regional to zonal scope", "why": "That ties the discount to one Availability Zone. Matching instances of other departments in that zone would still receive it." },
    { "text": "Turn off discount sharing in the management account's billing preferences", "correct": true, "why": "Sharing is on by default. The management account can turn it off, and then the discount stays in the account that bought it." },
    { "text": "Attach a service control policy to the other accounts", "why": "An SCP limits which actions an account may take. It has no influence on how discounts are applied to the bill." }
  ],
  "rule": "Reserved Instance and Savings Plans discounts are shared across an organization by default. The management account can turn that off."
}
```
