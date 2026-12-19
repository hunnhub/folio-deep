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
