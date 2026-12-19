---
title: "High availability, elasticity and agility"
description: "Scalability vs elasticity, scaling up vs scaling out, high availability vs fault tolerance vs disaster recovery, and agility: the words that decide many Cloud Concepts questions."
section: "Cloud Concepts"
order: 3
---

A food delivery app runs on AWS in one city. At four in the morning, three servers handle every order with room to spare. At half past seven in the evening, it needs sixty. One Friday at 19:40, in the middle of the dinner rush, one of those sixty servers fails. And on Monday the product team wants to try grocery delivery, just to see whether anyone orders.

Each of those moments has its own word, and the exam uses every one of them. Growing from three servers to sixty is scalability. Growing and then shrinking back by itself, as orders come and go, is elasticity. Riding out the failed server is high availability, or fault tolerance if no customer notices anything at all. Trying grocery delivery next week instead of next year is agility. A typical question describes one moment like these and offers the other words as the wrong answers.

> [!IDEA]
> Each word answers its own question: can it grow (scalability), does it follow demand both ways by itself (elasticity), does it keep running when a part breaks (high availability, fault tolerance), can it come back after a disaster (disaster recovery), and how fast can you change it (agility).
