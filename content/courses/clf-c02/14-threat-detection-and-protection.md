---
title: "Threat detection and protection"
description: "Eight AWS security services and the one job of each: Shield, WAF and Firewall Manager at the front door, GuardDuty, Detective, Inspector and Macie inside your account, and Security Hub to see every finding."
section: "Security and Compliance"
order: 14
---

A food delivery startup has a bad Monday. At nine its website crawls, because thousands of hijacked machines are flooding it with junk traffic. At eleven someone types database commands into the search box, hoping the app will run them. After lunch, someone uses an access key a developer pushed to a public code repository to launch servers in a Region the company never uses, and the servers begin mining cryptocurrency. Meanwhile, one container image carries a library with a publicly known flaw, and a test bucket in Amazon S3 holds a spreadsheet of customers' home addresses.

Five problems, in five places: the traffic arriving from the internet, the requests inside it, the activity in the account, the software on the servers, and the data in storage. AWS has a security service watching each place. Their names sound alike, so every exam question about them comes down to one skill: matching a problem to the service that looks where the problem is.

> [!IDEA]
> Each security service has one job in one place, so find where the problem is (traffic at the front door, activity in the account, software on a server, data in S3) and the service follows.

## Where each service looks

Here is the map. Read it from the top: the front door where traffic arrives, then three places inside your account, and on the right the one place where all their reports come together.

![Where each service looks, in four rows. The front door, web traffic arriving from the internet: Shield absorbs DDoS floods, WAF filters web requests, and Firewall Manager sets the same rules in every account. Account activity, meaning API calls, traffic and DNS: GuardDuty detects threats, then Detective finds the root cause. Workloads, meaning EC2, container images and Lambda: Inspector finds vulnerable software and network exposure. Data in Amazon S3: Macie finds sensitive data such as personal data. Arrows from the three inside rows lead to Security Hub, which holds every finding in one place.](/learn/clf-c02/14-where-they-look.svg)

When one of these services spots a problem, it records a **finding**: a report that names the problem, the resource it affects and how severe it is.

Every service on the map is a tool for your side of the shared responsibility line from [lesson 10](/learn/clf-c02/10-shared-responsibility). AWS runs the services, but turning them on, reading what they report and fixing it is security in the cloud, and so it is yours. The one exception is Shield Standard, which protects every AWS customer without being asked.

When a question describes a problem, find its row first. Within a row only two or three services compete, and the sections below separate them.
