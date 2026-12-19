---
title: "Regions, Availability Zones and edge locations"
description: "How Regions, Availability Zones, data centers and edge locations fit together, why several zones give high availability, when to use more than one Region, how to choose one, and where Local Zones and Outposts fit."
section: "How AWS Is Built"
order: 8
---

A concert ticket startup in Munich is ready to move its app to AWS. Before it can launch a single server, the AWS console asks one question: which Region? The founders have three worries, and that question touches all of them. A contract with their biggest partner says customer data must stay in Germany. The app must not go down on the morning a big tour goes on sale, even if a building loses power. And next year they want to sell festival tickets in Australia, where pages served from Europe feel slow.

Each worry is answered by a different layer of AWS's global infrastructure. The Region decides where the data lives. The Availability Zones inside it keep the app running when a building fails. Edge locations, and perhaps a second Region, bring the app closer to fans on the other side of the world. The exam asks about every layer, and most of its traps offer the right idea at the wrong layer.

> [!IDEA]
> The Region decides where your data lives, several Availability Zones inside it give you high availability, and edge locations or a second Region are for users far away or for surviving the loss of a whole Region.

## How the pieces nest

Start at the bottom. A **data center** is a building full of servers, as lesson 01 defined it. AWS never asks you to pick one, and it does not publish their addresses. You choose the layers above.

An **Availability Zone** (AZ) is, in AWS's words, one or more discrete data centers with redundant power, networking, and connectivity in an AWS Region. Discrete means separate: a zone's buildings have their own power, cooling and network links. That makes the zone the unit of failure you plan around. In the console a zone appears as its Region's code plus a letter, such as eu-central-1a.

A **Region** is a geographic area, such as Europe (Frankfurt) or US East (Ohio), with at least three Availability Zones that are isolated and physically separate. Regions are isolated from each other too, which AWS says achieves the greatest possible fault tolerance and stability. One consequence surprises every beginner: whatever you create belongs to one Region, and AWS does not copy it to another Region unless you do. Switch the console to a different Region and your servers seem to vanish. They are still where you left them.

An **edge location** is not part of any Region. It is a smaller site in a city, part of a separate network that reaches many more cities than there are Regions. Its job is to be close to users. Amazon CloudFront keeps cached copies of content there, and Amazon Route 53 answers DNS queries there. **DNS** is the internet's phone book: it turns a name like example.com into the address of a server. Edge locations reach the Regions over AWS's own private network, the AWS backbone.

![How AWS infrastructure nests. On the left, a Region holds three Availability Zones; each zone is one or more data centers, here two, one and three, with its own power, cooling and network. The zones are linked by redundant, low-latency fiber, many kilometers apart but within about 100 kilometers. On the right, outside every Region, edge locations in many cities, where CloudFront caches content and Route 53 answers DNS. Below them, another Region, isolated, holding nothing you did not copy there.](/learn/clf-c02/08-infrastructure-map.svg)

Read the figure from the inside out: data centers inside zones, zones inside a Region, Regions isolated from each other, and edge locations outside every Region, out where the users are.

The nesting also explains why the exam sometimes asks where a service lives. Every AWS resource has one of three scopes:

| Scope | What it means | Examples |
| --- | --- | --- |
| Zonal | Lives in one Availability Zone and fails with it | An Amazon EC2 instance |
| Regional | Lives in one Region; AWS often spreads it across the zones for you | An Amazon S3 bucket, an Amazon DynamoDB table |
| Global | Not tied to any one Region | IAM, Amazon Route 53, Amazon CloudFront |

Most services are Regional, which is why the console asks for a Region before anything else.

## Availability Zones and high availability

Why three zones instead of one very large data center? Because buildings fail. A power line goes down, a construction crew cuts a fiber cable, a cooling system breaks, a river floods. AWS designs the zones of a Region so that one such event cannot take out two of them:

- **Distance.** Zones are a meaningful distance apart, many kilometers, so one fire, flood or storm is unlikely to reach two. AWS keeps them within about 100 km (60 miles) of each other.
- **Nothing shared.** AWS states that common points of failure, like generators and cooling equipment, are not shared across zones, and zones are supplied by different power substations. AWS even deploys its own software updates to the zones of a Region at different times, so a bad update cannot hit them all at once.
- **Fast links.** Zones are joined by redundant, dedicated fiber with high throughput and low latency, fast enough for **synchronous replication**: every write reaches a copy in the other zone before it is confirmed, so the copy is never behind.

This is the exam skill "Availability Zones do not share single points of failure." Lesson 03 called a part whose failure takes the whole system down a single point of failure. A zone is built so that it is never one for its neighbours.

[Lesson 03](/learn/clf-c02/03-availability-elasticity-agility) told high availability, fault tolerance and disaster recovery apart. Here is where each one physically sits:

| What fails | What keeps the app running | Where the copies sit | The word |
| --- | --- | --- | --- |
| One server | Other servers behind a load balancer | The same zone or another | Scaling out |
| A data center or a whole zone | Servers and data in another zone | Two or more zones of one Region | High availability, or fault tolerance with full spare capacity |
| A whole Region | A copy of the workload elsewhere | A second Region | Disaster recovery, business continuity |
| Data deleted or corrupted | A point-in-time backup | Kept apart from the live data, often in a second Region | Disaster recovery |

None of this happens by itself for servers you run. An EC2 instance is launched into one zone, and ten instances in the same zone share that zone's fate as surely as one. High availability comes from choosing at least two zones: Auto Scaling spreads instances across them (lesson 19), and a managed database can keep a standby in a second zone (lesson 23). Some Regional services, such as Amazon S3 and Amazon DynamoDB, keep copies across zones for you.

> [!WARNING]
> "Highly available" on the exam means several Availability Zones. A second Region would also survive a zone failure, but it costs more and adds work, so when a question asks only for high availability, multi-AZ is the answer. Multi-Region answers different questions, which come next.

## Choosing Regions: which one, and how many

Every workload starts in one Region, so the first decision is which. AWS weighs four factors, and their order matters.

![Choosing a Region with four filters, in order. Ten candidate Regions start at the top. Compliance, where the data may be stored, rules six out. Latency, closeness to most users, drops one more. Services, whether every needed service is offered, drops another. Price picks the cheaper of the last two, which becomes your Region.](/learn/clf-c02/08-choosing-a-region.svg)

**Compliance** comes first because it is not negotiable. When a law, a regulator or a contract says data must stay in a country, every Region outside that country is out, however fast or cheap it is. **Data residency** is where data is physically stored; **data sovereignty** is the idea that data is governed by the laws of the country it is in. Either way, the answer is the Region you choose, because data stays in its Region unless you move it.

**Latency** is next. Of the Regions left, pick one close to most of your users, since every request travels there and back.

**Services and features** are third. Not every service, or every feature of a service, is offered in every Region, and new services often start in a few Regions first. AWS publishes a list of services by Region to check against.

**Price** is last. The same resource costs different amounts in different Regions, because land, electricity, fiber and taxes do. Price breaks ties; it never overrides compliance.

For the ticket startup the choice is quick. The contract points to Europe (Frankfurt), a Region in Germany that is also close to its users in Munich, and it offers every service the app needs.

One Region with several zones covers most workloads. The exam guide names four reasons to add more:

```concept-cards
{
  "title": "When to use more than one Region",
  "cards": [
    {
      "tag": "Recover",
      "name": "Disaster recovery",
      "body": "Keep backups or a standby copy of the workload in a second Region, so it can be brought back if the whole primary Region, or the data in it, is lost.",
      "cues": ["entire Region becomes unavailable", "recover in another Region", "regional disaster"],
      "not": "High availability, which several zones in one Region already provide."
    },
    {
      "tag": "Keep serving",
      "name": "Business continuity",
      "body": "Run the workload in two Regions at once, or keep the second one ready to take over, so the business keeps serving customers through a Region-wide outage.",
      "cues": ["continue operating", "minimal interruption", "Region-wide outage"],
      "not": "Multi-AZ, which survives a failed zone but not a failed Region."
    },
    {
      "tag": "Be close",
      "name": "Low latency for end users",
      "body": "Run the application in Regions near users on other continents, so their requests do not cross the world and back.",
      "cues": ["users on another continent", "reduce latency worldwide"],
      "not": "Edge locations, which are enough when the slow part is content that can be cached."
    },
    {
      "tag": "Obey the law",
      "name": "Data sovereignty",
      "body": "When each country you serve requires its data to stay inside it, keep each country's data in a Region in that country.",
      "cues": ["data must remain in each country", "local data laws", "data residency"],
      "not": "Encryption or edge locations, neither of which changes where data is stored."
    }
  ]
}
```

Because Regions are isolated, a second Region is always your choice and your work: you decide what to copy there and how. It also costs more, which is why the exam reaches for it only when one of these four reasons is in the question.
