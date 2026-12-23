---
title: "Messages, events and business apps"
description: "When an application should use an SQS queue, an SNS topic, an EventBridge rule or a Step Functions workflow, and what Amazon SES and Amazon Connect do for a business."
section: "Data, AI and More Services"
order: 28
---

It is the morning of Valentine's Day at an online flower shop. On a normal day it gets 40 orders an hour. Today it gets 4,000. The website copes, because it runs in an Auto Scaling group, as in [lesson 19](/learn/clf-c02/19-scaling-and-load-balancing). The packing system doesn't. The website calls it directly for every order and waits for an answer. The packing system gives up, the website keeps waiting, and customers see an error page after they have paid.

Nothing was wrong with either program. The problem was how they were joined. Each could only work while the other one was ready.

The cure is to put something between them. The website drops the order into a box and is done. The packers take orders out of the box at their own speed. If they are slow, the box fills up, and nothing is lost.

> [!IDEA]
> A queue holds work until somebody is free, a topic tells everybody at once, a rule sends each event to the right place, and a workflow does steps in order. That is SQS, SNS, EventBridge and Step Functions.

## Three ways to pass a message

When two parts of an application can work, fail and grow without dragging each other along, they are **loosely coupled**. The exam also says **decoupled**. Three AWS services do this, and each passes messages in its own way.

![Three ways to pass a message. Amazon SQS is a queue: orders wait in line and one of the packers takes each order when ready. Amazon SNS is a topic: one message is pushed to an email address, a phone and a Lambda function at the same time. Amazon EventBridge is a bus with rules: events from AWS services, other companies' apps and your own app arrive, and each rule sends matching events to its own target.](/learn/clf-c02/28-queue-topic-bus.svg)

**Amazon Simple Queue Service (Amazon SQS)** is the box. One program puts messages into a **queue**, and another takes them out when it is ready. Messages can wait there for up to 14 days. The receiver has to ask for them, which is called **pulling**, and each message is meant to be worked on by one receiver. This is what the flower shop needs between its website and its packers.

**Amazon Simple Notification Service (Amazon SNS)** is a loudspeaker. A program publishes a message to a **topic**, and SNS sends it straight away to everyone who has **subscribed**: email addresses, phones by text message, Lambda functions, or SQS queues. Sending without being asked is called **pushing**. In [lesson 15](/learn/clf-c02/15-logging-auditing-governance), a CloudWatch alarm needed a way to reach a person, and an SNS topic is the usual one.

**Amazon EventBridge** is a mail room. An **event** is a short note that something has happened: an EC2 instance stopped, a file arrived, a customer signed up in another company's software. EventBridge takes in events from AWS services, from outside apps and from your own code. **Rules** then decide which event goes to which target. It can also start something at a set time, such as every night at two.

| | Amazon SQS | Amazon SNS | Amazon EventBridge |
| --- | --- | --- | --- |
| Picture | A box of work | A loudspeaker | A mail room with rules |
| Who gets a message | One worker | Every subscriber | The targets of each matching rule |
| How it travels | The worker pulls it | It is pushed at once | It is pushed at once |
| If nobody is ready | It waits in the queue | It isn't stored for later pickup | It isn't stored for later pickup |
| Typical job | Absorb a rush of orders | Alert people and systems | React to something that happened in AWS or in another app |

They also work together. The shop can publish "new order" to one SNS topic with two SQS queues as subscribers, one for the packers and one for the accountants. Each team gets its own copy and works through it at its own pace. AWS calls this **fanout**.

> [!TIP]
> Look for the verb. "Decouple", "buffer" or "process later" means SQS. "Notify" or "alert" means SNS. "React to an event" or "when the state of a resource changes" means EventBridge.

## When the steps must happen in order

One order is more than one message. The card has to be charged, then the stock is checked, then somebody packs, then a driver is booked. If the roses are sold out, the money has to go back. Somebody must remember where each order stands.

**AWS Step Functions** does that. You draw a **workflow**, a chain of steps with branches, and it runs the steps in order, tries again when one fails, and shows you where every order is. The steps themselves are done by other services, often Lambda functions from [lesson 20](/learn/clf-c02/20-containers-and-serverless).

![A workflow in AWS Step Functions. Step one charges the card. Step two asks whether the flowers are in stock. If yes, the order is packed and the driver is booked. If no, the money is refunded and the customer is told.](/learn/clf-c02/28-order-workflow.svg)

On the exam, the words are "coordinate" or "orchestrate" together with "multiple steps" or "workflow".

## Talking to customers

The last two services are finished business tools. They are about people outside the company.

**Amazon Simple Email Service (Amazon SES)** sends email from your own applications in large numbers: order confirmations, password resets, a newsletter to 300,000 readers. SNS can send emails too, but those are plain notices to people who subscribed to a topic, such as an on-call engineer. A designed email to a customer is a job for SES.

**Amazon Connect** is a contact center in the cloud. The shop's service team gets a phone number, waiting lines, a menu of the "press 1 for orders" kind and a chat window, and works from a browser. There is no phone system to buy. It can use a Lex chatbot from [lesson 27](/learn/clf-c02/27-ai-and-ml-services) to answer the simple questions.

> [!NOTE]
> AWS's newest documentation calls this product Amazon Connect Customer. The exam guide says Amazon Connect.

```concept-cards
{
  "title": "Six services that carry messages",
  "cards": [
    {
      "tag": "Queue",
      "name": "Amazon SQS",
      "body": "Stores messages until a program is ready to work on them. Protects a slow part of an application from a rush.",
      "cues": ["decouple", "queue", "buffer", "process later"],
      "not": "Amazon SNS, which doesn't wait for anybody."
    },
    {
      "tag": "Broadcast",
      "name": "Amazon SNS",
      "body": "Pushes one message to all subscribers of a topic: email, text message, Lambda, SQS and more.",
      "cues": ["notifications", "alerts", "publish and subscribe", "multiple subscribers"],
      "not": "Amazon SES, for designed emails to customers."
    },
    {
      "tag": "Events",
      "name": "Amazon EventBridge",
      "body": "Receives events from AWS services, other companies' apps and your own code, and sends each to the targets your rules name.",
      "cues": ["event-driven", "rules", "SaaS applications", "on a schedule"],
      "not": "Amazon CloudWatch, which measures and raises alarms."
    },
    {
      "tag": "Workflow",
      "name": "AWS Step Functions",
      "body": "Runs several steps in order, with branches and repeats, and shows where each run stands.",
      "cues": ["orchestrate", "workflow", "multiple steps"],
      "not": "AWS CodePipeline, whose steps release software."
    },
    {
      "tag": "Email",
      "name": "Amazon SES",
      "body": "Sends and receives email for applications in large numbers, from your own addresses and domains.",
      "cues": ["marketing emails", "transactional emails", "bulk email"],
      "not": "Amazon SNS, for short notices to subscribers."
    },
    {
      "tag": "Contact center",
      "name": "Amazon Connect",
      "body": "A cloud contact center where agents help customers by phone and chat.",
      "cues": ["contact center", "customer service agents", "phone calls"],
      "not": "AWS Direct Connect, which is a network cable."
    }
  ]
}
```

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "decouple application components", "messages must not be lost while the receiver is busy" | Amazon SQS | Amazon SNS |
| "send a notification to many subscribers", "text message and email alerts" | Amazon SNS | Amazon SES |
| "route events from AWS services and SaaS applications" | Amazon EventBridge | Amazon SQS |
| "coordinate multiple AWS services into a workflow" | AWS Step Functions | AWS CodePipeline |
| "send marketing emails to customers" | Amazon SES | Amazon SNS |
| "cloud-based contact center" | Amazon Connect | AWS Direct Connect |

The wrong options are usually the other services from this table, so the one word that fits only one of them is your best friend.

```exam-question
{
  "task": "3.8",
  "stem": "A photo website lets users upload pictures, and a second program resizes them. During busy hours pictures arrive faster than they can be resized, and some are lost. The company wants every picture to wait until the second program is ready for it. Which AWS service should it place between the two programs?",
  "cues": ["faster than they can be resized", "wait until the second program is ready"],
  "options": [
    { "text": "Amazon SNS", "why": "SNS would push every message at once, whether the program is ready or not. The rush would stay the same." },
    { "text": "Amazon SQS", "correct": true, "why": "A queue keeps each job until the resizing program asks for the next one, so busy hours only make the line longer." },
    { "text": "Amazon SES", "why": "SES sends emails. It doesn't connect two programs." },
    { "text": "Elastic Load Balancing", "why": "A load balancer spreads requests over servers that are ready now. It can't keep work for later." }
  ],
  "rule": "Work must wait until the receiver is ready: Amazon SQS."
}
```

The next one looks similar, but here nobody is waiting for their turn.

```exam-question
{
  "task": "3.8",
  "stem": "When a temperature sensor in a cold store reports a fault, the company wants to inform the technician by text message, the manager by email and a Lambda function, all at the same time and from a single message. Which AWS service should it use?",
  "cues": ["text message", "by email", "at the same time and from a single message"],
  "options": [
    { "text": "Amazon SQS", "why": "In a queue, each message is picked up by one worker. A queue doesn't send text messages or emails to people." },
    { "text": "AWS Step Functions", "why": "Step Functions runs steps in a set order. Here there is one message and three receivers." },
    { "text": "Amazon Connect", "why": "Connect is a contact center for service agents and their customers." },
    { "text": "Amazon SNS", "correct": true, "why": "The technician, the manager and the function all subscribe to one topic, and SNS pushes the message to each of them." }
  ],
  "rule": "One message to many receivers at once: Amazon SNS."
}
```

## Key takeaways

- Loosely coupled parts can fail or slow down without taking each other along.
- SQS keeps messages in a queue until one worker pulls them; SNS pushes one message to all subscribers.
- EventBridge sends events from AWS, other apps and your own code to targets, by rules or on a schedule.
- Step Functions runs a workflow of several steps in order.
- SES sends email to customers, and Amazon Connect is a contact center.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.8",
  "stem": "A company wants to start a cleanup function automatically whenever an Amazon EC2 instance changes its state to stopped. Which AWS service can match this event with a rule and send it to the function?",
  "cues": ["changes its state to stopped", "match this event with a rule"],
  "options": [
    { "text": "Amazon EventBridge", "correct": true, "why": "AWS services report changes like this one as events, and an EventBridge rule passes matching events to a target such as a Lambda function." },
    { "text": "Amazon SQS", "why": "A queue stores messages. It has no rules that watch for changes in AWS resources." },
    { "text": "AWS CloudTrail", "why": "CloudTrail records who made which call. It keeps the record but isn't the service that matches rules and starts functions." },
    { "text": "Amazon SES", "why": "SES sends email." }
  ],
  "rule": "Something happened in AWS and something else should start: Amazon EventBridge."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "An online bookstore wants to send designed order confirmations and a monthly newsletter by email to 500,000 customers from its own domain. Which AWS service is the BEST fit?",
  "cues": ["order confirmations and a monthly newsletter by email", "from its own domain"],
  "options": [
    { "text": "Amazon SNS", "why": "SNS can send short email notices to people who subscribed to a topic. It isn't made for designed emails from your own domain." },
    { "text": "Amazon Connect", "why": "Connect is for conversations between agents and customers, mainly by phone and chat." },
    { "text": "Amazon SES", "correct": true, "why": "SES is the email service for applications. Order confirmations and newsletters are its typical uses." },
    { "text": "Amazon EventBridge", "why": "EventBridge passes events between programs. It doesn't write to customers." }
  ],
  "rule": "Email to customers in large numbers: Amazon SES."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "A travel agency books a flight, then a hotel, then a rental car, each with its own Lambda function. If one booking fails, the earlier ones must be canceled. The agency wants to see at any time which step a booking has reached. Which AWS service should coordinate the functions?",
  "cues": ["then a hotel, then a rental car", "which step a booking has reached"],
  "options": [
    { "text": "Amazon SNS", "why": "SNS would tell all three functions at once. The order of the steps would be lost." },
    { "text": "AWS Step Functions", "correct": true, "why": "Step Functions runs steps in order, reacts when one fails and shows the state of every run." },
    { "text": "Amazon Kinesis", "why": "Kinesis takes in streams of data. It doesn't manage the steps of a booking." },
    { "text": "AWS Auto Scaling", "why": "Auto Scaling changes how many resources are running. It knows nothing about booking steps." }
  ],
  "rule": "Several steps in order, with a plan for failures: AWS Step Functions."
}
```
