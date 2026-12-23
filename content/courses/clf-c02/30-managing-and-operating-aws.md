---
title: "Managing and operating AWS"
description: "Which AWS tool patches a fleet of servers, offers approved products, counts licenses, raises limits, finds oversized servers or tells you that AWS itself has a problem."
section: "Data, AI and More Services"
order: 30
---

Four people run the IT of a hotel chain. They look after 300 servers in twelve AWS accounts, and on Monday at nine the messages start. A security hole has been found, so all 300 servers need a patch by Friday. Marketing wants a test website, today. The auditor asks how many Windows licenses are in use. A new hotel can't start its servers, because AWS says a limit has been reached. And the booking page is slow: is it our fault, or does AWS have a problem?

None of this builds anything new. It is the daily work of keeping things running, and the exam guide lists more than fifteen services for it under "management and governance". You know several of them from earlier lessons.

That sounds like a lot of names. But each one answers a plain question, like those on Monday morning, and once you have the question, you have the service.

> [!IDEA]
> These tools differ in what they look at or change. Systems Manager works on your servers, Service Catalog on what people may launch, Service Quotas on your limits, Compute Optimizer on sizes, and the Health Dashboard looks at AWS itself.

## Working on hundreds of servers

Logging in to 300 servers one after the other would take the four of them until Easter. **AWS Systems Manager** lets them do it from one place. A small program called an agent runs on each server and takes instructions. It works for EC2 instances and also for servers in the hotels' own cellars.

![AWS Systems Manager in the middle controls many servers at once, EC2 instances in AWS as well as servers in a company's own building. Four of its tools are shown: Patch Manager installs updates, Run Command runs one command everywhere, Session Manager opens a shell without open ports, and Parameter Store keeps settings.](/learn/clf-c02/30-one-place-many-servers.svg)

It is a toolbox, and four of its tools are worth knowing:

- **Patch Manager** installs updates on whole groups of servers, on a schedule. That is the answer to the first message.
- **Run Command** runs one command on many servers at once.
- **Session Manager** opens a command line on a server from the browser. No SSH port has to be open and no key has to be handed around, which makes it the safer way in.
- **Parameter Store** keeps settings that programs need, as you saw in [lesson 12](/learn/clf-c02/12-root-mfa-and-identity-center).

From [lesson 10](/learn/clf-c02/10-shared-responsibility) you know that patching EC2 is the customer's job. Systems Manager doesn't change that. It makes the job bearable.

## Letting people help themselves, within limits

The next three messages are about rules: what may be launched, how many licenses are used, and how much is allowed.

**AWS Service Catalog** is a shop window with approved products. The IT team prepares a test website once, as a template, and puts it in the catalog. Marketing picks it and launches it without asking anybody, and can't launch anything that isn't on the list. Behind most products is an **AWS CloudFormation** template, the text file from [lesson 09](/learn/clf-c02/09-ways-to-use-aws) that describes infrastructure.

**AWS License Manager** counts software licenses from vendors such as Microsoft and Oracle, in AWS and in your own building. It can stop a launch that would use more licenses than the company has bought.

**Service Quotas** is the place for limits. AWS sets a **quota** on many things in an account, for example how many processors your running EC2 instances may use in a Region. Quotas protect new customers from huge bills by mistake. In Service Quotas you see them all and ask for a higher value. For the new hotel, that is one form, and AWS may take some time to approve it.

> [!TIP]
> "Service limits" and "service quotas" are the same thing. If a question says that a launch fails because a limit was reached, somebody has to request an increase in Service Quotas.

Two more tools set rules at a larger scale. **AWS Control Tower** sets up many accounts with good rules from the first day, as [lesson 15](/learn/clf-c02/15-logging-auditing-governance) showed. **AWS Auto Scaling** keeps the amount of capacity right. [Lesson 19](/learn/clf-c02/19-scaling-and-load-balancing) did that for EC2 instances. AWS Auto Scaling does it for several services from one plan, including DynamoDB tables and Aurora read replicas.

## Four kinds of advice

Some tools change nothing. They look at something and tell you what they found. The exam likes to put them next to each other in one question, so remember **what each one looks at**.

![Four tools that give advice and what each one looks at. AWS Trusted Advisor looks at your whole account: cost, security, limits. AWS Compute Optimizer looks at the size of your resources. The AWS Well-Architected Tool looks at the design of one workload. The AWS Health Dashboard looks at AWS itself: outages and planned maintenance.](/learn/clf-c02/30-four-kinds-of-advice.svg)

**AWS Trusted Advisor** checks your whole account against good practice: idle resources, open ports, limits that are nearly reached.

**AWS Compute Optimizer** looks at how hard your resources really work, for example EC2 instances and EBS volumes, and recommends better sizes. This is the rightsizing of [lesson 04](/learn/clf-c02/04-cloud-economics).

The **AWS Well-Architected Tool** looks at the design of one workload. People answer its questions, and it lists the risks, as in [lesson 05](/learn/clf-c02/05-well-architected-framework).

The **AWS Health Dashboard** looks at AWS itself. It has two views. One shows the state of all AWS services, for everyone. The other shows only the events that touch **your** account, such as "this server will be restarted for maintenance on Thursday". When the booking page is slow, the team opens it first. If AWS has a problem in their Region, it says so there.

```concept-cards
{
  "title": "The Monday questions and their services",
  "cards": [
    {
      "tag": "Patch all servers",
      "name": "AWS Systems Manager",
      "body": "One place to view and operate many servers: patch them, run commands, open a session, store settings.",
      "cues": ["patch a fleet", "run commands remotely", "operational tasks"],
      "not": "AWS Config, which records settings but doesn't install patches."
    },
    {
      "tag": "Approved products",
      "name": "AWS Service Catalog",
      "body": "A catalog of IT products the company has approved. Teams launch them on their own.",
      "cues": ["approved IT services", "self-service", "portfolio"],
      "not": "AWS Marketplace, which sells software from other companies."
    },
    {
      "tag": "Count licenses",
      "name": "AWS License Manager",
      "body": "Tracks software licenses from vendors and stops use beyond what was bought.",
      "cues": ["software licenses", "Microsoft, Oracle, SAP", "license compliance"],
      "not": "AWS Artifact, for compliance reports."
    },
    {
      "tag": "Raise a limit",
      "name": "Service Quotas",
      "body": "Shows the limits of your account for AWS services and takes requests to raise them.",
      "cues": ["limit reached", "request an increase"],
      "not": "Trusted Advisor, which warns that a limit is close but doesn't raise it."
    },
    {
      "tag": "Right size",
      "name": "AWS Compute Optimizer",
      "body": "Studies real use and recommends better sizes for resources such as EC2 instances.",
      "cues": ["rightsizing recommendations", "over-provisioned"],
      "not": "AWS Auto Scaling, which changes the number and not the size."
    },
    {
      "tag": "Is AWS down?",
      "name": "AWS Health Dashboard",
      "body": "Shows the state of AWS services and the events that affect your own account.",
      "cues": ["service events", "scheduled maintenance", "affects your account"],
      "not": "Amazon CloudWatch, which watches your own resources."
    }
  ]
}
```

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "patch EC2 instances and on-premises servers" | AWS Systems Manager | Amazon Inspector, which finds holes but doesn't close them |
| "let teams launch only approved products" | AWS Service Catalog | AWS Marketplace |
| "track licenses from software vendors" | AWS License Manager | AWS Artifact |
| "request a limit increase" | Service Quotas | AWS Trusted Advisor |
| "recommend the right instance size" | AWS Compute Optimizer | AWS Auto Scaling |
| "planned maintenance that affects our resources" | AWS Health Dashboard | Amazon CloudWatch |

Ask first whether the company wants to **do** something or to **know** something. That removes half of the options.

```exam-question
{
  "task": "3.1",
  "stem": "A company runs 150 Amazon EC2 instances and 60 servers in its own data center. It wants to install operating system updates on all of them on a schedule, from one place. Which AWS service should it use?",
  "cues": ["servers in its own data center", "install operating system updates", "from one place"],
  "options": [
    { "text": "Amazon Inspector", "why": "Inspector finds instances with known security holes. It reports them but doesn't install the updates." },
    { "text": "AWS Systems Manager", "correct": true, "why": "Patch Manager, one of its tools, installs updates on groups of servers on a schedule, in AWS and on premises." },
    { "text": "AWS Health Dashboard", "why": "The Health Dashboard shows problems and maintenance of AWS services. It doesn't touch your operating systems." },
    { "text": "AWS CloudFormation", "why": "CloudFormation creates infrastructure from templates. It isn't a tool for monthly updates on running servers." }
  ],
  "rule": "Patch and operate many servers from one place: AWS Systems Manager."
}
```

This one is about wanting to know something.

```exam-question
{
  "task": "4.3",
  "stem": "Users report that an application has been unreliable for twenty minutes. The operations team wants to know whether an event in an AWS service is affecting the resources in the company's own account. Where should the team look?",
  "cues": ["an event in an AWS service", "the company's own account"],
  "options": [
    { "text": "AWS Compute Optimizer", "why": "It recommends sizes based on past use. It knows nothing about current events in AWS services." },
    { "text": "AWS Well-Architected Tool", "why": "It reviews the design of a workload, which is useful after the problem and not during it." },
    { "text": "AWS Service Catalog", "why": "It offers approved products to launch." },
    { "text": "AWS Health Dashboard", "correct": true, "why": "It shows events in AWS services, with a view of those that affect your own account." }
  ],
  "rule": "Is it AWS, and does it affect us? The AWS Health Dashboard."
}
```

## Key takeaways

- Systems Manager operates many servers from one place: patches, commands, sessions and settings.
- Service Catalog lets people launch approved products, and License Manager keeps count of software licenses.
- Service Quotas shows your limits and takes requests to raise them.
- Trusted Advisor looks at your account, Compute Optimizer at sizes, the Well-Architected Tool at one design.
- The Health Dashboard looks at AWS itself and at the events that affect your account.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.1",
  "stem": "A company wants its project teams to create standard environments on their own, but only from a list of products that the IT department has approved. Which AWS service should it use?",
  "cues": ["on their own", "only from a list of products", "approved"],
  "options": [
    { "text": "AWS Service Catalog", "correct": true, "why": "Service Catalog lets a company offer approved products that teams can launch themselves." },
    { "text": "AWS Marketplace", "why": "Marketplace sells software from many vendors. It isn't a list of the company's own approved environments." },
    { "text": "AWS Compute Optimizer", "why": "It recommends sizes for resources that already exist." },
    { "text": "Service Quotas", "why": "Quotas limit how much can be used, not which products a team may choose." }
  ],
  "rule": "Self-service from an approved list: AWS Service Catalog."
}
```

```exam-question
{
  "task": "3.1",
  "stem": "A company tries to start more Amazon EC2 instances for a campaign, and AWS answers that the account has reached its limit for the Region. What should the company do?",
  "cues": ["reached its limit for the Region"],
  "options": [
    { "text": "Open the AWS Health Dashboard and wait for the event to end.", "why": "A limit isn't an outage. Waiting would change nothing." },
    { "text": "Buy a software license in AWS License Manager.", "why": "License Manager tracks licenses of software vendors. EC2 limits have nothing to do with it." },
    { "text": "Request a higher value in Service Quotas.", "correct": true, "why": "Service Quotas shows the limits of an account and is the place to ask for an increase." },
    { "text": "Review the workload in the AWS Well-Architected Tool.", "why": "A design review can be useful, but it doesn't raise a limit." }
  ],
  "rule": "A limit stands in the way: request an increase in Service Quotas."
}
```

```exam-question
{
  "task": "1.4",
  "stem": "A company suspects that many of its Amazon EC2 instances are larger than necessary. It wants recommendations for better sizes, based on how the instances have really been used. Which AWS service provides them?",
  "cues": ["larger than necessary", "recommendations for better sizes"],
  "options": [
    { "text": "AWS Auto Scaling", "why": "Auto Scaling adds and removes capacity as demand changes. It doesn't recommend a better instance size." },
    { "text": "AWS Compute Optimizer", "correct": true, "why": "It studies how resources are used and says which are too large, too small or just right." },
    { "text": "AWS Systems Manager", "why": "Systems Manager operates servers, for example by patching them. Size recommendations are not its job." },
    { "text": "AWS Control Tower", "why": "Control Tower sets up and governs many accounts." }
  ],
  "rule": "Which size would fit better? AWS Compute Optimizer."
}
```
