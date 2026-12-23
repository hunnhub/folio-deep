---
title: "Support plans and where to get help"
description: "What each AWS Support plan adds and how fast it answers, where to read, ask, hire or report, what AWS Partners and AWS Marketplace are for, and which tools warn you early."
section: "Billing, Pricing and Support"
order: 35
---

A ferry company connects eight islands with the mainland. In spring it moved its booking and boarding system to AWS. On the first Saturday of the summer holidays, at twenty to six in the morning, the boarding scanners stop working. Nine hundred people stand on the quay, and the first ship leaves at seven.

The three people in IT sign in to AWS and look for help. They want to write that their database can't be reached, but the form doesn't let them. They may ask about their bill. For a technical problem, their plan has nobody. They find the mistake on their own at ten past nine, after two canceled sailings.

On Monday the director has two questions. Who at AWS would have answered, and how fast, if we had paid for it? And where can three people get help on all the days when nothing is on fire?

> [!IDEA]
> A support plan decides who at AWS answers you and how fast. For everything else, first ask what you need: something to read, somebody to ask, somebody to do the work, or somewhere to report abuse.

## Four plans, each a step higher

Every AWS account has a support plan, even if nobody chose one. It starts with Basic Support, which is included. The other three cost money every month, and each contains what the one below it has.

![The four AWS Support plans drawn as steps, each one resting on the plans below it. Basic Support at the bottom: help with bills and quotas, the Health Dashboard, documentation and community, but no technical cases. Business Support+ adds technical cases at any hour, all Trusted Advisor checks and the AWS Health API, with a first answer within 30 minutes when a critical system is down. Enterprise Support adds a Technical Account Manager and design reviews, within 15 minutes. Unified Operations adds AWS watching the workload around the clock and engineers who know your system, within 5 minutes.](/learn/clf-c02/35-support-steps.svg)

**Basic Support** answers questions about your account and your bill at any hour, and takes requests for higher quotas. What it doesn't have is a **technical case**: a request to AWS engineers to look at something that doesn't work. That is the door the ferry company found locked.

**AWS Business Support+** opens it. Everybody in the company who has permission can open technical cases, as many as they need, at any hour, by phone, chat or web. AWS recommends this plan as the minimum for **production** workloads, the systems that real customers use.

**AWS Enterprise Support** adds a person with a name. A **Technical Account Manager (TAM)** is an AWS expert assigned to your company, or in AWS's word, designated. The TAM knows your systems, reviews their design with you, helps to prepare for the busiest weekend of the year and looks at your costs. A support engineer helps after something breaks. A TAM works with you so that it doesn't.

**AWS Unified Operations** is for systems where every minute hurts, such as a bank's payments. AWS watches the workload around the clock together with your team. Besides the TAM, you get specialist engineers who know your system before the bad day comes.

| | Basic Support | AWS Business Support+ | AWS Enterprise Support | AWS Unified Operations |
| --- | --- | --- | --- | --- |
| Made for | Every account | Production | Business-critical systems | Mission-critical systems |
| Technical cases | No | Yes, at any hour | Yes, at any hour | Yes, at any hour |
| Business-critical system down | No help | 30 minutes | 15 minutes | 5 minutes |
| Production system down | No help | 1 hour | 1 hour | 1 hour |
| Designated TAM | No | No | Yes | Yes |
| Trusted Advisor | Some checks | All checks | All checks | All checks |
| AWS Health API | No | Yes | Yes | Yes |
| Starts at about | Included | $29 a month per account | $5,000 a month | $50,000 a month |

The two rows with response times need a second look. When you open a case, you say how bad it is. "Production system down" has the same target on all three paid plans: one hour. Only the worst level, "business-critical system down", tells them apart. And the clock runs until the **first answer**. Nobody can promise when the problem will be solved.

The prices are examples from the time of writing, and customers with large AWS bills pay a percentage instead. The exam only expects you to know that each step up costs more.

So which plan does the ferry company need? It runs production, so Basic isn't enough. With Business Support+, an engineer should have answered a business-critical case by ten past six, almost an hour before the first ship. A TAM would be nice, but three people with one system can do without. Business Support+ is the right step.

> [!TIP]
> Questions often ask for the lowest or the most cost-effective plan with a certain feature. Start at Basic and climb until the feature appears. Technical cases, all Trusted Advisor checks and the Health API appear at Business Support+. The designated TAM and the 15 minutes appear at Enterprise Support.

> [!NOTE]
> Older practice questions use three plans that end on January 1, 2027 (only AWS GovCloud keeps them). Developer Support and Business Support closed to new customers in December 2025, and their customers have to choose Business Support+ themselves. Enterprise On-Ramp customers are moved to Enterprise Support. In an old question, read Business Support as Business Support+. Enterprise On-Ramp had access to TAMs, but no designated one.

## Where to look, whom to ask

On most days nobody needs an engineer from AWS. Somebody only wants to know something. AWS has many places for that, and their names sound alike. It helps to say out loud what you want, and then see where that sentence belongs.

![What you would say out loud, and where to take it. To read: what does this setting do, AWS documentation; explain this whole subject to me, AWS whitepapers; how is a project like ours done, AWS Prescriptive Guidance; everybody must get this error, AWS Knowledge Center. To ask: has anybody else tried this, AWS re:Post; ours is broken, please look at it, AWS Support Center; is this a good design, AWS solutions architects. To hire: please build it with us, AWS Professional Services or an AWS Partner. To report: a server on AWS is attacking us, AWS Trust and Safety team.](/learn/clf-c02/35-who-to-ask.svg)

**Read.** All of this is free, on every plan. Tell the places apart by the size of the question.

- One setting: the **AWS documentation**, at docs.aws.amazon.com, describes every service in detail.
- One error: **AWS Knowledge Center** has AWS's own answers to the questions customers ask most often, as in [lesson 16](/learn/clf-c02/16-compliance-and-security-resources).
- One project: **AWS Prescriptive Guidance** has guides and step-by-step patterns from AWS experts, for example for moving a large database. The 7 Rs of [lesson 06](/learn/clf-c02/06-migration-and-caf) come from there.
- One whole subject: **AWS whitepapers**, at aws.amazon.com/whitepapers, are longer papers on topics such as security or good architecture.

News, often with worked examples, appears on the **AWS blogs**, at aws.amazon.com/blogs.

**Ask.** **AWS re:Post** is a public question and answer site. Other customers and AWS experts reply, and it costs nothing. But nobody there can look into your account, and nobody promises an answer by six o'clock. For that there is **AWS Support Center**, the page in the console where you open a case, say how bad it is and follow the replies. Every account has it. Your plan decides which kinds of case it accepts.

The third one is for the time before you build. **AWS solutions architects** look at a design and suggest a better one. They belong to the AWS team that looks after customers, and their advice costs nothing extra.

**Hire.** AWS Support helps you to find a problem. It doesn't write your code or run your systems. If the ferry company wants people who build the new ticket system together with its own team, that is a project, and a project is paid for. **AWS Professional Services** is AWS's own group of consultants. **AWS Partners** are other companies that do such work.

**Report.** If a server on AWS attacks the ferry company's website, the **AWS Trust and Safety team** wants to know, through the abuse form from [lesson 16](/learn/clf-c02/16-compliance-and-security-resources). AWS Support doesn't handle abuse reports, whatever plan you have.

Five kinds of people can help you, and the exam likes to swap them:

| Who | When they come | What they do | What it takes |
| --- | --- | --- | --- |
| Support engineer | Something is broken | Helps to find the problem | Business Support+ or higher |
| Technical Account Manager | All year | Knows your systems and plans ahead | Enterprise Support or higher |
| Solutions architect | Before you build | Advises on the design | No extra charge |
| AWS Professional Services | For a project | Works on it with your team | A paid project with AWS |
| AWS Partner | For a project, or for years | The same, from another company | A contract with the partner |

## AWS Partners and AWS Marketplace

AWS doesn't sell a ticket system for ferries, and it doesn't have people in every harbor town. Other companies do. Those that build on AWS or sell work around it can join the **AWS Partner Network (APN)**. The exam names two kinds of partner.

![Two kinds of AWS Partner. AWS gives both of them training and certification, events and discounts. An independent software vendor writes a product and sells it through AWS Marketplace, and the ferry company gets software on its AWS bill. A system integrator designs, builds and connects systems, and the ferry company gets people for a project.](/learn/clf-c02/35-two-kinds-of-partner.svg)

An **independent software vendor (ISV)** writes software that runs on AWS or works with it, such as a firewall or an accounting program. You buy a product. A **system integrator** sells the work of its people. They design and build systems and connect them to what you already have, such as the old computer in the harbor office. You buy a project.

Why would a company become a partner? AWS gives it **training and certification** for its staff, **partner events** where it meets AWS and new customers, and **volume discounts**: the more AWS business it brings, the better its terms.

**AWS Marketplace** is the shop where the software of these vendors is found, bought and started, and the price appears on the AWS bill. For one firewall that is handy. For a company with hundreds of employees, three more features matter:

- **Cost management.** You choose how to pay: by the hour, for a year or longer, or with a license you already own. The spending shows up in Cost Explorer and can have a budget, like the rest of the AWS bill.
- **Governance.** With a **private marketplace**, employees can buy only the products that the company has approved.
- **Entitlement.** An entitlement is the right to use what was bought. The company can pass licenses on to its other accounts and track them, through AWS License Manager.

## Tools that warn you before you have to call

The best support case is the one nobody has to open. [Lesson 30](/learn/clf-c02/30-managing-and-operating-aws) put two tools next to each other: Trusted Advisor looks at your account, and the Health Dashboard looks at AWS itself. Here is a third, together with what each does for your costs and which plan it needs.

| | AWS Trusted Advisor | AWS Health Dashboard | AWS Health API |
| --- | --- | --- | --- |
| What it tells you | What you could do better in your account | What happens at AWS that touches you: outages, maintenance, versions that end | The same events, delivered to your own programs |
| How it helps with costs | Finds waste, such as an idle database or a load balancer without traffic | Warns that a database version is getting old, before AWS charges extra to keep it running | Can open a task in your own system, so that nobody misses the warning |
| On Basic Support | All service limit checks and some for security and fault tolerance, but none for costs | Yes, for everybody | No |
| From Business Support+ | All checks | Yes | Yes |

The dashboard is for eyes, and the API is for programs. The ferry company's three people can open the dashboard with their coffee. A bank with hundreds of accounts would rather let its own monitoring system fetch the events and call the right team.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "engineers at any hour", "all Trusted Advisor checks", "lowest cost" | AWS Business Support+ | Enterprise Support, which has them too but costs more |
| "designated Technical Account Manager", "15 minutes" | AWS Enterprise Support | Business Support+, which has no TAM |
| "mission-critical", "5 minutes", "AWS monitors the workload" | AWS Unified Operations | Enterprise Support |
| "ask the community" | AWS re:Post | Knowledge Center, whose articles AWS writes |
| "guides and patterns for a migration" | AWS Prescriptive Guidance | The documentation of one service |
| "consultants from AWS for a project" | AWS Professional Services | AWS Support |
| "another company designs, builds and connects" | A system integrator (AWS Partner) | An independent software vendor |
| "send health events to our own system" | AWS Health API | AWS Health Dashboard |

With plans, read for the smallest thing the company really needs. A higher plan always works too, so words such as "lowest" and "most cost-effective" decide.

```exam-question
{
  "task": "4.3",
  "stem": "A mail-order company runs its shop on AWS and has Basic Support. The next time the production system is down, it wants to reach AWS engineers at any hour and get a first answer within one hour. It has its own architects and doesn't need a fixed contact person at AWS. Which AWS Support plan is the MOST cost-effective?",
  "cues": ["at any hour", "within one hour", "doesn't need a fixed contact person", "MOST cost-effective"],
  "options": [
    { "text": "AWS Enterprise Support", "why": "It would do everything the company asks. But it also includes a designated Technical Account Manager, which the company doesn't need and would pay for." },
    { "text": "AWS Business Support+", "correct": true, "why": "It is the first step with technical cases at any hour, and its target for a production system that is down is one hour." },
    { "text": "Basic Support", "why": "The company has this plan now. It covers questions about bills and accounts, but not a shop that has stopped working." },
    { "text": "AWS Unified Operations", "why": "Round-the-clock monitoring by AWS and a five-minute answer go far beyond the need, at the highest price of all." }
  ],
  "rule": "Climb from Basic Support and stop at the first plan that has everything the scenario asks for."
}
```

The second kind of question offers several groups of helpful people. Ask what the company wants them to do.

```exam-question
{
  "task": "4.3",
  "stem": "A city administration must move 200 applications to AWS within a year. It wants to hire consultants who are AWS's own employees, plan the move with the city and work on it side by side with the city's staff. What should it use?",
  "cues": ["hire consultants", "AWS's own employees", "work on it side by side"],
  "options": [
    { "text": "AWS solutions architects", "why": "They are AWS employees and can advise on the design. They don't join a customer's project for a year to carry it out." },
    { "text": "A system integrator from the AWS Partner Network", "why": "A system integrator could do this work, but it is a separate company. The city wants AWS's own people." },
    { "text": "AWS Support Center", "why": "Here the city can open cases about problems in its account. Support engineers don't carry out a migration." },
    { "text": "AWS Professional Services", "correct": true, "why": "These are AWS's own consultants. Customers pay them for projects such as a large migration, and they work together with the customer's team." }
  ],
  "rule": "AWS's own consultants for a paid project: AWS Professional Services. The same work from another company: an AWS Partner."
}
```

## Key takeaways

- Basic Support has no technical cases; Business Support+ is the lowest plan with engineers at any hour, all Trusted Advisor checks and the AWS Health API.
- Enterprise Support adds a designated Technical Account Manager and a 15-minute answer; Unified Operations adds monitoring by AWS and a 5-minute answer.
- Documentation explains a setting, Knowledge Center an error, Prescriptive Guidance a project, whitepapers a whole subject, and re:Post is where you ask the community.
- Solutions architects advise on a design, Professional Services and AWS Partners do paid projects, and the Trust and Safety team takes reports of abuse.
- An independent software vendor sells a product, often through AWS Marketplace; a system integrator sells the work of its people.
- Trusted Advisor finds waste in your account, the Health Dashboard shows AWS events that affect you, and the Health API passes those events to your own programs.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "4.3",
  "stem": "An airport operator has AWS Business Support+. It now wants one named expert at AWS who knows its systems, reviews them regularly and helps it to prepare for each holiday season. It doesn't want AWS to monitor its workloads. What is the LOWEST plan that meets this need?",
  "cues": ["one named expert at AWS", "doesn't want AWS to monitor", "LOWEST plan"],
  "options": [
    { "text": "AWS Business Support+, with a new case before each season", "why": "Every case goes to whichever engineer is free. Nobody at AWS would follow the airport's systems through the year." },
    { "text": "AWS Unified Operations", "why": "It includes such an expert too, but the airport would also pay for the monitoring that it doesn't want." },
    { "text": "AWS Enterprise Support", "correct": true, "why": "The named expert is a designated Technical Account Manager, and this is the first plan that has one." },
    { "text": "Basic Support, with questions on AWS re:Post", "why": "Basic Support is a step down, and the people who answer on re:Post don't know the airport's systems." }
  ],
  "rule": "A designated Technical Account Manager starts at AWS Enterprise Support."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "A company has AWS Business Support+. Its production database in Amazon RDS has stopped accepting connections, and the documentation hasn't helped. An engineer wants somebody at AWS to examine this database as soon as possible. Where should she ask?",
  "cues": ["somebody at AWS to examine this database", "as soon as possible"],
  "options": [
    { "text": "AWS Support Center", "correct": true, "why": "Here she opens a technical case, sets how severe it is and reaches a support engineer who can look into the problem. Her plan includes that." },
    { "text": "AWS re:Post", "why": "Other users might have good ideas, but they can't examine the company's database, and nobody there promises a quick reply." },
    { "text": "AWS Knowledge Center", "why": "Its articles explain common errors. The engineer has already been reading and now needs a person." },
    { "text": "AWS Health Dashboard", "why": "It would show her whether AWS itself has a problem. It isn't a place to ask somebody to examine a database." }
  ],
  "rule": "Something of yours is broken and AWS should look at it: open a technical case in AWS Support Center."
}
```

```exam-question
{
  "task": "4.3",
  "stem": "An airline has AWS Enterprise Support for all of its 400 accounts. Whenever AWS announces an outage or planned maintenance that affects one of them, the airline's own ticket system should fetch the details and create a task by itself. What should the ticket system use?",
  "cues": ["announces an outage or planned maintenance", "own ticket system should fetch the details"],
  "options": [
    { "text": "AWS Trusted Advisor", "why": "It compares the airline's accounts with good practice, for example to find waste. It doesn't announce outages at AWS." },
    { "text": "AWS Health API", "correct": true, "why": "Through this API a program can fetch AWS events that affect the accounts, and the airline's plan includes it." },
    { "text": "AWS Health Dashboard", "why": "It shows the same events, but on a page that a person has to open and read." },
    { "text": "AWS Support Center", "why": "Support Center handles the cases that the airline opens. It isn't a source of outage and maintenance events for other programs." }
  ],
  "rule": "Health events for people: the AWS Health Dashboard. Health events for programs: the AWS Health API."
}
```
