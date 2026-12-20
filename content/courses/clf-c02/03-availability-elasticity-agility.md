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

## Scalability and elasticity

These two are swapped more than any other pair, so start with them. **Scalability** is, in AWS's words, a system's ability to grow to accommodate an increase in demand. It is a promise about one direction: up. A system that can grow from three servers to sixty is scalable, even if it then keeps all sixty forever.

**Elasticity** adds the way back down. AWS defines it in two sentences, and the exam leans on each part of them.

```definition
{
  "term": "Elasticity",
  "by": "AWS's definition",
  "sentence": "The ability to acquire resources as you need them and release resources when you no longer need them. In the cloud, you can do this automatically.",
  "parts": [
    {
      "phrase": "acquire resources as you need them",
      "means": "Capacity is added at the moment demand rises, for example a few minutes before the dinner rush, not months in advance.",
      "contrast": "Buying or reserving servers today for a peak that may come next year."
    },
    {
      "phrase": "release resources when you no longer need them",
      "means": "Capacity is handed back when demand falls, and its cost stops with it. This is the half that scalability alone does not promise.",
      "contrast": "Keeping the dinner-rush servers running all night because nobody turned them off."
    },
    {
      "phrase": "automatically",
      "means": "Rules you set once add and remove servers as demand changes, with nobody watching the graphs.",
      "contrast": "An engineer resizing by hand after an alarm wakes them up."
    }
  ]
}
```

Lesson 01's lab compared owning servers with renting them for a year. This one is a single Friday in the life of the delivery app, and every strategy runs on AWS. The only difference is how capacity is managed. Watch the idle stripes in the night hours and the turned-away demand at lunch and dinner.

```capacity-lab
{
  "title": "A Friday of servers for a food delivery app",
  "intro": "Each column is one hour: how many servers the app needs. All three strategies run on AWS and pay per server-hour, so the server-hours paid for are the bill.",
  "unit": "servers",
  "period": "hour",
  "labels": ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"],
  "demand": [6, 4, 3, 3, 3, 4, 6, 10, 12, 12, 16, 34, 48, 36, 16, 12, 14, 26, 44, 60, 50, 28, 16, 10],
  "strategies": [
    {
      "label": "Fixed at the peak",
      "capacity": "peak",
      "note": "Sixty servers all day, on AWS. The setup is scalable, since it could grow tomorrow, but it is not elastic: it never shrinks, so at four in the morning 57 servers wait for orders that will not come."
    },
    {
      "label": "Fixed at the average",
      "capacity": "average",
      "note": "Twenty servers all day. The smallest bill, but lunch and dinner, the hours that earn the money, overflow, and about a third of the day's orders are turned away."
    },
    {
      "label": "Auto scaling",
      "capacity": "follow",
      "headroom": 20,
      "note": "Capacity follows demand with 20% to spare: servers are added before lunch and dinner and removed after. Nobody is turned away, and the day costs 578 server-hours instead of 1,440. That is elasticity."
    }
  ]
}
```

Look at the first strategy again. It runs on AWS, and it is scalable: tomorrow it could run a hundred servers. It is not elastic, because it never gives anything back, so two thirds of the server-hours it pays for do nothing. Being on AWS makes elasticity possible; it does not make it happen. The second strategy pays the least, but in the eight busiest hours it turns customers away, 35% of the day's demand. Only the third serves everyone while paying for 578 server-hours instead of 1,440, because its capacity follows demand in both directions.

The 20% to spare has a reason. A new server takes a little while to start, so automatic scaling keeps some headroom to carry the climb into lunch and dinner while more servers come online.

On AWS, the feature that does this for virtual servers is Amazon EC2 Auto Scaling: it adds EC2 instances (AWS's virtual servers) when demand rises and removes them when it falls. Lesson 19 covers it.

## Scaling up or scaling out

When the delivery app needs more capacity, there are two ways to get it, and the exam names both.

![Two panels. Left, scale up: a small server is replaced by one large server; it has a size limit, resizing means a restart, and it is still a single point of failure. Right, scale out: a load balancer spreads requests across four servers of the same size, one just added; servers can be added or removed while the app runs, and if one fails the others carry on.](/learn/clf-c02/03-scale-up-vs-out.svg)

**Vertical scaling**, or **scaling up**, means moving to a bigger machine: more processors, more memory. Going back to a smaller one is scaling down. It is simple, because the application does not change. The left panel shows its three limits. There is a largest machine, so growth stops somewhere. Resizing means a restart: on Amazon EC2 you must stop an instance before you change its instance type (its size), and AWS tells you to plan for the downtime. And it is still one machine. A part whose failure takes the whole system down is a **single point of failure**, and a bigger single server is still one.

**Horizontal scaling**, or **scaling out**, means adding more machines of the same size and sharing the work between them. Removing machines again is scaling in. A **load balancer** sits in front: it receives every request and passes each one to a server that is healthy. Servers can be added or removed while the application runs, there is no practical ceiling, and if one fails, the others carry on.

That last point is why scaling out matters for more than capacity. Elasticity needs machines you can add and remove one at a time, and high availability needs more than one machine. The two AWS examples, both covered in lesson 19: Amazon EC2 Auto Scaling adds and removes instances, and Elastic Load Balancing spreads incoming traffic across them and sends it only to the healthy ones.

> [!TIP]
> Learn the words in pairs. Up and down are vertical: one machine changes size. Out and in are horizontal: the number of machines changes. If the scenario resized one server, any option that says "scale out" is wrong.

## High availability, fault tolerance and disaster recovery

Back to Friday at 19:40 and the server that failed. What customers experience next depends on how the app was built, and each outcome has a name.

**Availability** is how much of the time a system does its job. AWS defines it as a measure of a system's ability to provide its designed functionality at a given point in time, and it is usually written as a percentage: 99.9%, called three nines, still allows about 8.8 hours of downtime a year.

**High availability** means the system keeps working when a part fails, though perhaps not perfectly for a moment: AWS says highly available systems can withstand some measure of degradation while still remaining available. The usual design is several servers spread across at least two **Availability Zones**, each one or more data centers in an AWS Region, isolated so that a fire, flood or power cut in one does not reach the others (lesson 08 shows how they are built). If a server or even a whole zone fails, the load balancer sends customers to what is left. They may see a slow page or two while Auto Scaling replaces the lost capacity. AWS states the opposite case plainly: a workload on a single EC2 instance in one Availability Zone does not have high availability.

**Fault tolerance** goes one step further. The system withstands the failure and keeps full service, because spare capacity is already running and can take over all of the failed part's work. Say the app needs four servers at dinner. A highly available design might run two in each of two zones, so losing a zone leaves two. A fault-tolerant design runs four in each, so losing a zone still leaves four. Customers notice nothing. The price is the spare servers, paid for and idle until something breaks.

**Disaster recovery** (DR) is for the bigger events. AWS defines it as preparing for and recovering from a disaster: an event that stops a workload from doing its job in its primary location, such as losing a whole Region, or data being deleted or corrupted. High availability keeps the parts of one workload running; disaster recovery brings back a separate copy of the entire workload, often in another Region. One is not a substitute for the other. If a bad script deletes customer records, replication faithfully deletes them in every zone, and only a point-in-time backup brings them back.

![Four setups compared by what they survive, what users notice and what they cost. One server in one Availability Zone survives nothing. High availability, two servers in each of two zones, survives a server or a zone failing with a short blip. Fault tolerance, four in each zone with half of them spare, survives the same and users notice nothing, at a higher cost. Disaster recovery, a backup copy in another Region, survives losing a Region or data, with an outage and lost data bounded by the RTO and RPO.](/learn/clf-c02/03-ha-ft-dr.svg)

Read the figure by column. The users-notice column separates high availability from fault tolerance. The survives column separates both of them from disaster recovery, which is the only one that handles a lost Region or deleted data.

A recovery plan is described by two targets. The **Recovery Time Objective** (RTO) is the longest the business accepts being down after a disaster. The **Recovery Point Objective** (RPO) is how much recent data, measured in time, it accepts losing: an RPO of one hour means a backup at least every hour.

> [!NOTE]
> The exam guide asks you to understand high availability, and to know that disaster recovery is one reason to use several Regions. It does not list RTO, RPO or AWS's four DR strategies: backup and restore, pilot light, warm standby and multi-site active/active, which run from cheapest and slowest to recover to most expensive and fastest. Recognize the names; you will not be asked to design one.

## Agility, and the six words side by side

**Agility** is how quickly an organization can change: try an idea, launch it, measure it, and drop it if it fails. AWS describes it as easy access to a broad range of technologies so that you can innovate faster. Lesson 01 met it as one of the six advantages, increase speed and agility, where a server arrives in minutes instead of weeks. What that speed buys is cheap failure. When a test costs an afternoon and a few dollars instead of a purchase order and two months, teams try more ideas, and the good ones reach customers sooner. The delivery app's grocery trial is a week of work, and deleting it if nobody orders costs almost nothing.

Agility and elasticity both sound like speed, which is why the exam pairs them. Elasticity is the system reacting to load, by itself, minute by minute. Agility is people changing what the system is: a new feature, a new database, a new experiment. If the scenario is about traffic, it is elasticity. If it is about trying something new, it is agility.

Here are all six words, each with the phrases that point at it and the neighbour it is mistaken for.

```concept-cards
{
  "title": "Six words the exam keeps apart",
  "cards": [
    {
      "tag": "Grow",
      "name": "Scalability",
      "body": "The ability to grow to handle more demand, with bigger machines (up) or more machines (out). It says nothing about shrinking back.",
      "cues": ["handle growth", "support more users", "increase capacity"],
      "not": "Elasticity, which also gives capacity back when demand falls, automatically."
    },
    {
      "tag": "Follow demand",
      "name": "Elasticity",
      "body": "Acquire resources as demand rises and release them as it falls, automatically on AWS, so capacity and cost follow demand.",
      "cues": ["add and remove automatically", "match capacity to demand", "unpredictable traffic", "pay only for what is needed"],
      "not": "Scalability, which only promises growth."
    },
    {
      "tag": "Stay up",
      "name": "High availability",
      "body": "Keeps working when a part fails, perhaps slower for a moment. Built from more than one server across Availability Zones, behind a load balancer.",
      "cues": ["minimize downtime", "remain available", "multiple Availability Zones", "no single point of failure"],
      "not": "Fault tolerance, where users notice nothing at all."
    },
    {
      "tag": "No interruption",
      "name": "Fault tolerance",
      "body": "Withstands a component failure with no loss of service, because spare capacity is already running to take over all the work.",
      "cues": ["continue operating", "without interruption", "if a component fails"],
      "not": "High availability, which accepts a brief degradation and costs less."
    },
    {
      "tag": "Come back",
      "name": "Disaster recovery",
      "body": "Prepares for and recovers from a disaster, such as losing a Region or your data, with point-in-time backups or a copy of the whole workload elsewhere.",
      "cues": ["another Region", "recover after a disaster", "RTO and RPO", "point-in-time backup"],
      "not": "High availability, which keeps parts running but copies every mistake too."
    },
    {
      "tag": "Change",
      "name": "Agility",
      "body": "Changes quickly and cheaply: new resources in minutes, a broad range of technologies to try, and experiments that cost little to throw away.",
      "cues": ["experiment", "innovate faster", "try new ideas", "faster time to market"],
      "not": "Elasticity, which is the system reacting to load, not people trying something new."
    }
  ]
}
```

## How the exam asks it

Questions on this lesson describe a situation and ask which word fits it, or which design achieves one. Map the trigger words:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "add and remove capacity automatically", "match capacity to demand", "unpredictable traffic" | Elasticity | Scalability, which only grows |
| "grow to support more users", "handle growth" | Scalability | Elasticity, which also shrinks back |
| "larger instance type", "more memory or CPU for the server" | Vertical scaling (scale up) | Calling it elastic or highly available: it is still one machine |
| "add more instances", "spread the load across servers" | Horizontal scaling (scale out) | Vertical scaling, which changes size, not number |
| "stay available if a data center fails", "minimize downtime", "multiple Availability Zones" | High availability | A bigger instance or a backup, neither of which keeps it running |
| "keep operating without interruption", "no loss of capacity when a component fails" | Fault tolerance | High availability, which may degrade for a moment |
| "recover in another Region", "after a disaster", "RTO", "RPO", "restore deleted data" | Disaster recovery | High availability, which copies deletions too |
| "experiment", "try new ideas quickly", "innovate faster" | Agility | Elasticity, which is about traffic, not change |

> [!TIP]
> Some questions ask for a design that is "highly available and fault tolerant" in one breath. They are not asking you to choose between the words: the answer is the design that serves both, instances in several Availability Zones behind a load balancer. The wrong options are usually a bigger instance or a backup.

Here is the distinction the exam likes best. Read what the customers noticed.

```exam-question
{
  "task": "1.1",
  "stem": "An online store runs its checkout on Amazon EC2 instances in two Availability Zones behind a load balancer. During a sale, one instance failed. For about a minute some customers saw slow pages, then checkout ran normally while a replacement instance started. Which term best describes what this design provided?",
  "cues": ["two Availability Zones", "some customers saw slow pages"],
  "options": [
    { "text": "Fault tolerance", "why": "Close, but fault tolerance means full service through the failure, with spare capacity already running. Customers noticed slow pages, so service was degraded for a while." },
    { "text": "Disaster recovery", "why": "Nothing had to be restored from a copy elsewhere. The store stayed up in its own Region; disaster recovery is for losing a whole location or its data." },
    { "text": "High availability", "correct": true, "why": "The store stayed available through a failure, with a short degradation. Several instances across Availability Zones behind a load balancer is the classic highly available design." },
    { "text": "Elasticity", "why": "Elasticity is capacity following demand. The replacement restored capacity after a failure; the question is about surviving the failure, not about load." }
  ],
  "rule": "Stayed up, users noticed a little: high availability. Users noticed nothing: fault tolerance. A whole copy restored after a disaster: disaster recovery."
}
```

Elasticity questions often come as multiple response. Each correct option is one half of the definition.

```exam-question
{
  "task": "1.1",
  "stem": "A company is told that moving its website to AWS will make it elastic. Which statements correctly describe elasticity?",
  "options": [
    { "text": "Capacity is released when demand falls, so the company stops paying for it.", "correct": true, "why": "This is the half of elasticity that scalability alone does not give: handing capacity back, and its cost with it." },
    { "text": "The company buys enough capacity for its expected peak before launch.", "why": "That is the on-premises capacity guess. Elasticity means not committing to a peak in advance." },
    { "text": "The website keeps running if one Availability Zone fails.", "why": "That is high availability, which is about failures, not about matching demand." },
    { "text": "Capacity can be added automatically as demand rises.", "correct": true, "why": "AWS's definition: acquire resources as you need them, and in the cloud this can happen automatically." },
    { "text": "The website moves to a larger server whenever it is slow.", "why": "That is vertical scaling. A bigger server is still a fixed size that never shrinks on its own." }
  ],
  "rule": "Elasticity is both directions, automatically: add when demand rises, release when it falls. Failures are availability; one bigger server is vertical scaling."
}
```

## Key takeaways

- Scalability is the ability to grow; elasticity is acquiring resources as demand rises and releasing them as it falls, which AWS can do automatically.
- Running on AWS does not make an application elastic: fixed capacity in the cloud is scalable but not elastic, and it pays for idle servers.
- Scaling up (vertical) makes one machine bigger, with a size ceiling, a restart and a single point of failure; scaling out (horizontal) adds machines behind a load balancer.
- High availability keeps a system running through a failure, perhaps briefly degraded; fault tolerance keeps full service through it, at the price of spare capacity.
- Disaster recovery restores the entire workload after a larger event, such as losing a Region or data, and needs point-in-time backups because replication copies mistakes too.
- Agility is how fast people can change and experiment; if the scenario is about traffic it is elasticity, and if it is about trying something new it is agility.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.1",
  "stem": "A company runs its reporting database on a single Amazon EC2 instance. As the data grows, the team changes the instance to a type with twice the memory and processing power. What is this an example of?",
  "cues": ["single Amazon EC2 instance", "twice the memory and processing power"],
  "options": [
    { "text": "Horizontal scaling", "why": "Horizontal scaling adds more instances. Here the number stays at one; only its size changes." },
    { "text": "Vertical scaling", "correct": true, "why": "A bigger machine with more memory and processing power is scaling up, also called vertical scaling." },
    { "text": "Elasticity", "why": "Elasticity adds and releases capacity as demand changes, usually automatically. A one-time manual resize that never shrinks is not elastic." },
    { "text": "High availability", "why": "It is still a single instance, so it is still a single point of failure. A bigger one fails just the same." }
  ],
  "rule": "Bigger machine: vertical, scale up. More machines: horizontal, scale out. Neither is elastic unless capacity also shrinks with demand."
}
```

```exam-question
{
  "task": "1.1",
  "stem": "Before moving to AWS, a media company's developers waited two months for hardware to test a new search feature. Now they build a test environment in an afternoon, run the experiment for two days, and delete it if the idea fails. Which benefit of the AWS Cloud does this show?",
  "cues": ["in an afternoon", "delete it if the idea fails"],
  "options": [
    { "text": "Elasticity", "why": "Tempting because it sounds fast, but elasticity is capacity reacting to load. Nothing here is about traffic rising or falling." },
    { "text": "High availability", "why": "Nothing in the scenario is about staying up when something fails." },
    { "text": "Fault tolerance", "why": "Fault tolerance is about keeping full service when a component fails, not about trying new ideas." },
    { "text": "Agility", "correct": true, "why": "Resources in an afternoon instead of months make experiments cheap, so ideas can be tried and thrown away. That is agility." }
  ],
  "rule": "If the scenario is about trying something new quickly, it is agility. If it is about traffic going up and down, it is elasticity."
}
```

```exam-question
{
  "task": "1.1",
  "stem": "A company stores its order data in a database that is copied continuously to a second Availability Zone. A faulty script deletes a day of orders, and the deletion is copied to the second zone within seconds. What would have let the company get the orders back?",
  "cues": ["copied continuously", "deletes a day of orders"],
  "options": [
    { "text": "Point-in-time backups kept separately, as part of a disaster recovery plan", "correct": true, "why": "A backup taken before the script ran is untouched by the deletion. AWS stresses that replication for availability does not replace point-in-time backups." },
    { "text": "A third copy of the database in another Availability Zone", "why": "Continuous copying would have deleted the orders in the third zone too. More copies of the same data do not undo a deletion." },
    { "text": "Automatic scaling to add capacity when the database is busy", "why": "Scaling changes capacity to match demand. It does nothing for data that is already deleted." },
    { "text": "A larger instance type for the database", "why": "A bigger machine is vertical scaling. It changes capacity, not which data exists." }
  ],
  "rule": "High availability copies every change, mistakes included. Getting data back after deletion or corruption needs point-in-time backups: disaster recovery."
}
```
