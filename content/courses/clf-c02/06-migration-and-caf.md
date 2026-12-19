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
