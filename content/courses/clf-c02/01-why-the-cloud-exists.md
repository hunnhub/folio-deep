---
title: "Why the cloud exists"
description: "What AWS means by cloud computing, the capacity problem it was built to solve, and the six advantages the exam asks about by name."
section: "Cloud Concepts"
order: 1
---

Picture an online shop in 2005. Before it can sell anything, it needs servers. It orders them, waits weeks for delivery, installs them in a rented room with enough power and cooling, and hires people to keep them running. And it has to decide how many to buy before it knows how many customers will come.

Buy too few, and the site falls over on the busiest day of the year. Buy too many, and the extra machines sit idle for eleven months, already paid for. Every company that ran software had this problem, and almost all of them solved it the same expensive way. The cloud exists to make that guess unnecessary.

```scene
{
  "art": "then-and-now",
  "alt": "Two panels. Left, 2005: an engineer carries another box of servers into a hot server room, with December circled on the calendar. Right, today: the same engineer sits at a laptop whose chart shows capacity following demand, while a cloud above adds and removes servers.",
  "labels": ["2005 · the shop's own server room", "Today · the same shop on AWS"],
  "caption": "Same shop, same engineer. In 2005 the servers are bought for one busy day in December and kept running by hand all year. Today capacity follows demand, and the bill follows capacity."
}
```

> [!IDEA]
> The cloud turns servers from something you buy in advance into something you rent by the second, so you pay for what you actually used instead of what you guessed.

## What "cloud computing" means

AWS defines cloud computing in one sentence, and the exam reuses its phrases. Each phrase replaces something a company used to do itself. Read the sentence, then each card.

```definition
{
  "term": "Cloud computing",
  "by": "AWS's definition",
  "sentence": "Cloud computing is the on-demand delivery of IT resources over the internet with pay-as-you-go pricing.",
  "parts": [
    {
      "phrase": "on-demand",
      "means": "You get a resource the moment you ask for it, usually within minutes, and hand it back when you are done.",
      "contrast": "Ordering servers and waiting weeks for them to be delivered and installed."
    },
    {
      "phrase": "IT resources",
      "means": "Servers, storage, databases and networking, plus ready-made services built on them, such as speech recognition or sending email.",
      "contrast": "Buying, installing and maintaining every machine yourself."
    },
    {
      "phrase": "over the internet",
      "means": "The resources run in AWS's data centers. You reach and control them through a website, a command line or code.",
      "contrast": "Hardware in a building you rent, power, cool and guard yourself."
    },
    {
      "phrase": "pay-as-you-go pricing",
      "means": "You pay for what you use, often by the second or the hour, with no long-term contract required.",
      "contrast": "Paying for years of capacity up front, whether you use it or not."
    }
  ],
  "contrastLabel": "Instead of, on premises"
}
```

Running your own hardware in your own building, or in space you rent in someone else's data center, is called **on premises**, usually shortened to on-prem. A **data center** is simply a building full of servers, with the power, cooling, network and security they need. Whenever the exam compares the cloud with something, it compares it with on premises.

## Why Amazon built it

In the early 2000s, Amazon.com had a problem that had nothing to do with selling books. Every team that wanted to build a new feature first spent months building the same plumbing: servers, storage, databases, networks. The work was slow, hard and identical across teams, and none of it made Amazon better for its customers. Amazon called it **undifferentiated heavy lifting**: work every company has to do that makes no company different.

The fix was to build that plumbing once, as simple services any program could use over the internet, and then to sell the same services to everyone else. Amazon S3, for storing files, launched in March 2006. Amazon EC2, for renting virtual servers, followed in August 2006. Most of what you will learn in this guide grew out of those two ideas: storage you don't manage, and computers you rent instead of buy.

You may have heard that AWS began as Amazon renting out spare servers it only needed for the holiday rush. Amazon's CTO, Werner Vogels, has called that a myth: AWS was built as its own product from the start, and within months it needed far more capacity than Amazon.com had spare.

> [!NOTE]
> The exam never asks for dates. It does ask about the idea behind them: AWS takes on the heavy lifting so you can spend your effort on what makes your business different. That idea returns below as one of the six advantages.

## The capacity guess, in one picture

Before the cloud, every launch began with one question: how many servers do we buy? The lab below is a year in the life of an online shop. Each column is a month, and its height is how many servers the shop needs that month. November and December are the holiday rush.

Try each strategy and watch three things: the striped part (servers paid for but never used), the dashed part (customers the shop couldn't serve), and the bill.

```capacity-lab
{
  "title": "A year of servers for an online shop",
  "intro": "Each column is one month: how many servers the shop needs. Illustrative prices: an owned server costs $100 a month all in, a rented one $130.",
  "unit": "servers",
  "period": "month",
  "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "demand": [30, 26, 28, 30, 32, 30, 28, 30, 34, 40, 88, 100],
  "cost": { "own": 100, "rent": 130, "currency": "$" },
  "strategies": [
    {
      "label": "Buy for the peak",
      "capacity": "peak",
      "note": "You bought 100 servers so December never breaks. For ten months most of them do nothing, and you paid for all of them before the year began."
    },
    {
      "label": "Buy for the average",
      "capacity": "average",
      "note": "Fewer than half the servers and less than half the bill. But in November and December, the weeks that earn the most, the shop turns customers away."
    },
    {
      "label": "Rent what you use",
      "capacity": "follow",
      "headroom": 10,
      "note": "Capacity follows demand with 10% to spare. Each rented server costs 30% more than an owned one, yet the year costs far less than buying for the peak, and nobody is turned away."
    }
  ]
}
```

Buying for the peak never fails a customer, but 59% of what you paid for sits idle, and the whole $120,000 was spent before the first sale. Buying for the average looks cheapest at $50,400, until you notice it turned away 21% of the year's demand, all of it in the two months that matter most. Renting cost $71,240 with almost nothing wasted and nobody turned away.

Notice what happened to the price. Owning was the cheaper way to get *a server*. Renting was the cheaper way to get *the servers you needed*. That is the whole economic case for the cloud: on premises you pay for your guess, in the cloud you pay for what actually happened. The prices here are invented to keep the arithmetic simple, but the shape is real, and it sits behind most exam questions about cost.

Two terms come out of this picture. A server bought up front is a **capital expense** (CapEx): a large, fixed payment for something you own. Renting is an **operating expense** (OpEx): paid as you go, and it rises and falls with use. And capacity that grows and shrinks with demand, as in the third strategy, is called **elastic**. Lesson 03 is about elasticity, and lesson 04 about the money.

## The six advantages, in AWS's words

AWS sums up the case for the cloud as six advantages. The exam uses their names almost word for word, and a common question describes one in a scenario and asks you to name it. Read each card's "Exam says" line: those are the phrases that will point at it.

```concept-cards
{
  "title": "The six advantages of cloud computing",
  "cards": [
    {
      "tag": "Cost",
      "name": "Trade fixed expense for variable expense",
      "body": "Instead of paying for data centers and servers before you know how you will use them, you pay only when you use computing resources, and only for how much you use.",
      "cues": ["pay only for what you use", "no upfront investment", "avoid capital expense"],
      "not": "Economies of scale, which is about AWS's lower price per unit, not about when and how you pay."
    },
    {
      "tag": "Cost",
      "name": "Benefit from massive economies of scale",
      "body": "AWS buys hardware, power and bandwidth for hundreds of thousands of customers at once. That lowers its costs, and it passes them on as lower pay-as-you-go prices.",
      "cues": ["lower prices", "aggregated usage", "AWS's size"],
      "not": "Trade fixed for variable expense, which is about paying per use."
    },
    {
      "tag": "Capacity",
      "name": "Stop guessing capacity",
      "body": "Scale up or down within minutes as demand changes, instead of committing to a number of servers in advance and ending up with idle machines or too few.",
      "cues": ["unpredictable demand", "avoid over-provisioning", "scale as needed"],
      "not": "Increase speed and agility, which is about how fast you can try new things."
    },
    {
      "tag": "Speed",
      "name": "Increase speed and agility",
      "body": "New resources are a click away, so the time to get a server drops from weeks to minutes. Experiments become cheap, so teams try more ideas and ship sooner.",
      "cues": ["experiment", "faster time to market", "minutes instead of weeks"],
      "not": "Go global in minutes, which is about reaching distant users, not about speed of change."
    },
    {
      "tag": "Focus",
      "name": "Stop spending money running and maintaining data centers",
      "body": "Racking, stacking and powering servers becomes AWS's job, so your people spend their time on the projects that make your business different.",
      "cues": ["focus on customers", "no data center maintenance", "undifferentiated heavy lifting"],
      "not": "Trade fixed for variable expense. This one is about effort and focus, not the shape of the bill."
    },
    {
      "tag": "Reach",
      "name": "Go global in minutes",
      "body": "Deploy your application in AWS Regions around the world with a few clicks, so users far away get lower latency and a better experience, at little extra cost.",
      "cues": ["customers in other countries", "lower latency worldwide", "multiple Regions"],
      "not": "Increase speed and agility, which is about time, not distance."
    }
  ]
}
```

Two pairs cause most of the mistakes, so separate them now.

**Variable expense or economies of scale?** Both are about money. Variable expense is about *how* you pay: only for what you use, with nothing up front. Economies of scale is about *how much* each unit costs: AWS buys for so many customers that its costs, and so your prices, are lower. If the scenario talks about upfront costs or paying for use, it is variable expense. If it talks about lower prices because AWS is big, it is economies of scale.

**Speed and agility, or go global?** Both sound fast. Agility is about time: a server in minutes instead of weeks, so you can experiment. Going global is about distance: serving users in other countries with low latency. **Latency** is the delay between a user's request and the response, and it grows with distance. If the scenario mentions other countries or latency, it is going global.

> [!WARNING]
> The cloud is not automatically cheaper. You pay for what you leave running, not for what you meant to use, so a server left on all month is billed all month. Pay-as-you-go saves money only when your capacity actually follows your demand.

## How the exam asks it

Questions on this lesson describe a company's situation and ask which advantage or benefit it shows. Map the trigger words to the answer:

| If the question says | The answer is |
| --- | --- |
| "pay only for what is used", "no upfront cost", "avoid large capital expenditure" | Trade fixed expense for variable expense |
| "lower prices because of AWS's scale", "usage aggregated across many customers" | Benefit from massive economies of scale |
| "cannot predict demand", "avoid buying too many servers", "scale with demand" | Stop guessing capacity |
| "experiment quickly", "provision in minutes instead of weeks", "faster time to market" | Increase speed and agility |
| "focus on customers instead of infrastructure", "no longer maintain servers" | Stop spending money running and maintaining data centers |
| "customers in several countries", "reduce latency for users worldwide" | Go global in minutes |

Here is the classic version. Two options are tempting; find the words that decide between them.

```exam-question
{
  "task": "1.1",
  "stem": "A startup will launch a mobile game next month. It cannot predict whether one thousand or one million people will play, and it does not want to buy servers for players who may never arrive. Which advantage of the AWS Cloud addresses this concern?",
  "cues": ["cannot predict", "does not want to buy servers"],
  "options": [
    { "text": "Benefit from massive economies of scale", "why": "This is about AWS's low unit prices. Cheap servers still have to be bought in some number, so it doesn't solve the forecasting problem." },
    { "text": "Stop guessing capacity", "correct": true, "why": "Unknown demand plus the fear of buying too many or too few servers is exactly this advantage. In the cloud, capacity can follow the real number of players." },
    { "text": "Go global in minutes", "why": "This is about serving users in other parts of the world. Nothing in the scenario is about geography or latency." },
    { "text": "Increase speed and agility", "why": "Tempting, because the launch is soon. But the worry in the stem is how many servers to buy, not how fast the team can get them." }
  ],
  "rule": "Uncertain demand plus a fear of buying too much or too little is always stop guessing capacity."
}
```

Economic questions often come as multiple response. Each correct option names one of the two money advantages.

```exam-question
{
  "task": "1.4",
  "stem": "A company is deciding whether to run a new application in its own data center or on AWS. Which statements describe economic benefits of running the application on AWS?",
  "options": [
    { "text": "The company pays for servers only while they run, instead of buying them up front.", "correct": true, "why": "This is trading fixed expense for variable expense: no capital outlay, and the cost follows use." },
    { "text": "AWS's purchasing across many customers lowers the price the company pays.", "correct": true, "why": "This is economies of scale: AWS's size lowers its costs, and that shows up as lower prices." },
    { "text": "AWS takes over responsibility for securing the company's application data.", "why": "Securing your data is always your responsibility, even in the cloud. It is also not an economic benefit." },
    { "text": "The company's costs become fixed and predictable every month.", "why": "The opposite is true. Pay-as-you-go costs vary with use, which is the point." },
    { "text": "The company must sign a three-year contract to use AWS.", "why": "No contract is needed to use AWS. Commitments such as Savings Plans exist, but they are optional discounts for steady workloads (lesson 32)." }
  ],
  "rule": "The economic benefits are about when you pay (only for use) and how much per unit (lower, because of AWS's scale). Security never moves to AWS completely."
}
```

## Key takeaways

- AWS defines cloud computing as the on-demand delivery of IT resources over the internet with pay-as-you-go pricing.
- On premises you must guess capacity in advance: guess high and pay for idle servers, guess low and turn customers away.
- In the cloud, capacity follows demand, so you pay for what you use instead of what you guessed, even when the price per server is higher.
- AWS names six advantages: trade fixed for variable expense, economies of scale, stop guessing capacity, speed and agility, stop running data centers, and go global in minutes.
- Variable expense is about paying per use; economies of scale is about AWS's size lowering the price per unit.
- Agility is about time to get resources; going global is about distance to users.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.1",
  "stem": "The engineers at a retail company spend most of their week replacing failed disks, upgrading power supplies and managing the cooling in the company's server room. Leadership wants them to build features for customers instead. Which advantage of the AWS Cloud matches this goal?",
  "cues": ["replacing failed disks", "build features for customers instead"],
  "options": [
    { "text": "Trade fixed expense for variable expense", "why": "This is about the shape of the bill, paying per use instead of up front. The scenario is about where the engineers' time goes." },
    { "text": "Stop guessing capacity", "why": "Nothing in the scenario is about uncertain demand or how many servers to buy." },
    { "text": "Stop spending money running and maintaining data centers", "correct": true, "why": "Disks, power and cooling are data center chores. Handing them to AWS frees the engineers to work on what customers see." },
    { "text": "Benefit from massive economies of scale", "why": "This is about lower prices from AWS's size. The goal here is freeing people, not cutting unit costs." }
  ],
  "rule": "When a scenario is about people's time going into hardware, power or cooling, the answer is stop spending money running and maintaining data centers."
}
```

```exam-question
{
  "task": "1.1",
  "stem": "A video streaming company based in Germany wants its app to start quickly for new customers in Brazil and Japan, without building data centers in those countries. Which advantage of the AWS Cloud does this describe?",
  "cues": ["Brazil and Japan", "without building data centers"],
  "options": [
    { "text": "Increase speed and agility", "why": "Agility is about getting resources and trying ideas fast. Here the problem is distance to faraway customers." },
    { "text": "Go global in minutes", "correct": true, "why": "Deploying in AWS Regions near Brazil and Japan puts the app close to those users, lowering latency, with no data center of your own." },
    { "text": "Stop guessing capacity", "why": "The scenario doesn't mention uncertain demand or how many servers to buy." },
    { "text": "Trade fixed expense for variable expense", "why": "Avoiding building data centers sounds like saving capital, but the goal stated is speed for users in other countries." }
  ],
  "rule": "Users in other countries plus speed or latency means go global in minutes."
}
```

```exam-question
{
  "task": "1.4",
  "stem": "A company runs a reporting job on Amazon EC2 instances for two hours every night, then stops the instances until the next night. How does pay-as-you-go pricing affect what the company pays for this compute?",
  "cues": ["two hours every night", "stops the instances"],
  "options": [
    { "text": "It pays for about two hours of compute each night, because stopped instances are not billed for compute time.", "correct": true, "why": "You pay for compute while instances run. Stopping them stops the compute charge, though storage attached to them, such as their disks, is still billed." },
    { "text": "It pays for 24 hours a day, because the instances exist all day.", "why": "A stopped instance is not charged for compute time. Paying around the clock is what owning servers looks like." },
    { "text": "It pays the full price of the servers in the first month.", "why": "That describes buying hardware, a capital expense. On AWS nothing is bought up front unless you choose a commitment discount." },
    { "text": "It must buy a one-year commitment before it can run instances.", "why": "On-Demand use needs no commitment. Commitments are optional discounts for steady usage, covered in lesson 32." }
  ],
  "rule": "Pay-as-you-go means you pay while a resource runs. Stop or delete it and that charge stops."
}
```
