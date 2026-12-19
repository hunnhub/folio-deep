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
