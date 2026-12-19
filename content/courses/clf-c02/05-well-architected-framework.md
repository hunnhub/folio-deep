---
title: "The Well-Architected Framework"
description: "What the AWS Well-Architected Framework is, its six pillars and their design principles in AWS's words, how to tell look-alike pillars apart, and what the AWS Well-Architected Tool does."
section: "Cloud Concepts"
order: 5
---

A startup's checkout app passes every demo, then goes live. A Friday deploy breaks payments and nobody notices for an hour. A contractor who left months ago can still log in. The one server behind the shop dies, and the shop goes with it. Pages crawl whenever a newsletter goes out. Test servers run all weekend and the bill doubles. And most of the hardware it pays for sits at 5% busy, drawing power for nothing.

The app worked. It just wasn't built well, and "built well" turns out to mean six different things. AWS's solutions architects have reviewed thousands of customer systems and kept finding the same mistakes, so they wrote down what good looks like, sorted into six areas, as a framework anyone can use to check a design.

> [!IDEA]
> The Well-Architected Framework is AWS's set of best practices for building and reviewing a workload, sorted into six pillars. Most exam questions describe a goal and ask which pillar it belongs to.

## What the framework is for

The **AWS Well-Architected Framework** is a set of questions and best practices for designing and running systems on AWS. It helps you understand the pros and cons of the decisions you make, and gives you a consistent way to measure a design against AWS's best practices and find what to improve.

It is applied to a workload. A **workload**, in AWS's words, is a set of components that together deliver business value: a customer-facing website, a mobile app's backend, a nightly billing job. A review looks at one workload at a time, because a payroll system and a video game need different trade-offs.

Two points about how AWS means it to be used. A review is a constructive conversation about design decisions, not an audit: nobody passes or fails. And the pillars sometimes pull against each other, so you choose based on the business. A development environment might accept lower reliability to save money, while a payment system pays more for reliability. AWS draws one line: security and operational excellence are generally not traded away for the others.

Before any pillar, the framework lists six general design principles for good design in the cloud. The exam can quote any of them, and each is something on premises makes hard:

| General design principle | What it means |
| --- | --- |
| Stop guessing your capacity needs | Use as much or as little capacity as you need, scaling automatically, instead of sitting on idle servers or running short. |
| Test systems at production scale | Build a full-size test environment on demand, test, then delete it. You pay only while it runs. |
| Automate with architectural experimentation in mind | Automation makes it cheap to create and copy a workload, track changes and roll them back. |
| Consider evolutionary architectures | Design decisions are not one-time events; the system changes as the business does. |
| Drive architectures using data | Measure how each design choice affects the workload, and decide on facts. |
| Improve through game days | Regularly simulate events, such as a failure or a traffic spike, to practice and find weak spots. |

"Stop guessing your capacity needs" should sound familiar: it is also one of the six advantages in [lesson 01](/learn/clf-c02/01-why-the-cloud-exists), the same idea in a second place.

The exam also likes to put this framework next to another one with six parts. The Well-Architected Framework is about how to build and review a workload: technical, one system at a time. The **AWS Cloud Adoption Framework** (CAF) is about how an organization plans its move to the cloud: business, people, governance, across the whole company. A question about a system's design points to Well-Architected; a question about an organization getting ready for the cloud points to the CAF. Lesson 06 covers the CAF.
