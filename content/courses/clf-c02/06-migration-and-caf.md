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
