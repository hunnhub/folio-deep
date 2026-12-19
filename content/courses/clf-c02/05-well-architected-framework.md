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

## The six pillars and their design principles

Each pillar is one question you ask about a workload. In AWS's order they are operational excellence, security, reliability, performance efficiency, cost optimization and sustainability, and the exam uses exactly these names. Sustainability was added in December 2021, so older material lists only five. Read each card's "Exam says" line: those phrases point at the pillar.

```concept-cards
{
  "title": "The six pillars of the AWS Well-Architected Framework",
  "cards": [
    {
      "tag": "Run it",
      "name": "Operational excellence",
      "body": "Running the workload well and getting better at it: observe how it behaves, define operations as code, ship small reversible changes, respond to events with runbooks, and learn from every incident.",
      "cues": ["operations as code", "small, reversible changes", "runbooks", "learn from operational events"],
      "not": "Reliability. Operational excellence is how people and processes run the workload; reliability is how the workload itself survives failure."
    },
    {
      "tag": "Protect it",
      "name": "Security",
      "body": "Protecting data, systems and assets: control who can access what and under which conditions, keep a trace of every action, encrypt data, apply controls at every layer, and be ready for security events.",
      "cues": ["least privilege", "traceability", "encryption in transit and at rest", "security at all layers"],
      "not": "Reliability. Keeping the wrong people out is security; surviving a failed server is reliability."
    },
    {
      "tag": "Keep it up",
      "name": "Reliability",
      "body": "The workload does its job correctly and consistently, and recovers from failures with minimal impact: no single point of failure, automatic recovery, tested restore procedures, changes made through automation.",
      "cues": ["recover from failure", "test recovery procedures", "scale horizontally", "no single point of failure"],
      "not": "Performance efficiency. Reliability asks whether it stays up; performance efficiency asks whether it stays fast for what it uses."
    },
    {
      "tag": "Keep it fast",
      "name": "Performance efficiency",
      "body": "Use computing resources efficiently to meet requirements, and keep that efficiency as demand and technology change: pick the right resource type, use managed services, deploy close to users, experiment often.",
      "cues": ["right instance type", "lower latency", "experiment more often", "mechanical sympathy"],
      "not": "Cost optimization. The right resource for speed is performance efficiency; the cheapest resource that meets the need is cost optimization."
    },
    {
      "tag": "Spend well",
      "name": "Cost optimization",
      "body": "Deliver business value at the lowest price point: pay only for what you consume, measure cost against business outcomes, attribute spending to the teams that cause it, and remove cost that no longer earns its place.",
      "cues": ["lowest price point", "consumption model", "cost allocation", "Cloud Financial Management"],
      "not": "Sustainability. Switching off idle servers saves money and energy; the goal stated in the question decides."
    },
    {
      "tag": "Use less",
      "name": "Sustainability",
      "body": "Reduce the energy and resources a workload consumes, and the impact of running it: measure your impact, set goals, maximize utilization, adopt more efficient hardware, and keep only the data you need.",
      "cues": ["environmental impact", "energy consumption", "maximize utilization", "carbon footprint"],
      "not": "Cost optimization, which is about the bill. Sustainability is about energy and resources, even when the bill stays the same."
    }
  ]
}
```

Each pillar has its own design principles, and the exam quotes them in stems such as "Which design principle of the reliability pillar...". You don't need them word for word; you need to know which pillar each belongs to.

> [!NOTE]
> AWS reorganized the framework on November 16, 2026, and reworded or replaced several principles. Exam guide 1.3 came out before that, so questions may use the older names in the right-hand column. Old and new names point at the same pillar.

| Pillar | Design principles, as AWS names them now | Older names you may meet |
| --- | --- | --- |
| Operational excellence | Implement observability for actionable insights; safely automate where possible; make frequent, small, reversible changes; refine operations frequently; anticipate failure; learn from all operational events and metrics; use managed services | Perform operations as code; organize teams around business outcomes |
| Security | Implement a strong identity foundation; maintain traceability; apply security at all layers; automate security best practices; protect data in transit and at rest; keep people away from data; prepare for security events | Enable traceability |
| Reliability | Automatically recover from failure; test recovery procedures; scale horizontally to increase aggregate workload availability; stop guessing capacity; manage change through automation | Manage change in automation |
| Performance efficiency | Use managed services to reduce operational complexity; deploy workloads closer to your customers; build scalable architectures; experiment more often; consider mechanical sympathy; design for change and variable demand | Democratize advanced technologies; go global in minutes; use serverless architectures |
| Cost optimization | Implement Cloud Financial Management; adopt a consumption model; measure business outcomes relative to costs; use managed services and automation; implement granular cost allocation | Measure overall efficiency; stop spending money on undifferentiated heavy lifting; analyze and attribute expenditure |
| Sustainability | Understand your impact; establish sustainability goals; maximize utilization; anticipate and adopt new, more efficient hardware and software offerings; align computational approach to problem complexity; minimize the footprint of data and its processing | Use managed services; reduce the downstream impact of your cloud workloads |

A few principles sit where you would not expect them, and the exam uses exactly those:

- Anticipate failure sounds like reliability, but it is operational excellence: the team rehearses failure scenarios and tests its own response.
- Stop guessing capacity appears twice: as a general principle, and in reliability, because running out of capacity is a common cause of failure.
- Use managed services appears in three pillars. The stated goal picks one: less to operate is operational excellence, specialist technology delivered as a service is performance efficiency, lower cost is cost optimization.
- Go global in minutes (now "deploy workloads closer to your customers") is performance efficiency, because the point is lower latency.
- Maximize utilization is sustainability: one server at 60% busy uses less energy than two at 30%.

## Telling look-alike pillars apart

Most pillar questions are easy until two pillars both fit. Usually the action in the scenario serves several pillars at once, and the goal decides. These are the three pairs the exam leans on.

![Three scenarios, each split into two pillars by its goal. Traffic triples on launch day: staying up and recovering is reliability, staying fast for the resources used is performance efficiency. Idle servers switched off: for a smaller bill it is cost optimization, for less energy it is sustainability. A failure at 3 a.m.: how people detect, respond and learn is operational excellence, how the system heals itself is reliability.](/learn/clf-c02/05-pillar-pairs.svg)

**Reliability or performance efficiency?** Both come up when traffic grows. Reliability asks whether the workload keeps doing its job and recovers when something breaks: no single point of failure, automatic recovery, tested backups. Performance efficiency asks whether it stays fast for the resources it uses: the right instance type, caching, serving users from nearby. Failure, outage, recovery or availability in the stem means reliability. Latency, speed or choosing a resource type means performance efficiency. Lesson 03 explains high availability, fault tolerance and elasticity, the concepts the reliability pillar builds on.

**Cost optimization or sustainability?** Switching off idle servers or picking a smaller one saves money and energy at the same time, so read the goal. A lower bill, paying only for use, or charging costs back to teams is cost optimization. Environmental impact, energy, emissions or fewer resources per transaction is sustainability. A pricing discount is pure cost optimization: the servers run, and draw power, exactly as before. Lesson 04 covers the economics behind the bill; here cost optimization is a set of design principles.

**Operational excellence or reliability?** Both care about failure. Operational excellence is people and process: how the team deploys, watches, responds and learns, with runbooks, small reversible changes and lessons shared after each incident. Reliability is the system: how the workload itself survives and recovers. "Engineers follow a runbook" is operational excellence; "the application keeps running when a server fails" is reliability.

Security is rarely confused, because its trigger words are distinctive: least privilege, encryption, traceability. The security services themselves come in lessons 10 to 16; for this exam objective, its principles are enough.

> [!TIP]
> When two pillars fit, find the phrase that states what the company wants. "To reduce costs" and "to reduce its environmental impact" can describe the same action, and they have different answers.

## The AWS Well-Architected Tool

The framework is a document. The **AWS Well-Architected Tool** is the AWS service for applying it: a service in the AWS Management Console, at no additional charge, where you review a workload against the framework's best practices.

![The review loop in the AWS Well-Architected Tool: describe the workload, answer the framework's questions pillar by pillar, get a list of high and medium risk issues, then follow the improvement plan and save a milestone. After changes the review repeats, and milestones show the progress.](/learn/clf-c02/05-review-loop.svg)

You describe a workload, then answer the framework's questions for each pillar. The Tool compares your answers with the best practices and lists the gaps as **high risk issues**, choices that could significantly harm the business, and medium risk issues, which matter less, then builds an improvement plan to fix them. After making changes you save a **milestone**, a snapshot of the workload's state, so the next review can show progress.

The questions come from a lens: the AWS Well-Architected Framework Lens is applied to every workload, and you can add AWS's lenses for particular kinds of workload or write custom lenses for your own standards.

The usual distractor is AWS Trusted Advisor. Trusted Advisor runs automated checks across your whole account and flags specific problems, such as idle resources or security settings left open. The Well-Architected Tool is a guided review of one workload, where people answer questions about its design. Lessons 30 and 35 return to both.

## How the exam asks it

Pillar questions describe what a company wants and ask which pillar, design principle or tool fits. Map the trigger words:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "recover from failure", "keep running if a component fails", "test recovery procedures" | Reliability | Performance efficiency, which is about speed, not survival |
| "right instance type", "lower latency for users", "experiment with configurations" | Performance efficiency | Cost optimization, when the goal is speed rather than price |
| "operations as code", "small, reversible changes", "runbooks", "learn from incidents" | Operational excellence | Reliability: the subject is the team's process, not the system |
| "least privilege", "traceability", "encrypt data in transit and at rest" | Security | Reliability: keeping attackers out is not the same as surviving failure |
| "lowest price point", "pay only for what you use", "attribute costs to teams" | Cost optimization | Sustainability, when the stated goal is energy |
| "environmental impact", "energy", "maximize utilization", "carbon footprint" | Sustainability | Cost optimization, when the stated goal is the bill |
| "review a workload against best practices", "high risk issues", "milestones" | AWS Well-Architected Tool | AWS Trusted Advisor, which runs automated checks across the account |
| "prepare the organization for the cloud", "people and governance" | AWS Cloud Adoption Framework (lesson 06) | The Well-Architected Framework, which reviews one workload |

Here is the classic version, with two tempting answers.

```exam-question
{
  "task": "1.2",
  "stem": "A company runs its order-processing application on one large server. When that server failed last month, orders stopped for six hours. The company now wants the application to keep running when a single server fails. Which pillar of the AWS Well-Architected Framework does this requirement belong to?",
  "cues": ["server failed", "keep running when a single server fails"],
  "options": [
    { "text": "Performance efficiency", "why": "Tempting, because replacing one big server with several sounds like a performance change. But the goal is to keep working through a failure, not to be faster or use resources more efficiently." },
    { "text": "Operational excellence", "why": "Operational excellence is how the team runs the workload: runbooks, safe deployments, learning from incidents. This requirement is about the system itself surviving a failure." },
    { "text": "Reliability", "correct": true, "why": "Keeping the application running when one component fails is reliability. One of its design principles is to scale horizontally: several smaller servers, so no single failure stops the workload." },
    { "text": "Cost optimization", "why": "Nothing in the requirement is about spending. Running several servers instead of one may even cost a little more." }
  ],
  "rule": "Surviving or recovering from a failure is reliability. Staying fast for the resources used is performance efficiency."
}
```

The cost and sustainability pair often comes as multiple response. Look for actions that use less, not ones that pay less.

```exam-question
{
  "task": "1.2",
  "stem": "A company has committed to reducing the environmental impact of its workloads on AWS. Which actions align with the sustainability pillar of the AWS Well-Architected Framework?",
  "cues": ["environmental impact"],
  "options": [
    { "text": "Buy a commitment discount to lower the hourly price of its servers.", "why": "A discount lowers the bill, but the servers run and use energy exactly as before. That is cost optimization." },
    { "text": "Move work from many lightly used servers onto fewer, busier ones.", "correct": true, "why": "This is maximize utilization. Every running server draws baseline power, so one server at 60% busy uses less energy than two at 30%." },
    { "text": "Encrypt all stored data with keys the company controls.", "why": "Encryption protects data, which is the security pillar. It does nothing to reduce energy or hardware." },
    { "text": "Delete stored data that no longer has a business purpose.", "correct": true, "why": "This is minimize the footprint of data. Data kept for no reason still uses storage, copies and backups, all on powered hardware." },
    { "text": "Run a standby copy of the database in a second location.", "why": "A standby copy improves reliability. It adds resources rather than removing them." }
  ],
  "rule": "Using fewer resources for the same work is sustainability. Paying less for the same resources is cost optimization."
}
```

## Key takeaways

- The Well-Architected Framework is AWS's set of best practices for designing, running and reviewing a workload, and a review is a constructive conversation, not an audit.
- The six pillars, in AWS's words, are operational excellence, security, reliability, performance efficiency, cost optimization and sustainability.
- When two pillars fit, the stated goal decides: surviving failure is reliability, speed for the resources used is performance efficiency, a smaller bill is cost optimization, less energy is sustainability, and people and process are operational excellence.
- Security and operational excellence are generally not traded off against the other pillars.
- The AWS Well-Architected Tool is a console service, at no additional charge, that reviews one workload against the framework and lists high and medium risk issues with an improvement plan.
- Well-Architected is about building and reviewing a workload; the Cloud Adoption Framework is about an organization planning its move to the cloud.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.2",
  "stem": "After every incident, a company's operations team writes down what happened, why it happened and what to change, then shares the lessons with all of its engineering teams. Which pillar of the AWS Well-Architected Framework does this practice support?",
  "cues": ["writes down what happened", "shares the lessons"],
  "options": [
    { "text": "Operational excellence", "correct": true, "why": "Learning from all operational events and sharing the lessons across teams is an operational excellence design principle. It is about how people improve the way they run workloads." },
    { "text": "Reliability", "why": "Tempting, because incidents are involved. But the practice is a team's learning process, not a design that keeps the workload running through a failure." },
    { "text": "Security", "why": "Security incidents deserve the same treatment, but nothing here is about access, data protection or traceability." },
    { "text": "Performance efficiency", "why": "Performance efficiency is about using resources efficiently to stay fast. Writing up incidents changes no resources." }
  ],
  "rule": "People and process (runbooks, reviews, lessons learned) point to operational excellence, even when the trigger is a failure."
}
```

```exam-question
{
  "task": "1.2",
  "stem": "A company wants to review its new payment application against the best practices of the AWS Well-Architected Framework, record the risks it finds, and track its progress across later reviews. Which AWS service should the company use?",
  "cues": ["review its new payment application", "track its progress across later reviews"],
  "options": [
    { "text": "AWS Trusted Advisor", "why": "Trusted Advisor runs automated checks across the account, such as idle resources or open security settings. It does not walk through the framework's questions for one workload or keep milestones." },
    { "text": "AWS Config", "why": "Config records how resources are configured and checks those settings against rules. It does not review a workload's design pillar by pillar." },
    { "text": "AWS Cloud Adoption Framework", "why": "The CAF is guidance for an organization planning its move to the cloud. It is not a service, and it does not review one application." },
    { "text": "AWS Well-Architected Tool", "correct": true, "why": "The Tool reviews a workload against the framework's questions, lists high and medium risk issues with an improvement plan, and saves milestones to track progress." }
  ],
  "rule": "Reviewing a workload against the six pillars is the Well-Architected Tool. Automated checks across the account are Trusted Advisor."
}
```

```exam-question
{
  "task": "1.2",
  "stem": "A company wants to test its application at full production size before launch. On premises, buying that much hardware for two weeks of testing was never affordable. Which design principle of the AWS Well-Architected Framework does the cloud make possible here?",
  "cues": ["full production size", "two weeks of testing"],
  "options": [
    { "text": "Stop guessing your capacity needs", "why": "This is about sizing the live workload to real demand. The scenario is about a temporary test environment." },
    { "text": "Test systems at production scale", "correct": true, "why": "In the cloud you can build a production-size test environment on demand, run the tests and delete it, paying only while it runs." },
    { "text": "Improve through game days", "why": "Game days simulate events such as failures so teams can practice their response. They are not about the size of a test environment." },
    { "text": "Drive architectures using data", "why": "This is about measuring how design choices affect the workload. It does not solve the cost of a full-size test." }
  ],
  "rule": "A full-size environment for a short test, paid for only while it runs, is test systems at production scale."
}
```
