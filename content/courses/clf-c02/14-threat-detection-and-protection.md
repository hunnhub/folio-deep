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
