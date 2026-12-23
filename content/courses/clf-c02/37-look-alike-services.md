---
title: "The look-alike services"
description: "The one question that separates CloudTrail from Config, a security group from a network ACL, SQS from SNS and dozens of other look-alikes, and how to find its answer in the words of an exam question."
section: "Exam Sprint"
order: 37
---

On a Sunday in October, eight beginners follow Greta through the forest. She has collected mushrooms for forty years. A boy holds up two of them. Both have a brown cap, both are as big as his fist, and both smell of earth. He compares them for a minute and gives up.

Greta doesn't compare anything. She turns them over. One has thin gills, like the pages of a book. The other has a sponge. They belong to two different families.

You are now where the boy stood. You know what the services of all four domains do. What costs points from here on is choosing between two that look the same from above: both record something, both keep a secret, both deliver a message.

> [!IDEA]
> Two names stop being look-alikes once you know the one question that separates them. The stem, the text above the options, always contains the answer to it.

## Turn them over: how to find the question

Take AWS Secrets Manager and AWS Systems Manager Parameter Store from [lesson 12](/learn/clf-c02/12-root-mfa-and-identity-center). First say what **both** do. They keep a value outside your code, they can encrypt it, and your program reads it when it needs it. That is the brown cap. It can never decide.

Then say what only **one** does. Secrets Manager can replace the value by itself, on a schedule, and it costs a fee per secret. Parameter Store can't, and its standard parameters cost nothing extra. So the question is: must the value change by itself?

![Two overlapping boxes. On the left, what only Secrets Manager does: it replaces the value on a schedule, for a fee per secret. On the right, what is true only of Parameter Store: no automatic change, and standard parameters at no extra cost. In the overlap, what both do: keep a value outside the code, encrypt it, hand it to a program. Below, the question that separates them: must the value change by itself? Yes leads to Secrets Manager, no leads to Parameter Store.](/learn/clf-c02/37-turn-them-over.svg)

Now read a stem with that question in mind: "An application needs a database password when it starts. The password must be encrypted, must not be in the code, and must be replaced every 30 days without work for the team."

That makes three demands. The first two fit both services, although "encrypted" sounds important. Only the third answers the question, and the answer is Secrets Manager. If the stem spoke of web addresses and settings that should cost nothing to store, it would be Parameter Store.

These three steps work for any pair, also for one that isn't on this page:

1. Say what both do, and don't let those words in the stem impress you.
2. Say what only one does, and turn it into a question.
3. Look for the answer in the stem. If it isn't there, take the next difference.

Try it with AWS Service Catalog and AWS Marketplace. From both, people pick a product and launch it. But who made the product? Your own IT team: Service Catalog. Another company: Marketplace.

> [!TIP]
> The rest of this page is for sorting, not for reading. Cover the right side of each table, say the name, then look. If a row gives you trouble, the link above the table leads to its lesson.

## What is it looking at?

Some services change nothing. They look at something and tell you what they saw. Say somebody opens a port on a server one evening. CloudTrail has the name of that person. Config has the rule as it was before and as it is now. CloudWatch has the load that followed ([lesson 15](/learn/clf-c02/15-logging-auditing-governance)).

| The stem wants to know | It is |
| --- | --- |
| Who did it, when and from where | AWS CloudTrail |
| How something is or was set up, and whether that follows a rule | AWS Config |
| How it runs: a number, a log, an alarm | Amazon CloudWatch |

The word "change" fits two of them. **Who** made the change is CloudTrail. **What** the setting was before is Config.

Four tools give advice ([lesson 30](/learn/clf-c02/30-managing-and-operating-aws)).

| The advice is about | It is |
| --- | --- |
| Your whole account: cost, security, limits | AWS Trusted Advisor |
| The size of your servers and disks | AWS Compute Optimizer |
| The design of one workload | AWS Well-Architected Tool |
| AWS itself: outages and maintenance | AWS Health Dashboard |

And five deal with security problems ([lesson 14](/learn/clf-c02/14-threat-detection-and-protection)).

| Where is the trouble? | It is |
| --- | --- |
| In behavior: a stolen key, a strange connection | Amazon GuardDuty |
| In software: a known weakness | Amazon Inspector |
| In stored data: personal details in S3 | Amazon Macie |
| In the past: how did this finding begin? | Amazon Detective |
| In many places: one list of all findings, plus checks against security standards | AWS Security Hub |

"S3" in a stem doesn't always mean Macie. Home addresses that lie in a bucket are a case for Macie. A stranger who reads that bucket at night is a case for GuardDuty. And if an auditor asks about AWS's own data centers, none of these helps. Those reports are in AWS Artifact ([lesson 16](/learn/clf-c02/16-compliance-and-security-resources)).

## Does it find, or does it block?

Nothing in the last table stops anybody. That is the job of the guards, and they differ in **where they stand**.

![A request travels from the internet to a server and its data and meets four guards. In front stand Shield, which stops floods, and WAF, which stops harmful web requests. At the edge of the subnet stands the network ACL, which can deny an address. Around the server stands the security group, which lets in only who is on its list. Below, three services only look: GuardDuty at the activity in the account, Inspector at the software on the server, Macie at the data in S3.](/learn/clf-c02/37-guards-on-the-way.svg)

| What has to be stopped | The guard |
| --- | --- |
| A flood of traffic (DDoS) | AWS Shield |
| A harmful web request, such as SQL injection | AWS WAF |
| One address, for a whole subnet | Network ACL |
| Everybody who isn't on the list, at one server | Security group |

Blocking one address is the hard case, because two guards can do it. WAF reads web requests at places such as CloudFront or a load balancer. A network ACL checks all traffic at the edge of a subnet ([lesson 24](/learn/clf-c02/24-vpc-and-network-security)). So look for the place in the stem. A security group is never the answer here, because it has no deny rules.

AWS Firewall Manager isn't a guard itself. It gives the guards in many accounts the same rules.

In this question, two of the options really can block something:

```exam-question
{
  "task": "2.4",
  "stem": "A discussion forum runs behind an Application Load Balancer. An attacker posts comments that contain a hidden script, and each one comes from a new IP address. Normal comments must still get through. Which AWS service or feature should block the harmful ones?",
  "options": [
    { "text": "A network ACL", "correct": false, "why": "It can deny an address, but the next comment comes from another one. A network ACL looks at addresses and ports and never reads what a comment says." },
    { "text": "AWS WAF", "correct": true, "why": "WAF reads the web request itself. A rule against cross-site scripting stops the hidden script, whatever address it comes from." },
    { "text": "Amazon GuardDuty", "correct": false, "why": "GuardDuty reports suspicious activity in the account. It doesn't read the comments, and it blocks nothing." },
    { "text": "A security group", "correct": false, "why": "It would have to let web traffic in for everybody, and the harmful comments would come in through the same open port." }
  ],
  "cues": ["contain a hidden script", "from a new IP address"],
  "rule": "If the content of a request gives it away, WAF blocks it. If the address does and the place is a subnet, it is the network ACL."
}
```

## Who signs in, and what must stay secret?

First the people and programs ([lesson 12](/learn/clf-c02/12-root-mfa-and-identity-center)).

| Who wants in? | It is |
| --- | --- |
| Employees, once, for many AWS accounts | IAM Identity Center |
| The customers of your own app | Amazon Cognito |
| A program on AWS, or a colleague from another account | An IAM role |
| Windows servers that need Active Directory | AWS Directory Service |

"Active Directory" alone doesn't decide, because Identity Center can use a company's directory too. If employees want to reach AWS accounts, it is Identity Center. If servers or programs need the directory itself, it is Directory Service.

Then the secrets ([lesson 13](/learn/clf-c02/13-encryption-and-secrets)).

| What has to be kept? | It is |
| --- | --- |
| A key that encrypts data | AWS KMS |
| The same, in hardware that only you use | AWS CloudHSM |
| A certificate for HTTPS | AWS Certificate Manager |
| A password or an API key | AWS Secrets Manager |

Read the word in front of "key". An encryption key belongs in KMS and an API key in Secrets Manager. An access key for a program on AWS shouldn't exist at all, because a role does that job.

## How much is left for you to do?

All of these run your program. They differ in what you bring ([lesson 20](/learn/clf-c02/20-containers-and-serverless)).

| You bring | It is |
| --- | --- |
| The wish to set up and patch your own server | Amazon EC2 |
| A small project that needs a predictable monthly price | Amazon Lightsail |
| The code of a web application that is always on | AWS Elastic Beanstalk |
| Containers, but no servers | AWS Fargate |
| A function that runs when something happens | AWS Lambda |

Beanstalk and Lambda both want nothing but your code. At three in the morning, when nobody visits, Beanstalk's servers are still on. A Lambda function isn't.

Containers have three more names. Amazon ECR stores the images. Amazon ECS decides where containers run. Amazon EKS does that too, for everybody who wants Kubernetes. Fargate doesn't compete with ECS or EKS. It is what their containers run on, so "ECS on Fargate" is one answer, not two.

## Does it wait, or does it go out?

These four connect the parts of an application ([lesson 28](/learn/clf-c02/28-application-integration)).

| What happens to the message? | It is |
| --- | --- |
| It waits until one worker takes it | Amazon SQS |
| It goes to every subscriber at once | Amazon SNS |
| A rule decides where it goes | Amazon EventBridge |
| It isn't one message but several steps in order | AWS Step Functions |

Ask what happens if the receiver is asleep. If the message must still be there in the morning, only SQS will do. And if the steps are called source, build, test and deploy, the chain is AWS CodePipeline. AWS CodeBuild is one station on it ([lesson 29](/learn/clf-c02/29-dev-tools-end-user-and-iot)).

## What happens to the data?

For storage, ask who opens it ([lesson 22](/learn/clf-c02/22-block-file-and-hybrid-storage)).

| Who opens the data? | It is |
| --- | --- |
| One server, and the data must survive a stop | Amazon EBS |
| One server, and the data may be lost | Instance store |
| Many Linux servers at once | Amazon EFS |
| Many servers that need Windows or Lustre | Amazon FSx |
| Any program, as whole files by name | Amazon S3 |
| Programs in your own building | AWS Storage Gateway |

For databases, ask what the data looks like ([lesson 23](/learn/clf-c02/23-databases)).

| The data is | It is |
| --- | --- |
| In tables, with an engine such as Oracle or SQL Server | Amazon RDS |
| In tables, compatible with MySQL or PostgreSQL, and faster | Amazon Aurora |
| A key and its value, at any scale | Amazon DynamoDB |
| A quick copy in memory | Amazon ElastiCache |
| Years of history for big reports | Amazon Redshift |

RDS and Redshift both speak SQL. RDS does the daily work, one order and one payment at a time. Redshift answers questions about all the orders of the past five years.

For analytics, ask which step is missing ([lesson 26](/learn/clf-c02/26-analytics-services)).

| The missing step | It is |
| --- | --- |
| Catch data while it streams | Amazon Kinesis |
| Clean and combine it | AWS Glue |
| Ask in SQL now and then, straight from S3 | Amazon Athena |
| Load it, then run the same big reports every day | Amazon Redshift |
| Work on it with Spark or Hadoop | Amazon EMR |
| Show it as charts | Amazon Quick |

"Dashboard" is a word for three things. Business numbers are Amazon Quick, the state of your own servers is CloudWatch, and the state of AWS is the Health Dashboard.

For AI, ask what goes in and what comes out ([lesson 27](/learn/clf-c02/27-ai-and-ml-services)).

| In | Out | It is |
| --- | --- | --- |
| Speech | Text | Amazon Transcribe |
| Text | Speech | Amazon Polly |
| Text | Mood and topics | Amazon Comprehend |
| A scanned page | Text and form fields | Amazon Textract |
| A photo | What it shows | Amazon Rekognition |
| A question | A reply | Amazon Lex |

## Who wants to reach whom?

Network names are easier on a map. Every arrow starts where the conversation starts, and two heads mean that both sides can start one ([lesson 25](/learn/clf-c02/25-connectivity-dns-and-edge)).

![A VPC with its doors. On top, the internet: the internet gateway lets traffic in and out, and the NAT gateway lets a private server out but nobody in. On the right, a gateway endpoint leads from the private server to Amazon S3, and PrivateLink leads to one single service. On the left, an office comes in through a Site-to-Site VPN, an encrypted tunnel over the internet, and a data center over Direct Connect, a line of its own. At the bottom, a Transit Gateway joins the VPC with many other VPCs.](/learn/clf-c02/37-doors-of-a-vpc.svg)

Look at the private server. It has two ways out, and a question may offer both. To the internet, it goes through the NAT gateway. To S3, it takes the gateway endpoint, which has no fee ([lesson 33](/learn/clf-c02/33-data-transfer-and-storage-pricing)).

On the left, the office and the data center want the same thing. "Quickly" or "over the internet" means VPN. "Dedicated" or "steady" means Direct Connect. Both are only roads. If the stem wants the files to be **kept** in AWS, it is Storage Gateway.

On the right, PrivateLink opens one single service. Transit Gateway, at the bottom, joins whole networks.

## What happens to the system?

Words can be look-alikes too. These six come from [lesson 03](/learn/clf-c02/03-availability-elasticity-agility).

| What happens | The word |
| --- | --- |
| A part fails, and the service goes on after a hiccup | High availability |
| A part fails, and nobody notices | Fault tolerance |
| A Region or the data is lost, and a copy brings it back | Disaster recovery |
| Demand grows, and the system can grow too | Scalability |
| Demand rises and falls, and capacity follows by itself | Elasticity |
| Somebody has an idea and tries it next week | Agility |

Elasticity and agility both sound quick. If the traffic changes, it is elasticity. If people change something, it is agility.

## When do you ask, and what do you get?

For the cost tools, look at the clock ([lesson 34](/learn/clf-c02/34-cost-management-tools)).

| You ask | It is |
| --- | --- |
| Before anything runs: what will it cost? | AWS Pricing Calculator |
| During the month: who warns me? | AWS Budgets |
| Afterwards: why was it so much? | AWS Cost Explorer |
| Afterwards: where is every single line? | AWS Cost and Usage Report |

Cost Explorer can look ahead too, but it only continues what already runs. Servers that exist only in a plan are a case for the calculator.

For the ways to pay, look at what you get ([lesson 32](/learn/clf-c02/32-compute-pricing-models)).

| You get | It is |
| --- | --- |
| A lower price for one kind of server | Reserved Instance |
| A lower price for an amount per hour | Savings Plan |
| Servers that are held for you, at the full price | Capacity Reservation |

One thing gives you both, the lower price and the held servers: a zonal Reserved Instance.

## Pairs that one yes or no settles

In each of these pairs, one has something that the other lacks.

| The pair | Ask | Yes | No |
| --- | --- | --- | --- |
| CloudFront, Global Accelerator | Can the content be copied? | CloudFront | Global Accelerator |
| Multi-AZ, read replica | Is a failure the worry? | Multi-AZ | Read replica |
| AWS Backup, Elastic Disaster Recovery | Is it data that must come back? | AWS Backup | Elastic Disaster Recovery |
| IAM policy, service control policy (SCP) | Can it grant a permission? | IAM policy | SCP |
| Systems Manager, Inspector | Must updates be installed? | Systems Manager | Inspector |
| DMS, SCT | Must the data itself move? | DMS | SCT |
| Dedicated Host, Dedicated Instances | Must you see the cores? | Dedicated Host | Dedicated Instances |
| Transit Gateway, VPC peering | Are there many VPCs? | Transit Gateway | VPC peering |
| Site-to-Site VPN, Client VPN | Is it a whole office? | Site-to-Site VPN | Client VPN |
| X-Ray, CloudWatch | Must you follow one request? | X-Ray | CloudWatch |
| WorkSpaces, AppStream 2.0 | A whole desktop? | WorkSpaces | AppStream 2.0 |
| SES, SNS | A designed email to customers? | SES | SNS |

In the usual setup, a Multi-AZ standby only waits, so it doesn't help with too many readers. And an SCP only sets the limit for whole accounts. Inside that limit, an IAM policy still has to give the permission.

## Key takeaways

- What two services share never decides. Find what only one of them does, turn it into a question, and look for its answer in the stem.
- For services that watch, ask what they look at: CloudTrail at actions, Config at settings, CloudWatch at how things run.
- Detectors find and guards block, and the guards differ in where they stand: Shield and WAF in front, the network ACL at the subnet, the security group at the server.
- For networks, ask who starts the conversation and where it should end.
- For money, ask whether it is before or after, and whether the company wants a lower price or guaranteed servers.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.5",
  "stem": "A company has two VPCs in the same AWS Region and plans no others. All servers in one must be able to reach the servers in the other over private IP addresses, in both directions. The company doesn't want to pay an hourly charge for the connection. Which option fits BEST?",
  "options": [
    { "text": "AWS Transit Gateway", "correct": false, "why": "It would work, but it is a hub for many networks, and AWS charges for every attached VPC by the hour. For two VPCs, that buys nothing extra." },
    { "text": "AWS PrivateLink", "correct": false, "why": "PrivateLink gives a VPC a private entrance to one service. It doesn't join two networks so that all servers can reach each other." },
    { "text": "A NAT gateway in each VPC", "correct": false, "why": "A NAT gateway lets private servers start connections to the internet. Nobody can start a connection to them through it, and it has an hourly charge." },
    { "text": "VPC peering", "correct": true, "why": "Peering joins exactly two VPCs over private addresses, in both directions, and there is no charge for the connection itself." }
  ],
  "cues": ["two VPCs", "plans no others", "an hourly charge"],
  "rule": "Two VPCs: peering. Many VPCs: Transit Gateway."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "AWS Config has been recording in a company's AWS account for a year. Which of these questions can the company answer with AWS Config?",
  "options": [
    { "text": "Which disks break the rule that every disk must be encrypted?", "correct": true, "why": "Config checks each resource against rules and marks those that don't follow them." },
    { "text": "From which IP address did an administrator delete a server on Friday?", "correct": false, "why": "Who did what, and from where, is recorded by AWS CloudTrail." },
    { "text": "How busy was the web server's processor at noon?", "correct": false, "why": "That is a number about how something runs. Amazon CloudWatch collects those." },
    { "text": "Which ports did a security group leave open on 1 March?", "correct": true, "why": "Config keeps the history of each resource's settings, so the group can be seen as it was on that day." },
    { "text": "Which bucket contains passport numbers?", "correct": false, "why": "Config sees how a bucket is set up, not what is in the files. Finding sensitive data in S3 is the job of Amazon Macie." }
  ],
  "cues": ["AWS Config"],
  "rule": "Config knows settings: as they are, as they were, and whether they follow the rules."
}
```

```exam-question
{
  "task": "3.6",
  "stem": "A town archive scans old maps in its own building. The scanning program can only save to a shared folder, and the finished files should be stored in Amazon S3. The archive already has an AWS Direct Connect connection. What should it add?",
  "options": [
    { "text": "A second AWS Direct Connect connection", "correct": false, "why": "That makes the road wider. A line stores nothing and doesn't look like a folder to the program." },
    { "text": "AWS Storage Gateway", "correct": true, "why": "The gateway runs in the archive's building and offers the program a shared folder. Each file that is saved there becomes an object in Amazon S3." },
    { "text": "Amazon FSx for Windows File Server", "correct": false, "why": "It offers a shared folder as well, but the files stay in its own file system and don't become objects in S3." },
    { "text": "AWS Backup", "correct": false, "why": "It plans and keeps backups of data. It gives the scanning program no folder to save to." }
  ],
  "cues": ["in its own building", "a shared folder", "stored in Amazon S3"],
  "rule": "A line moves data. Storage Gateway gives local programs a place to put it, and that place is AWS."
}
```
