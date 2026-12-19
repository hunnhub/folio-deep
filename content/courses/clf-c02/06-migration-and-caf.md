---
title: "Moving to AWS: the CAF and the 7 Rs"
description: "How a company plans its move to AWS: the six CAF perspectives and the outcomes AWS names, the 7 migration strategies told apart by how much they change, and the services that do the moving."
section: "Cloud Concepts"
order: 6
---

Picture an insurance company with 300 applications in a data center whose lease ends in two years. The CEO announces that everything is moving to AWS. The next morning, two very different questions land on the table.

The first is about the company, not the servers. Do people have the skills? Who controls the spending? Who keeps things secure and running once they are in the cloud? The second is about each of the 300 applications. Some nobody uses any more. One controls machines on a factory floor and cannot move. Most can be copied across as they are, and a few deserve to be rebuilt.

AWS has a framework for the first question, a list of seven answers for the second, and a set of services for the moving itself. Task 1.3 of the exam asks about all three.

> [!IDEA]
> The Cloud Adoption Framework checks that the whole organization is ready to move; the 7 Rs decide what happens to each application, and they differ by how much of the application changes.

## Is the company ready? The Cloud Adoption Framework

The **AWS Cloud Adoption Framework** (AWS CAF) is AWS's guidance, built from its experience and best practices, for helping an organization move to the cloud and get business results from it. It is not a service you switch on. It is a whitepaper and a way of planning, and its starting point is that moving to the cloud changes far more than the servers.

So the CAF looks at the organization from six angles, called **perspectives**. Each perspective is a group of capabilities owned by a group of people. The first three are about the organization: business, people and governance. The last three are about the technology: platform, security and operations. The tag on each card is who typically owns it, in AWS's words.

```concept-cards
{
  "title": "The six perspectives of the AWS CAF",
  "cards": [
    {
      "tag": "CEO, CFO, COO, CIO, CTO",
      "name": "Business",
      "body": "Makes sure cloud investments speed up the company's digital transformation and business outcomes: strategy, the business case, new cloud-enabled products, and value from data.",
      "cues": ["business case", "strategy", "business outcomes", "new revenue models"],
      "not": "Governance, which checks that the promised benefits are actually delivered, with risk and spend under control."
    },
    {
      "tag": "CIO, COO, CTO, leaders",
      "name": "People",
      "body": "The bridge between technology and business: culture, leadership, organization structure and the workforce. Cloud skills, training and helping people accept new ways of working all live here.",
      "cues": ["skills gap", "training", "culture", "organization structure"],
      "not": "Operations, which runs services day to day. People is about how humans and teams change."
    },
    {
      "tag": "CFO, CRO, CIO, CTO",
      "name": "Governance",
      "body": "Steers the cloud program to get the most benefit with the least risk: program and project management, benefits management, risk management, cloud financial management and data governance.",
      "cues": ["manage risk", "control cloud spend", "benefits realized", "program management"],
      "not": "Security, which protects data and workloads. Governance manages the risk and the money of the whole program."
    },
    {
      "tag": "CTO, architects",
      "name": "Platform",
      "body": "Builds an enterprise-grade, scalable, hybrid cloud environment, modernizes existing workloads and delivers new cloud-native ones: architecture, provisioning, modern development, CI/CD.",
      "cues": ["architecture", "hybrid cloud environment", "modernize workloads", "CI/CD pipelines"],
      "not": "Operations, which keeps the workloads healthy once they are running."
    },
    {
      "tag": "CISO, compliance, audit",
      "name": "Security",
      "body": "Achieves the confidentiality, integrity and availability of data and cloud workloads: identity and access management, threat detection, data protection, incident response.",
      "cues": ["confidentiality", "integrity", "identity and access", "threat detection"],
      "not": "Governance, which handles the business risk of the program, not the protection of data."
    },
    {
      "tag": "IT operations, SREs",
      "name": "Operations",
      "body": "Makes sure cloud services are delivered at the level the business needs: observability (monitoring), incident and problem management, change and release, patching, availability.",
      "cues": ["monitoring", "incident management", "service levels", "patching"],
      "not": "Platform, which builds the environment. Operations runs it day to day."
    }
  ]
}
```

Two pairs get mixed up. Governance and security both talk about risk: governance manages the risks of the transformation itself, such as overspending or benefits that never arrive, while security protects data and workloads. Platform and operations both sound technical: platform builds the environment, operations keeps it running at the level the business needs.

The exam guide also names four business outcomes that the CAF helps a company reach. A question may describe one and ask you to name it.

| Outcome, in the exam guide's words | What AWS means | The scenario says |
| --- | --- | --- |
| Reduced business risk | Better reliability, performance and security | "lower our risk profile", "fewer outages" |
| Improved environmental, social, and governance (ESG) performance | Insights that improve sustainability and corporate transparency | "sustainability goals", "carbon footprint" |
| Increased revenue | New products and services, new customers, new market segments | "enter new markets", "new revenue streams" |
| Increased operational efficiency | Lower operating costs, higher productivity, better employee and customer experience | "reduce operating costs", "more productive" |

**ESG** stands for environmental, social, and governance: how a company is judged on sustainability, on its effect on people, and on how it is run and reports. Don't let the word "governance" pull you towards the Governance perspective. A question about carbon or transparency is pointing at the ESG outcome.

> [!TIP]
> The exam also confuses the CAF with the Well-Architected Framework from lesson 05. The CAF is about an organization adopting the cloud: its people, processes and readiness. Well-Architected is about how one workload is designed, judged against six pillars.

> [!NOTE]
> The CAF whitepaper also describes four transformation domains (technology, process, organization, product) and four journey phases (envision, align, launch, scale). The exam guide does not list them, so recognize the names and spend your time on the perspectives.

## What happens to each application: the 7 Rs

Once the company is ready, every application needs a decision. AWS Prescriptive Guidance names seven **migration strategies**, known as the **7 Rs**: retire, retain, rehost, relocate, repurchase, replatform and refactor. The easiest way to keep them apart is to ask one question about each: how much of the application changes?

![The 7 Rs in rows, each with a five-square gauge of how much of the application changes. Retire and retain change nothing, relocate and rehost one square, replatform three, refactor all five. Repurchase sits below a dashed line, marked swapped: the application is replaced by a product you buy. Rehost, replatform and refactor are drawn in terracotta as the trio the exam mixes up.](/learn/clf-c02/06-seven-rs.svg)

Read the figure from top to bottom. Retire and retain move nothing: one switches the application off, the other leaves it where it is. Relocate and rehost move it without changing it. Replatform changes a little, and refactor changes the design itself. Repurchase sits apart because it doesn't change the application at all: it throws it away and buys a different product.

More change means more effort and time, and in return more of the cloud's benefits, such as automatic scaling or no servers to patch. That trade-off is why AWS recommends, for large migrations, moving first with rehost, relocate or replatform, and modernizing afterwards.

```concept-cards
{
  "title": "The 7 migration strategies",
  "cards": [
    {
      "tag": "Not moved",
      "name": "Retire",
      "body": "Switch the application off. Nobody uses it, it has no business value left, or another system already does its job, so decommissioning it is cheaper than moving it.",
      "cues": ["decommission", "no longer used", "shut down", "duplicate functionality"],
      "not": "Retain, where the application is still needed but stays where it is."
    },
    {
      "tag": "Not moved",
      "name": "Retain",
      "body": "Keep the application where it is, for now. Typical reasons: data residency or compliance, specialized hardware, a recent upgrade, or it simply isn't ready. It may be revisited later.",
      "cues": ["keep on premises", "not ready to migrate", "revisit later", "recently upgraded"],
      "not": "Retire, which ends the application for good."
    },
    {
      "tag": "Moved as is",
      "name": "Relocate",
      "body": "Move a whole platform of servers, such as a VMware environment, to a cloud version of the same platform in one go, with no new hardware, no rewriting and no change to how it is operated.",
      "cues": ["VMware", "hypervisor-level", "same platform in the cloud", "no change to operations"],
      "not": "Rehost, which moves individual servers onto Amazon EC2."
    },
    {
      "tag": "Moved as is",
      "name": "Rehost",
      "body": "Lift and shift: move servers to Amazon EC2 without changing the application. The fastest way to leave a data center at scale; optimizing comes after the move.",
      "cues": ["lift and shift", "without changes", "as quickly as possible", "move servers as they are"],
      "not": "Replatform, which makes a few changes on the way, such as a managed database."
    },
    {
      "tag": "Moved, a few changes",
      "name": "Replatform",
      "body": "Lift and reshape: move the application and make a few optimizations without changing its core architecture, for example moving its database to Amazon RDS so AWS handles patching and backups.",
      "cues": ["lift and reshape", "managed database", "a few optimizations", "keep the core architecture"],
      "not": "Rehost, which changes nothing, and refactor, which changes the design."
    },
    {
      "tag": "Rebuilt",
      "name": "Refactor",
      "body": "Re-architect: redesign the application to be cloud-native, for example splitting a monolith into microservices on serverless services. The most effort and cost, for the most agility and scale.",
      "cues": ["re-architect", "cloud-native", "microservices", "serverless"],
      "not": "Replatform, which changes the platform under the application, not its design."
    },
    {
      "tag": "Replaced",
      "name": "Repurchase",
      "body": "Drop and shop: replace the application with a different product, usually software as a service (SaaS) or the vendor's newer cloud version. You move the data, not the code.",
      "cues": ["drop and shop", "SaaS", "commercial product", "replace the license"],
      "not": "Refactor, where you rebuild your own application instead of buying one."
    }
  ]
}
```

**Rehost, replatform or refactor?** These three cause most of the mistakes, because all three move the application to AWS. Take one web shop: an application server and a MySQL database, each on its own machine. **Amazon RDS** is a managed database: AWS runs the server, the patches and the backups, and you keep the data and the queries. **Microservices** are small, independent pieces that together make up an application, and AWS Lambda runs code without any servers for you to manage. Lessons 20 and 23 cover these services properly.

| | Rehost | Replatform | Refactor |
| --- | --- | --- | --- |
| Application server | Copied to Amazon EC2 as it is | Copied to Amazon EC2 as it is | Split into microservices on AWS Lambda |
| Database | Copied to EC2 as it is | Moved to Amazon RDS | Redesigned, for example on Amazon DynamoDB |
| Code changes | None | None, or a few | Many |
| Effort | Least | A little more | Most |

Ask what changed. Nothing: rehost. The platform under the code, such as a managed database, a newer operating system or containers: replatform. The design of the application itself: refactor. When part of an application moves unchanged and part changes, name the strategy by the biggest change.

## The tools that do the moving

AWS splits a migration into three phases: assess (is it worth it, and what do we have?), mobilize (plan the work and get ready), and migrate (move each application, then modernize). Each migration service helps with one step, so the exam's job is to match a need to a tool.

| You need to | Use | Not to be confused with |
| --- | --- | --- |
| Build a business case: what would our servers cost on AWS? | Migration Evaluator | A mover; it only informs the decision |
| List servers, their usage, and which servers talk to which | AWS Application Discovery Service | Migration Hub, which shows that data but doesn't collect it |
| Track every application's migration in one place | AWS Migration Hub | The tools that actually move things |
| Copy servers to Amazon EC2 without changing them (rehost) | AWS Application Migration Service | DMS, which moves databases, not whole servers |
| Move a database while it keeps running | AWS Database Migration Service (AWS DMS) | Application Migration Service |
| Convert a database schema to a different engine | AWS Schema Conversion Tool (AWS SCT) | DMS, which moves the data once SCT has converted the schema |

Migration Evaluator is where migration meets money: it studies how your servers are actually used and projects what they would cost on AWS, including whether to bring your own licenses. Lesson 04 explains total cost of ownership (TCO) and licensing.

**Database replication** is the migration strategy the exam guide names, and it is what DMS does. A database is the hardest part to move because it never stops changing: orders keep arriving while you copy it. DMS handles this in two steps.

![AWS DMS sits between an Oracle database on premises, which users keep writing to, and Amazon Aurora PostgreSQL on AWS. DMS first does a full load, then copies every new change. Above it, AWS SCT converts the schema first, which is needed only because the engines differ. Below, the cutover points the application at Aurora with minutes of downtime.](/learn/clf-c02/06-database-replication.svg)

First, a full load copies everything. Then DMS keeps replicating every new change from the source to the target, while the source stays fully operational and users notice nothing. When the copy has caught up, you point the application at the new database. The downtime is that switch: minutes, instead of the hours a backup and restore would keep the database offline.

The figure also shows when SCT is needed. Moving MySQL to Amazon RDS for MySQL is a **homogeneous** migration, the same engine on both sides, and DMS can do it alone. Moving Oracle to Amazon Aurora PostgreSQL is **heterogeneous**: the engines speak different dialects, so SCT first converts the schema (the tables, views and stored code) for the new engine, and then DMS moves the data.

> [!NOTE]
> AWS has changed several of these services, but exam guide v1.3 still uses the names above, so answer with those. In the console you will find that AWS Migration Hub stopped accepting new customers in November 2025 and retires, together with Application Discovery Service, on 31 March 2027; new projects go to AWS Transform, an AI-driven migration service launched in May 2025. AWS Application Migration Service was renamed AWS Transform MGN in June 2026.

> [!NOTE]
> Older prep material pairs database replication with AWS Snowball, a rugged storage device AWS shipped to you so you could send terabytes to AWS by courier when the network was too slow. Exam guide v1.3 mentions only database replication, and the Snow Family is on neither of its service lists. AWS closed Snowball to new customers in November 2025 and ends support in commercial Regions on 31 December 2026; Snowmobile, the truck, was retired in 2024. If an old-style question asks how to move huge amounts of data offline, Snowball is the answer it expects.

## How the exam asks it

Questions on this lesson describe a situation and ask for a perspective, an outcome, a strategy or a tool. These words decide most of them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| skills, training, culture, organization structure | People perspective | Operations |
| benefits, risk, cloud spend, program management | Governance perspective | Security |
| architecture, hybrid environment, CI/CD | Platform perspective | Operations |
| monitoring, incidents, service levels, patching | Operations perspective | Platform |
| sustainability, carbon, transparency | Improved ESG performance | Governance perspective |
| no changes, as quickly as possible, lift and shift | Rehost | Replatform |
| managed database, a few optimizations | Replatform | Rehost |
| microservices, serverless, cloud-native | Refactor | Replatform |
| replace with SaaS, commercial product | Repurchase | Refactor |
| no users, duplicates another system | Retire | Retain |
| still needed, not ready, specialized hardware | Retain | Retire |
| database must stay online, minimal downtime | AWS DMS | Application Migration Service |
| different database engine | AWS SCT, then AWS DMS | DMS alone |
| business case, projected costs | Migration Evaluator | Application Discovery Service |
| servers, utilization, dependencies | Application Discovery Service | Migration Hub |

The classic strategy question gives you an application where part moves unchanged and part changes. Name it by the biggest change.

```exam-question
{
  "task": "1.3",
  "stem": "A company is moving an application to AWS. It will copy the application servers to Amazon EC2 as they are, but move its self-managed MySQL database to Amazon RDS so that AWS handles patching and backups. The application code will not change. Which migration strategy is this?",
  "cues": ["to Amazon RDS", "code will not change"],
  "options": [
    { "text": "Rehost", "why": "Rehost moves everything as it is. Moving the database onto a managed service changes the platform under the code, so this is more than lift and shift." },
    { "text": "Replatform", "correct": true, "why": "The code stays the same while the database moves to a managed service. A few optimizations without a redesign is replatform, lift and reshape." },
    { "text": "Refactor", "why": "Refactor redesigns the application, for example into microservices. Here the design and the code stay as they are." },
    { "text": "Repurchase", "why": "Repurchase replaces the application with a different product, such as SaaS. The company keeps its own application." }
  ],
  "rule": "Nothing changes: rehost. The platform under the code changes, such as a managed database: replatform. The design changes: refactor."
}
```

Perspective questions describe a worry and the people who have it. Match the worry, not the job titles, since several perspectives share owners.

```exam-question
{
  "task": "1.3",
  "stem": "A bank has started moving to AWS. Its leaders report that many employees lack cloud skills and resist the new ways of working, and that the IT department's structure no longer fits how teams will work. Which perspective of the AWS Cloud Adoption Framework (AWS CAF) addresses these concerns?",
  "cues": ["lack cloud skills", "resist the new ways of working", "structure"],
  "options": [
    { "text": "Governance", "why": "Governance steers the cloud program: benefits, risk and spend. It does not build skills or change culture." },
    { "text": "Operations", "why": "Operations runs cloud services at the level the business needs. Skills and culture are not its focus." },
    { "text": "People", "correct": true, "why": "Skills, culture, leadership and organization structure are the People perspective, the bridge between technology and business." },
    { "text": "Business", "why": "Business ties the cloud to the company's strategy and outcomes. Training and change management belong to People." }
  ],
  "rule": "Skills, training, culture or organization structure in a CAF question means the People perspective."
}
```

Database questions often come as Select TWO, pairing the two database tools.

```exam-question
{
  "task": "1.3",
  "stem": "A company wants to migrate its on-premises Oracle database to Amazon Aurora PostgreSQL. The database must keep serving the company's applications during the migration. Which AWS services should the company use?",
  "cues": ["Oracle", "Aurora PostgreSQL", "keep serving"],
  "options": [
    { "text": "AWS Schema Conversion Tool (AWS SCT)", "correct": true, "why": "Oracle and PostgreSQL are different engines, so the tables, views and stored code must be converted for the new engine first. SCT does that conversion." },
    { "text": "AWS Application Migration Service", "why": "It copies whole servers to EC2 as they are. It does not convert a database from one engine to another." },
    { "text": "AWS Database Migration Service (AWS DMS)", "correct": true, "why": "DMS copies the data and keeps replicating changes while the source stays live, so the applications keep working until the cutover." },
    { "text": "Migration Evaluator", "why": "Migration Evaluator builds a business case with projected costs before a migration. It moves nothing." },
    { "text": "AWS Application Discovery Service", "why": "It inventories servers and their dependencies to plan a migration. It does not convert or copy a database." }
  ],
  "rule": "Same engine: DMS alone. Different engines: SCT converts the schema, then DMS moves the data and keeps it in sync."
}
```

## Key takeaways

- The AWS CAF checks an organization's readiness for the cloud through six perspectives: business, people and governance on the organization side, and platform, security and operations on the technology side.
- The exam guide names four CAF outcomes: reduced business risk, improved ESG performance, increased revenue and increased operational efficiency.
- The 7 Rs are retire, retain, rehost, relocate, repurchase, replatform and refactor, and they differ by how much of the application changes.
- Rehost changes nothing, replatform changes the platform under the code (such as a managed database), and refactor changes the design itself.
- Migration Evaluator builds the business case, Application Discovery Service finds what you have, Migration Hub tracks progress, Application Migration Service moves servers, and DMS moves databases, with SCT converting the schema when the engines differ.
- Database replication with DMS keeps the source database live during the copy, so the final switch takes minutes.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.3",
  "stem": "A manufacturer publishes a yearly sustainability report. Its board expects the move to AWS to help lower the company's carbon footprint and make its reporting more transparent. Which business outcome of the AWS Cloud Adoption Framework (AWS CAF) does this match?",
  "cues": ["sustainability report", "carbon footprint", "transparent"],
  "options": [
    { "text": "Increased revenue", "why": "Revenue comes from new products, customers and markets. The board's goal is environmental performance and transparent reporting." },
    { "text": "Increased operational efficiency", "why": "Efficiency is about lower operating costs and higher productivity. Carbon and transparency point to a different outcome." },
    { "text": "Reduced business risk", "why": "Risk falls through better reliability, performance and security. Nothing in the scenario is about risk." },
    { "text": "Improved environmental, social, and governance (ESG) performance", "correct": true, "why": "Sustainability and corporate transparency are exactly what AWS describes under ESG performance." }
  ],
  "rule": "Sustainability, carbon or transparency in a CAF question means improved ESG performance."
}
```

```exam-question
{
  "task": "1.3",
  "stem": "During its migration assessment, a company finds an application that controls specialized machines on its factory floor. The machines have no equivalent in the cloud, so the company decides to keep the application in its own data center and look at it again in two years. Which migration strategy is this?",
  "cues": ["no equivalent in the cloud", "keep the application", "look at it again"],
  "options": [
    { "text": "Retain", "correct": true, "why": "Keeping an application where it is, for now, because of a dependency such as specialized hardware, is retain. Revisiting it later is typical." },
    { "text": "Retire", "why": "Retire switches the application off for good. This one is still needed to run the factory." },
    { "text": "Rehost", "why": "Rehost moves the application to Amazon EC2. The company decided not to move it." },
    { "text": "Relocate", "why": "Relocate moves a whole platform to the cloud unchanged. Nothing is being moved here." }
  ],
  "rule": "Still needed but staying put: retain. Not needed at all: retire."
}
```

```exam-question
{
  "task": "1.3",
  "stem": "Before it plans the order of its migration, a company needs a list of its on-premises servers, how much CPU and memory each one uses, and which servers communicate with each other. Which AWS service collects this information?",
  "cues": ["list of its on-premises servers", "communicate with each other"],
  "options": [
    { "text": "AWS Migration Hub", "why": "Migration Hub is where discovered servers are shown and migrations are tracked. The collecting is done by Application Discovery Service." },
    { "text": "AWS Application Discovery Service", "correct": true, "why": "It collects configuration, usage and network connection data from on-premises servers, so servers that talk to each other can be moved together." },
    { "text": "Migration Evaluator", "why": "Migration Evaluator uses inventory data to build a business case with projected AWS costs. Mapping which servers talk to each other to plan the move is Discovery Service's job." },
    { "text": "AWS Database Migration Service (AWS DMS)", "why": "DMS moves databases. It does not inventory servers or map their connections." }
  ],
  "rule": "Find what you have: Application Discovery Service. Price the move: Migration Evaluator. Track the move: Migration Hub."
}
```
