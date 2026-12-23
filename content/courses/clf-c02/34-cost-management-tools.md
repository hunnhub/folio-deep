---
title: "Cost management tools and the AWS bill"
description: "When to use the AWS Pricing Calculator, AWS Budgets, AWS Cost Explorer and the Cost and Usage Report, how one bill covers many accounts, how tags show who spent what, and what the Free Tier gives."
section: "Billing, Pricing and Support"
order: 34
---

Ines keeps the books for an online cooking school. The school has three AWS accounts, one each for the film team, the website team and the app team, because every team opened its own when it started. In the first week of April, three invoices from AWS arrive. Together they come to $9,000. A month earlier it was $6,000.

She has questions. Where did the extra $3,000 come from? Couldn't somebody have warned us in March? The app team wants to build a second app, for children, so what will that cost? And why does one company get three bills?

AWS can answer all of them, but not with one tool. Each question belongs to a different moment: before the money is spent, while it is being spent, or afterwards.

> [!IDEA]
> Look at the moment. Before anything runs, the Pricing Calculator estimates. While it runs, Budgets warns you. Afterwards, Cost Explorer shows what happened, and the Cost and Usage Report holds every single line.

## A tool for each moment

![Three moments and the tool for each. Before anything runs, the AWS Pricing Calculator turns a plan into an estimate. While the month runs, AWS Budgets compares the growing cost with a limit and sends a message before the limit is passed. Looking back, AWS Cost Explorer shows why the cost went up, the Cost and Usage Report shows every line, and the Bills page shows what has to be paid.](/learn/clf-c02/34-tools-on-a-timeline.svg)

**AWS Pricing Calculator** belongs to the first moment. It is a free website where you describe what you plan to run: two servers of this size, 500 GB of storage, so much traffic. It answers with a cost per month and per year, and you can send the estimate to somebody as a link. You don't even need an AWS account. This is the tool for the children's app, which exists only on paper so far.

The calculator works with what you type in. It has no idea what the school paid last month.

> [!NOTE]
> Since 2025 there is a second calculator inside the AWS console. It can start from your real usage and your discounts. Its job is the same: to estimate a change before you make it.

**AWS Budgets** belongs to the running month. You set an amount and say when you want to hear about it: when the real cost reaches 80 percent, for example, or when AWS forecasts that the month will end above the limit. The message arrives by email or through an Amazon SNS topic ([lesson 28](/learn/clf-c02/28-application-integration)). The app team normally spends $1,500 a month. A budget of $2,000 with a warning at 80 percent would have written to Ines by the middle of March, and not in April. A budget can also watch usage instead of money, or tell you when the Reserved Instances and Savings Plans of lesson 32 are not being used enough.

By itself, a budget is an alarm and not a wall. The message goes out and the servers run on. If that isn't enough, attach a **budget action**. At the threshold, Budgets then applies an IAM policy or a service control policy that keeps people from starting anything new, or it stops EC2 and RDS instances you have named. It can do this alone or wait for your approval. The zero-spend budget from [lesson 00](/learn/clf-c02/00-the-exam-decoded) is the same tool with the smallest possible limit.

**AWS Cost Explorer** belongs to the time afterwards. It draws your spending as a chart, and you can split the chart by service, account, Region or tag. It goes back up to 13 months, and from that past it draws a forecast for up to 18 months ahead. The invoices tell Ines that only the app team's bill has grown, so she opens Cost Explorer in that account and splits March by service. Everything looks like February except Amazon EC2, which jumps on 4 March and stays high. The team had started some large servers for a test and forgotten them. The first question is answered in two minutes.

The **AWS Cost and Usage Report** is for people who need more than a chart. It is the most detailed cost data AWS has: a line for every kind of usage, down to the hour and the single resource, with its tags. AWS delivers it as files into an S3 bucket of yours and updates them at least once a day. The files can grow to a million rows, so companies load them into Amazon Athena, Amazon Redshift or Amazon Quick ([lesson 26](/learn/clf-c02/26-analytics-services)). A cooking school hardly needs that. A bank with 500 accounts and its own finance reports does.

What you really have to pay, with the invoice as a PDF, is on the **Bills page** of the AWS Billing and Cost Management console.

| | AWS Budgets | AWS Cost Explorer | AWS Cost and Usage Report |
| --- | --- | --- | --- |
| What you get | A message, or an action | A chart you can split and filter | Files in your S3 bucket |
| Who makes the first move | AWS writes to you | You open it and look | You load the files and query them |
| A typical question | "Tell me before we pass $2,000." | "Why was March so expensive?" | "What did each resource cost in each hour?" |

> [!TIP]
> Budgets and Cost Explorer both work with a forecast, so that word alone decides nothing. Somebody who wants to see the forecast opens Cost Explorer. Somebody who wants to be told about it sets a budget.

> [!NOTE]
> In the console, you now create this report under the name **Data Exports**, and its current version is called CUR 2.0. The exam guide still says AWS Cost and Usage Report.

## One bill for all accounts

Now the three bills. [Lesson 15](/learn/clf-c02/15-logging-auditing-governance) showed how AWS Organizations groups accounts under a management account. With the organization comes **consolidated billing**: AWS sends one bill for all accounts, and the management account pays it. The cost of each account is still listed separately, and each team can still see its own. AWS charges nothing extra for this. In April, Ines puts the school's three accounts into one organization.

One bill saves paperwork. It can also save money, because AWS prices the whole organization as if it were one account. That helps in two ways.

The first is **volume discounts**. Some services get cheaper per unit the more you use. Amazon S3 is one of them: the first 50 TB in a month have one price, and the next 450 TB a lower one. The film team stores 40 TB of video, the other two teams 30 TB each.

![100 terabytes in Amazon S3, priced twice. On the left, three separate accounts store 40, 30 and 30 terabytes. None gets past 50 terabytes, so every gigabyte costs $0.023 and the three bills add up to $2,355.20 a month. On the right, the same accounts in one organization count as 100 terabytes. The first 50 cost $0.023 per gigabyte, the next 50 cost $0.022, and the one bill is $2,304.00.](/learn/clf-c02/34-added-up-usage.svg)

Alone, no team ever reaches the cheaper price. Together they have 100 TB, and half of that is billed at the lower one. Here it saves about $51 a month. That isn't much, but nobody had to change anything for it.

The second is **shared discounts**. If the film team has bought a Savings Plan or Reserved Instances and doesn't need all of the discount in some hour, the rest lowers the cost of matching usage in the other accounts. The management account can switch this sharing off.

Joining the bills doesn't join the accounts. Each keeps its own users and resources.

> [!WARNING]
> The Free Tier is added up as well. An organization with ten accounts gets each free amount once, and not ten times.

## Tags show who caused the cost

In May, Ines has one bill with three accounts on it. But the app team now works on two things, the old app and the children's app, and she wants to know what each costs. Cost Explorer can't tell her. It sees servers, and nothing on a server says which app it belongs to.

A **tag** says it. A tag is a label on a resource, made of a key and a value, such as `project = kids`. Once its key has been activated for billing, it is a **cost allocation tag**, and your cost reports can sort by it.

![How a tag becomes a line in a cost report. Step one: put the tag on the resources. An EC2 server carries project = kids, a second server and an S3 bucket carry project = app, and a database has no tag. Step two: activate the key project in the billing console. Step three: Cost Explorer shows the cost of kids, of app, and of everything without a tag.](/learn/clf-c02/34-from-tag-to-report.svg)

The middle step is the one people forget. A tag changes nothing in the reports until its key is activated in the Billing and Cost Management console. In an organization, only the management account can do that. Within about a day, the tag can be used in Cost Explorer and Budgets, and it becomes a column in the Cost and Usage Report. Costs without a tag don't disappear. They are listed as untagged, like the database in the picture.

There are two types, and each has to be activated:

| | AWS-generated tags | User-defined tags |
| --- | --- | --- |
| Who puts them on the resource | AWS | You |
| Example | `aws:createdBy` | `project`, `department`, `cost-center` |
| Good for | Seeing who created a resource | Splitting costs the way your company thinks |
| Counts from | The activation, and only for resources created after it | The moment the tag is on the resource and activated |

**Tags don't work backward.** If a server gets its tag on 10 May, its cost before that day stays untagged for good. There is one repair, called a **backfill**. If the tag was on the server all along and only the activation was missing, the management account can ask AWS to apply the activation to as many as 12 earlier months. So decide on your tags before you build.

When do you need tags, if separate accounts already split the bill? An account is a wall: it separates costs, permissions and mistakes. A tag is only a sticker, but you can put it anywhere. It splits the costs inside one account, and it can also follow one project through all three.

## What you can use for free

The **AWS Free Tier** lets new customers try AWS without paying. For accounts opened since 15 July 2025, it starts with $100 in credits, and trying out certain services earns up to $100 more. How the credits work depends on the plan:

| | Free plan | Paid plan |
| --- | --- | --- |
| What you pay | Nothing | Credits are used first, then normal prices |
| How long | Six months, or until the credits are gone | No end |
| Services | A selection | All |
| At the end | The account closes, unless you upgrade within 90 days | It simply goes on |

On both plans, more than 30 services also have an **always free** amount every month that doesn't run out after a year. AWS Lambda, for example, includes a million requests a month.

Accounts opened before that date had a different model: many services were free up to a limit for the first 12 months. Older practice questions still use its three labels: "12 months free", "always free" and "trials", which are free for a short time only.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "estimate the cost before migrating", "compare the price of two designs" | AWS Pricing Calculator | AWS Cost Explorer, which needs usage that has happened |
| "alert when costs exceed, or are forecast to exceed, an amount" | AWS Budgets | AWS Cost Explorer, which never writes to you |
| "visualize costs over time", "which service costs the most", "identify trends" | AWS Cost Explorer | AWS Budgets, which only compares with a limit |
| "most detailed", "hourly line items", "delivered to Amazon S3" | AWS Cost and Usage Report | AWS Cost Explorer |
| "one bill for several accounts", "combine usage for volume discounts" | Consolidated billing in AWS Organizations | Cost allocation tags, which sort costs but don't lower them |
| "track costs by project or department" | Cost allocation tags | AWS Budgets |

Two more names often stand among the wrong options. **AWS Trusted Advisor** and **AWS Compute Optimizer** ([lesson 30](/learn/clf-c02/30-managing-and-operating-aws)) give advice: they tell you what to change so that you pay less. They don't price a plan or watch a limit. An **Amazon CloudWatch billing alarm** is closer to a budget, but it goes off only after the charges have passed the amount. It knows no forecast.

```exam-question
{
  "task": "4.2",
  "stem": "A founder was surprised by last month's AWS bill. From now on, she wants an email as soon as AWS predicts that the current month will cost more than $500. Which AWS service or feature should she use?",
  "cues": ["wants an email", "as soon as AWS predicts"],
  "options": [
    { "text": "AWS Cost Explorer", "why": "It can draw a forecast for this month, but she would have to open it and look. It doesn't send her a warning." },
    { "text": "An Amazon CloudWatch billing alarm", "why": "It can send an email, but only after the charges have passed $500. It doesn't use predictions." },
    { "text": "AWS Budgets", "correct": true, "why": "A budget of $500 can alert on the forecasted cost, so the email arrives while there is still time to act." },
    { "text": "AWS Trusted Advisor", "why": "It points out ways to save, such as idle resources. It doesn't compare the month's total with an amount she sets." }
  ],
  "rule": "To be warned about a limit, also about a forecasted one, use AWS Budgets."
}
```

The next one is about the forgotten step.

```exam-question
{
  "task": "4.2",
  "stem": "A company runs three projects in one AWS account. Two weeks ago it put a tag with the key project on all of its resources. When the finance team opens AWS Cost Explorer, it can't group the costs by this tag. What must the company do?",
  "cues": ["put a tag with the key project", "can't group the costs by this tag"],
  "options": [
    { "text": "Activate the tag key in the Billing and Cost Management console", "correct": true, "why": "Tags appear in cost reports only after their key has been activated for billing. Putting them on the resources is just the first step." },
    { "text": "Wait until AWS has issued the invoice for the month", "why": "Cost Explorer refreshes its data about once a day. An invoice doesn't activate a tag." },
    { "text": "Turn on consolidated billing in AWS Organizations", "why": "This joins the bills of several accounts. The company has one account, and its problem is the tag." },
    { "text": "Create one budget in AWS Budgets for each project", "why": "A budget can filter by a tag, but it needs the same activation first. It would be stuck at the same point." }
  ],
  "rule": "Tag the resource, then activate the key. Without the second step, no cost report knows the tag."
}
```

## Key takeaways

- The Pricing Calculator estimates costs before anything runs, and you don't need an AWS account for it.
- AWS Budgets warns you when real or forecasted costs reach a threshold, and with a budget action it can also stop new spending.
- Cost Explorer shows and forecasts spending as a chart, while the Cost and Usage Report delivers every line as files to Amazon S3.
- Consolidated billing gives an organization one bill at no extra charge, adds up usage for volume discounts, and shares Reserved Instance and Savings Plans discounts.
- AWS-generated and user-defined cost allocation tags must both be activated, and they don't change the costs from before a resource had the tag.
- New accounts get credits and choose between a free plan and a paid plan, and always free amounts exist on both.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "4.2",
  "stem": "A hospital wants to move its appointment system from its own server room to AWS. It has never used AWS and has no AWS account. The finance director wants to see an expected monthly cost before she approves the project. Which AWS tool should the IT team use?",
  "cues": ["has no AWS account", "expected monthly cost before she approves"],
  "options": [
    { "text": "AWS Cost Explorer", "why": "Its charts and forecasts are built from past AWS usage, and the hospital has none." },
    { "text": "AWS Budgets", "why": "A budget watches spending in an account that is running. There is nothing to watch yet." },
    { "text": "AWS Compute Optimizer", "why": "It studies how existing AWS resources are used. The hospital has none, and it wants a price and not a size." },
    { "text": "AWS Pricing Calculator", "correct": true, "why": "The team describes the planned servers and storage on a public website and gets a monthly estimate to show the director." }
  ],
  "rule": "Nothing is running yet and somebody asks for a price: AWS Pricing Calculator."
}
```

```exam-question
{
  "task": "4.2",
  "stem": "A retail group has 14 AWS accounts, and each one receives its own invoice. The group plans to put all of them into one organization in AWS Organizations. Which benefits will it get from consolidated billing?",
  "options": [
    { "text": "The usage of all accounts is added up when AWS applies volume pricing", "correct": true, "why": "AWS treats the organization as one account for pricing, so cheaper tiers are reached sooner." },
    { "text": "Each account receives its own full Free Tier allowance", "why": "It is the other way round. In an organization, the free amounts are counted once for all accounts together." },
    { "text": "Spending stops automatically when an account passes its limit", "why": "Consolidated billing sets no limits. Stopping new spending needs a budget with a budget action." },
    { "text": "The group gets one bill and can still see the charges of each account", "correct": true, "why": "The management account pays a single bill, and the charges stay listed by account." },
    { "text": "Users can sign in to all 14 accounts with one password", "why": "Signing in to many accounts is the job of IAM Identity Center. It has nothing to do with the bill." }
  ],
  "rule": "Consolidated billing means one bill, usage added up for discounts, and costs still visible for each account."
}
```

```exam-question
{
  "task": "4.2",
  "stem": "The finance analysts of an airline want to store a complete record of the company's AWS costs in Amazon S3 and query it with SQL. They need a separate line for each resource and each hour, starting this month. Which AWS feature provides this data?",
  "cues": ["in Amazon S3", "each resource and each hour"],
  "options": [
    { "text": "AWS Cost Explorer", "why": "It is made for looking at charts of grouped costs. It isn't a complete set of files that the analysts can query with SQL." },
    { "text": "AWS Cost and Usage Report", "correct": true, "why": "It is the most detailed cost data AWS offers, and it is delivered as files to an S3 bucket, where Amazon Athena can query them." },
    { "text": "The Bills page in the Billing and Cost Management console", "why": "It shows charges and invoices for each month. It has no lines for single hours." },
    { "text": "AWS CloudTrail", "why": "It also delivers files to Amazon S3, but they record who did what in the account, not what it cost." }
  ],
  "rule": "Every line, by hour and resource, as files in Amazon S3: AWS Cost and Usage Report."
}
```
