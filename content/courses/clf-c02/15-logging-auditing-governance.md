---
title: "Logging, auditing and governance"
description: "The trio the exam keeps swapping: CloudTrail for who did what, CloudWatch for how it performs, Config for how it is configured. Then IAM access reports, Organizations with SCPs, and Control Tower."
section: "Security and Compliance"
order: 15
---

It is Monday morning at a small online pharmacy. At 02:13 on Saturday, someone changed the security group in front of its web server, the instance firewall from [lesson 10](/learn/clf-c02/10-shared-responsibility), so that SSH, the remote login port, accepts connections from the entire internet. By Sunday the server's CPU was pinned at 100%, the classic sign of a stranger mining cryptocurrency on it.

The security lead has three questions. Who made that change, and from where? When did the server start misbehaving? And what did the security group look like before, and does it follow the company's rules now? Each question has its own AWS service, and the exam's favorite trick is to offer all three and ask for one. **AWS CloudTrail** records who did what. **Amazon CloudWatch** watches how things perform and raises an alarm when a number crosses a line. **AWS Config** records how each resource is configured and checks it against your rules.

> [!IDEA]
> CloudTrail answers who did what, CloudWatch answers how it is performing, and Config answers how a resource is configured and whether that is compliant. Across many accounts, an SCP in AWS Organizations sets the limits and Control Tower builds the whole setup.

## One incident, three questions

Here is the weekend as each service saw it.

![One change seen by three services. A banner says: Saturday 02:13, the security group web-sg was opened so that SSH accepts connections from 0.0.0.0/0, the whole internet. CloudTrail answers who did what, when and from where: user sam opened SSH at 02:13:07 from IP address 198.51.100.7 with the AWS CLI. CloudWatch answers how it is performing: the CPU of web-1 climbs past an 80% threshold and the alarm emails the team at 02:43. Config answers how it is configured: at 02:12 the group allowed 10.0.0.0/16 and was compliant, at 02:13 it allowed 0.0.0.0/0 and the rule restricted-ssh marked it noncompliant.](/learn/clf-c02/15-one-incident-three-questions.svg)

The left column is CloudTrail. Every action in AWS is an API call, whether someone clicks in the console, types a CLI command or runs code ([lesson 09](/learn/clf-c02/09-ways-to-use-aws)). CloudTrail records each call as an **event**: who made it, which action, on which resource, when, and from which IP address. The 02:13 event says the IAM user sam called AuthorizeSecurityGroupIngress, the action that adds an inbound rule, through the CLI, from an address outside the office. That answers "who did it".

The middle column is CloudWatch. Many AWS services send numbers about themselves to CloudWatch automatically, such as an instance's CPU utilization or a load balancer's request count. These are **metrics**. An **alarm** watches one metric against a threshold you set and acts when it is crossed: here it emailed the on-call team when CPU stayed above 80%. CloudWatch knows nothing about who opened the port. It sees the symptom.

The right column is Config. Config keeps a history of each resource's configuration, so the team can see the security group as it was at 02:12 and as it is now. A **Config rule** describes a setting you want, and Config marks each resource compliant or noncompliant against it. The AWS managed rule restricted-ssh is noncompliant for any security group that allows SSH from 0.0.0.0/0, so the group turned red as soon as Config recorded the change.

None of the three can answer another's question. Learn each by its own:

```concept-cards
{
  "title": "Three services, three questions",
  "cards": [
    {
      "tag": "Who did what",
      "name": "AWS CloudTrail",
      "body": "Records API calls and console sign-ins as events: who, which action, on which resource, when, from where. Event history keeps 90 days of management events at no charge; a trail keeps events in Amazon S3 for as long as you choose.",
      "cues": ["who deleted", "which user", "API activity", "audit"],
      "not": "AWS Config, which shows the resulting configuration, not who made the call."
    },
    {
      "tag": "How it performs",
      "name": "Amazon CloudWatch",
      "body": "Collects metrics and logs from AWS resources and your applications, shows them on dashboards, and raises alarms that notify people or take an action when a metric crosses a threshold.",
      "cues": ["CPU utilization", "metric", "alarm", "application logs"],
      "not": "AWS CloudTrail, which records actions taken, not how resources perform."
    },
    {
      "tag": "How it is configured",
      "name": "AWS Config",
      "body": "Records each resource's configuration over time and evaluates it against rules, marking each resource compliant or noncompliant. Conformance packs bundle rules into one set you can deploy across accounts.",
      "cues": ["configuration changed", "compliant with rules", "resource history"],
      "not": "AWS CloudTrail, which records the API call that made the change."
    }
  ]
}
```

## What each one keeps, and how you turn it on

They also differ in what runs from day one and what you must set up.

| | AWS CloudTrail | Amazon CloudWatch | AWS Config |
| --- | --- | --- | --- |
| On from day one | Event history: 90 days of management events per Region, free to view | Basic metrics from many services, free | Nothing: you start recording, Region by Region |
| To get more | A trail that delivers events to an S3 bucket | Custom metrics, logs, alarms, dashboards | The configuration recorder, rules, conformance packs |

CloudTrail is on in every account from the start. Its **event history** shows the last 90 days of **management events**: the calls that create, change or delete resources and settings, such as opening a port or attaching a policy. For anything older, you create a **trail**, which delivers events to an S3 bucket you choose and can also send them to CloudWatch Logs. A trail created in the console covers every Region, and one copy of your management events is delivered at no CloudTrail charge; S3 bills for the storage.

High-volume operations on the data itself, such as reading an object in S3 or invoking a Lambda function, are **data events**. Trails record them only when you add them, at an extra charge. So "who downloaded this file from the bucket" is still a CloudTrail question, with data events turned on. CloudTrail is also the record of every KMS call from [lesson 13](/learn/clf-c02/13-encryption-and-secrets), and the one GuardDuty reads in [lesson 14](/learn/clf-c02/14-threat-detection-and-protection).

Beyond the free basic metrics, CloudWatch accepts **custom metrics** that your own code publishes, such as orders per minute, and the CloudWatch agent collects memory and disk figures from inside EC2 instances and from on-premises servers. **CloudWatch Logs** stores log files from AWS services and your applications in one searchable place, instead of on each server's disk. A metric filter turns matching log lines into a metric, and so into something an alarm can watch. An alarm can notify people through Amazon SNS, stop an EC2 instance, or tell EC2 Auto Scaling to add instances, the elasticity of [lesson 03](/learn/clf-c02/03-availability-elasticity-agility).

Config is the one you switch on. You start its configuration recorder in each Region, choose the resource types it records, and pay for what it records. From then on it keeps each resource's configuration history. Rules come ready-made (AWS managed rules, such as restricted-ssh) or written by you (custom rules), and Config evaluates them whenever a resource changes or on a schedule. A **conformance pack** bundles rules and remediation actions into one set that you deploy to an account or across an organization.

> [!WARNING]
> Config detects; it does not prevent. A rule marks the open security group noncompliant after the change has happened, and remediation can undo it afterwards. Stopping the change in the first place is the job of permissions, such as the SCPs below.

The services often work as a team, for example for the alert on every root sign-in from [lesson 12](/learn/clf-c02/12-root-mfa-and-identity-center). CloudTrail logs every console sign-in, the root user's included, as a ConsoleLogin event. A trail sends those events to CloudWatch Logs, a metric filter counts sign-ins by the root user, and a CloudWatch alarm emails the security team through SNS as soon as the count reaches 1.

> [!TIP]
> If you opened the practice account from [lesson 00](/learn/clf-c02/00-the-exam-decoded), open CloudTrail and choose Event history. Your own sign-ins and clicks are already there, recorded without any setup.

## Access reports: permissions nobody uses

[Lesson 11](/learn/clf-c02/11-iam-essentials) ended on least privilege: grant only what each job needs. Over time, permissions drift the other way. A developer kept access to five services after the project ended. An intern left, and nobody removed the login. The exam guide calls IAM's tools for finding these **access reports**, and two of them are tested.

| | IAM credential report | IAM last accessed information |
| --- | --- | --- |
| Covers | Every IAM user in the account, plus the root user | One user, group, role or policy at a time; or an OU or account in Organizations |
| Shows | Each credential's state: password last used, access keys active, rotated and last used, MFA on or off | The services each identity is allowed to use, and when it last tried to use each one |
| Form | A CSV file, generated at most once every four hours | The Last Accessed tab in the IAM console, with at least 400 days of history |
| Answers | Who has no MFA? Which keys are old or unused? | Which permissions can we remove? |

The credential report is the auditor's spreadsheet: one row per user. Finding every user without MFA, or every key older than 90 days, takes one filter.

Last accessed information works from the permissions side. If a role may use twelve services but has touched three in the past year, the other nine are candidates for removal. It is the evidence that turns least privilege from a goal into an edit.

## Many accounts: Organizations, SCPs and Control Tower

The pharmacy grows. It now runs a production account, a data account and a sandbox account per developer, because separate accounts keep a mistake in one from touching the others. But a dozen accounts mean a dozen sets of IAM policies, a dozen trails and a dozen administrators who could switch something off. Governance needs a tool that sits above any single account.

**AWS Organizations** groups AWS accounts into one **organization**, run from a **management account**, the account that created it. The others are **member accounts**, and each belongs to one organization at a time. Accounts are sorted into **organizational units (OUs)**, folders of accounts that can nest up to five levels below the root, the top of the tree (no relation to the root user). Organizations is offered at no additional charge, and it brings consolidated billing, one bill for all the accounts, which lesson 34 covers.

Its main governance tool is the **service control policy (SCP)**: a policy attached to the root, an OU or an account that sets the maximum permissions for the IAM users and roles in the member accounts beneath it.

![An AWS Organizations tree and what one user can do. Under the root sit the management account, which SCPs never limit; the Production OU, with only the default SCP FullAWSAccess, holding accounts prod-shop and prod-data; and the Sandbox OU, with an SCP that allows only the EU Regions, holding accounts dev-ana and dev-ben. Below, three bars for ana, an administrator in dev-ana: her IAM policy AdministratorAccess allows every action in every Region, the SCP allows only the EU Regions, and her effective permissions are every action, EU Regions only. A note says an SCP grants nothing: with no IAM policy, ana could do nothing at all.](/learn/clf-c02/15-scp-sets-the-ceiling.svg)

Read the tree first. Every OU and account starts with an AWS managed SCP called FullAWSAccess, which limits nothing, so Production runs with no ceiling. The Sandbox OU carries an SCP that denies requests to Regions outside the EU, and both developer accounts inherit it, because an account gets only what every level above it allows.

Then the bars. Ana's IAM policy, AdministratorAccess, allows everything, the SCP allows only the EU Regions, and what she can actually do is the overlap: everything, but only in the EU. Launching an instance in Virginia fails, although her IAM policy allows it. The last line is the exam's trap: an SCP never grants anything, so without an IAM policy ana could do nothing at all.

| | IAM policy (lesson 11) | Service control policy |
| --- | --- | --- |
| Attached to | A user, group, role or resource in one account | The root, an OU or an account in an organization |
| Does it grant? | Yes: an Allow grants the action | Never: it only sets the ceiling |
| Whom it limits | The identities it applies to | Every IAM user and role in the member accounts below it, their root users included |
| Can the account's own admin remove it? | Yes, with IAM permissions | No: SCPs are managed from the organization, not from inside the account |

A newer sibling of the SCP, the resource control policy (RCP), sets the same kind of ceiling on resources, for example so that the organization's S3 buckets can never be reached by identities outside it. Like an SCP, it grants nothing.

Building all of this by hand is a project: an organization, OUs, central logging, Config in every account, single sign-on and a set of SCPs. **AWS Control Tower** does it for you. It sets up a **landing zone**, AWS's term for a well-architected multi-account environment based on security and compliance best practices, by orchestrating Organizations, IAM Identity Center and other services. Its Account Factory creates new accounts from a preconfigured template, and its **controls**, which older material and some AWS pages call guardrails, keep every account governed:

| Kind of control | What it does | Built with |
| --- | --- | --- |
| Preventive | Stops an action, for example changes to the central log bucket's policy | SCPs and RCPs |
| Detective | Finds resources that break a rule, for example an unencrypted EBS volume | AWS Config rules |
| Proactive | Checks resources before a CloudFormation template creates them | CloudFormation hooks |

Control Tower itself costs nothing extra; you pay for the services it switches on, such as CloudTrail, Config and S3. The line the exam draws: Organizations is the building block, and Control Tower is the best-practice setup built on top of it.

Separate accounts have one drawback: what a team builds in one, the others can't use. With **AWS Resource Access Manager (AWS RAM)**, the account that owns a resource shares it with other accounts or the whole organization. The network team creates a subnet once, and the developers launch their instances in it from their own accounts. The subnet still belongs to the network team, and sharing it costs nothing extra.

## How the exam asks it

These words decide the questions on this part of the exam:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "who deleted", "which user", "API activity", "audit trail of actions" | AWS CloudTrail | AWS Config, which shows the configuration, not the caller |
| "keep API logs for years", "longer than 90 days" | A CloudTrail trail delivering to Amazon S3 | Event history, which keeps 90 days |
| "CPU utilization", "metric", "alarm when", "logs from an application" | Amazon CloudWatch | CloudTrail, which records actions, not performance |
| "configuration changed", "compliant with rules", "resource history", "configuration on a past date" | AWS Config | CloudTrail, which shows the call, not the resulting configuration |
| "credential status of every user", "users without MFA", "access key age" | The IAM credential report | Last accessed information |
| "find unused permissions", "services never used" | IAM last accessed information | The credential report |
| "restrict what member accounts can do", "even administrators", "maximum permissions" | A service control policy in AWS Organizations | An IAM policy, which a local administrator can remove |
| "set up many accounts with best practices", "landing zone", "guardrails" | AWS Control Tower | AWS Organizations alone, which you assemble yourself |
| "share a subnet with other accounts", "one resource, many accounts" | AWS Resource Access Manager (AWS RAM) | AWS Service Catalog, from which each team launches a new resource of its own |

Here is the classic trio in one question.

```exam-question
{
  "task": "2.2",
  "stem": "On Monday a company finds that an Amazon DynamoDB table used by its order system was deleted during the weekend. The security team must find out which IAM identity deleted the table, when, and from which IP address. Which AWS service provides this information?",
  "cues": ["which IAM identity deleted the table", "from which IP address"],
  "options": [
    { "text": "Amazon CloudWatch", "why": "CloudWatch would show the table's metrics dropping to nothing, which is a symptom. It does not record which identity made the call that caused it." },
    { "text": "AWS Config", "why": "Config can show that the table existed and then did not, but its job is configuration over time. The caller and the source IP address are in the API record." },
    { "text": "AWS CloudTrail", "correct": true, "why": "CloudTrail records the DeleteTable call as a management event, with the identity, the time and the source IP address. Event history keeps 90 days of these at no charge." },
    { "text": "Amazon GuardDuty", "why": "GuardDuty reads CloudTrail events to detect threats and might flag the deletion as unusual. The record of who did it is CloudTrail's own." }
  ],
  "rule": "Who did it, when and from where is always CloudTrail. Config shows what changed; CloudWatch shows how it performed."
}
```

Multi-account questions often come as multiple response, with one option that prevents and one that detects.

```exam-question
{
  "task": "2.2",
  "stem": "A company runs 30 AWS accounts in AWS Organizations. It requires that nobody in the accounts of its Workloads OU, administrators included, can stop AWS CloudTrail logging. It also wants every Amazon EBS volume in those accounts checked continuously for encryption, with noncompliant volumes reported. Which actions meet these requirements?",
  "cues": ["administrators included", "checked continuously", "noncompliant"],
  "options": [
    { "text": "Attach a service control policy to the Workloads OU that denies cloudtrail:StopLogging.", "correct": true, "why": "An SCP sets the ceiling for every IAM user and role in the OU's accounts, so no IAM policy in those accounts, AdministratorAccess included, can allow stopping the trail." },
    { "text": "Attach an IAM policy that denies cloudtrail:StopLogging to the administrators in each account.", "why": "It holds only until an administrator, who has IAM permissions, detaches it. The requirement includes administrators, so the limit must sit above the account." },
    { "text": "Deploy an AWS Config rule that checks EBS volumes for encryption in those accounts.", "correct": true, "why": "Config rules evaluate resource settings continuously and mark each volume compliant or noncompliant. A conformance pack can deploy the rule across the organization." },
    { "text": "Create a CloudWatch alarm on the CPU utilization of every EC2 instance.", "why": "CPU is a performance metric. It says nothing about whether volumes are encrypted or who may stop logging." },
    { "text": "Download the IAM credential report from each account every week.", "why": "The credential report lists users' passwords, access keys and MFA. It neither stops anything nor checks volumes." }
  ],
  "rule": "Prevent across accounts with an SCP; detect and report settings with Config. Neither does the other's job."
}
```

## Key takeaways

- AWS CloudTrail records API calls and sign-ins, answering who did what, when and from where; event history keeps 90 days of management events, and a trail keeps events in Amazon S3 for longer.
- Amazon CloudWatch collects metrics and logs from resources and applications, and its alarms notify people or take an action when a metric crosses a threshold.
- AWS Config records each resource's configuration over time and evaluates it against rules, marking resources compliant or noncompliant; it detects problems but does not prevent them.
- IAM access reports support least privilege: the credential report shows the state of every user's credentials, and last accessed information shows which allowed services an identity never uses.
- AWS Organizations groups accounts into OUs, and a service control policy sets the maximum permissions for member accounts but never grants any.
- AWS Control Tower sets up a best-practice multi-account landing zone on top of Organizations, with Account Factory for new accounts and preventive, detective and proactive controls. AWS RAM shares a resource of one account, such as a subnet, with the others.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.2",
  "stem": "A company's application on Amazon EC2 writes error messages to log files on each instance. The operations team wants the logs collected in one place and wants to be alerted when more than 50 errors are written in five minutes. Which AWS service should the team use?",
  "cues": ["log files", "alerted when more than 50 errors"],
  "options": [
    { "text": "AWS CloudTrail", "why": "CloudTrail records the API calls made to AWS. The lines an application writes to its own log files are not API calls." },
    { "text": "Amazon CloudWatch", "correct": true, "why": "CloudWatch Logs collects the log files in one place, a metric filter counts the error lines, and an alarm notifies the team when the count crosses 50." },
    { "text": "AWS Config", "why": "Config records how resources are configured. An application's error messages are output, not configuration." },
    { "text": "Amazon Inspector", "why": "Inspector scans workloads for software vulnerabilities. It does not collect application logs or count errors." }
  ],
  "rule": "Application logs, metrics and alarms on thresholds are all CloudWatch."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "A company is moving 40 product teams to AWS, each in its own account. It wants a multi-account environment that follows AWS best practices, with central logging, single sign-on and governance rules applied automatically to every new account. It wants the LEAST effort to set this up. Which AWS service should it use?",
  "cues": ["multi-account environment", "AWS best practices", "LEAST effort"],
  "options": [
    { "text": "AWS Organizations, with OUs and SCPs designed by the company's own team", "why": "Organizations supplies the building blocks, but the team would design and build the OUs, logging, sign-in and policies itself. That is the effort the company wants to avoid." },
    { "text": "AWS IAM Identity Center", "why": "Identity Center provides the single sign-on, which is one piece of the requirement. It does not create accounts, central logging or governance rules." },
    { "text": "AWS Config conformance packs", "why": "Conformance packs deploy sets of rules that detect noncompliance. They do not create accounts, set up logging or provide sign-in." },
    { "text": "AWS Control Tower", "correct": true, "why": "Control Tower sets up a best-practice landing zone on top of Organizations, with IAM Identity Center, central logging, Account Factory for new accounts and controls that apply to them." }
  ],
  "rule": "Many accounts set up with best practices, a landing zone or guardrails points to Control Tower. Organizations alone is the do-it-yourself version."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "A security team suspects that several IAM roles have permissions for AWS services that the roles have not used in a long time. It wants evidence of which allowed services each role has not accessed, so that it can remove those permissions. What should the team use?",
  "cues": ["have not used", "remove those permissions"],
  "options": [
    { "text": "IAM last accessed information for each role", "correct": true, "why": "Last accessed information lists the services a role is allowed to use and when it last tried to use each one, with at least 400 days of history." },
    { "text": "The IAM credential report", "why": "The credential report lists IAM users and the state of their passwords, access keys and MFA. It does not show which services a role's permissions allow or use." },
    { "text": "Amazon CloudWatch dashboards", "why": "Dashboards chart metrics about resources and applications. They do not show which permissions an identity uses." },
    { "text": "AWS Config rules", "why": "Config rules evaluate resource configurations against desired settings. They do not measure which services a role actually calls." }
  ],
  "rule": "Finding unused permissions to remove is IAM last accessed information. Checking the state of credentials is the credential report."
}
```
