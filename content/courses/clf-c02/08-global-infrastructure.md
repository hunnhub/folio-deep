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
