---
title: "Keyword rapid fire"
description: "119 phrases in the style of exam questions, each with a covered answer: say it aloud, uncover it, and note what you missed. In short rounds, weighted like the four domains of the exam."
section: "Exam Sprint"
order: 38
---

Three weeks before the premiere, Nora knows the play. She has read her script every evening, and every page feels like an old friend. Then comes the first rehearsal without the book. Her partner says, "And where were you last night?" Nora opens her mouth, and nothing comes out.

From then on, her neighbor sits in her kitchen with the script. He reads the cue, she says her line, and only then does he show her the page.

There is one trap. Her husband asks "Where were you last night?" in the first act, and a detective asks it in the third. The cue is the same, but the answer isn't. So Nora learns to listen for one more thing: who is asking?

You have read your script too. This page is the neighbor.

> [!IDEA]
> Read the phrase, say the answer aloud, and only then uncover it. Write down the number of every answer that was wrong, missing or slow.

## How to use this page

When you read a lesson again, the page does the remembering for you. Everything looks familiar, and that feels like knowing it. Getting an answer out of your own head is harder, and that effort makes it easier to find next time.

Each of the 13 rounds takes two or three minutes. Look up your misses, and repeat only those numbers before mock exam 2. Reload the page to cover the answers again.

## A keyword is a hint, not a proof

Nora's trap is in the exam too. One phrase can lead to two answers, and a second fact in the **stem**, the text above the options, decides.

| The phrase | The second fact | The answer |
| --- | --- | --- |
| "encryption keys" | AWS runs the hardware | AWS KMS |
| "encryption keys" | The hardware is dedicated to you | AWS CloudHSM |
| "send an alert" | When the cost passes $500 | AWS Budgets |
| "send an alert" | When the CPU passes 80% | Amazon CloudWatch |
| "migrate" | A database that has to stay online | AWS DMS |
| "migrate" | Servers, without changing them | AWS Application Migration Service |

The phrases below have one answer each. Ask yourself which second fact would change it.

## Domain 1: Cloud Concepts

24% of the exam, and mostly ideas instead of services.

### Round 1: Why the cloud

For 1 to 6, name one of the six advantages of cloud computing.

1\. A test server is ready this afternoon, not in six weeks\
[Increase speed and agility](recall:answer-1-a-test-server-this-afternoon)

2\. The team writes software again and no longer replaces broken disks\
[Stop spending money running and maintaining data centers](recall:answer-2-no-more-broken-disks)

3\. The app opens in Brazil and Japan this week\
[Go global in minutes](recall:answer-3-opening-in-Brazil-and-Japan)

4\. Nobody has to predict how many servers next year will need\
[Stop guessing capacity](recall:answer-4-the-number-of-servers-a-year-ahead)

5\. No large sum before the start, only a bill for actual use\
[Trade fixed expense for variable expense](recall:answer-5-no-large-sum-before-the-start)

6\. The hourly price falls, because AWS buys for a huge number of customers\
[Benefit from massive economies of scale](recall:answer-6-why-the-hourly-price-falls)

For 7 to 10, name the term.

7\. Servers are bought up front and owned for five years\
[Capital expense (CapEx)](recall:answer-7-buying-servers-up-front)

8\. Accounting's name for running costs, such as a cloud bill\
[Operating expense (OpEx)](recall:answer-8-the-accounting-name-for-running-costs)

9\. Servers are added for the rush and removed afterward, automatically\
[Elasticity](recall:answer-9-servers-that-come-and-go)

10\. A server dies, and users notice nothing, not even for a second\
[Fault tolerance](recall:answer-10-users-notice-nothing)

### Round 2: Pillars and perspectives

For 11 to 16, name the pillar of the AWS Well-Architected Framework.

11\. Written steps for every incident, and small changes that can be undone\
[Operational excellence](recall:answer-11-written-steps-and-small-changes)

12\. The workload recovers from a failure, and the recovery has been tested\
[Reliability](recall:answer-12-a-tested-recovery)

13\. The team tests several instance types and takes the fastest\
[Performance efficiency](recall:answer-13-testing-instance-types)

14\. Every department sees what its own usage costs\
[Cost optimization](recall:answer-14-what-each-department-uses)

15\. The same work on fewer servers, to use less energy\
[Sustainability](recall:answer-15-less-energy)

16\. People are kept away from data, and every action can be traced\
[Security](recall:answer-16-people-kept-away-from-data)

For 17 to 22, name the perspective of the AWS Cloud Adoption Framework.

17\. Employees need cloud skills and a culture that welcomes change\
[People](recall:answer-17-skills-and-culture)

18\. Are the promised benefits arriving, and is spending under control?\
[Governance](recall:answer-18-checking-benefits-and-spending)

19\. The board wants a strategy and new sources of revenue\
[Business](recall:answer-19-strategy-and-new-revenue)

20\. Architects design the hybrid environment and modernize applications\
[Platform](recall:answer-20-the-hybrid-environment)

21\. Monitoring, incidents and agreed service levels\
[Operations](recall:answer-21-monitoring-and-incidents)

22\. Data stays confidential, and nobody changes it unnoticed\
[Security](recall:answer-22-confidential-data)

### Round 3: The 7 Rs

Each migration strategy comes up once.

23\. Nobody uses the application, so it is switched off\
[Retire](recall:answer-23-an-application-nobody-opens)

24\. It was upgraded last month and stays in the data center for now\
[Retain](recall:answer-24-an-application-that-stays-for-now)

25\. Each server moves to Amazon EC2 exactly as it is\
[Rehost](recall:answer-25-servers-that-move-as-they-are)

26\. A whole VMware environment moves to the same platform in the cloud\
[Relocate](recall:answer-26-a-whole-VMware-environment)

27\. The old CRM program goes, and a SaaS subscription takes its place\
[Repurchase](recall:answer-27-a-SaaS-subscription-instead)

28\. The database becomes Amazon RDS, and the code stays the same\
[Replatform](recall:answer-28-a-managed-database-on-the-way)

29\. The application is rebuilt as microservices\
[Refactor](recall:answer-29-an-application-rebuilt)

> [!WARNING]
> Costly mix-up: "variable expense" is about how you pay, "economies of scale" about why the price is low ([lesson 01](/learn/clf-c02/01-why-the-cloud-exists)).

## Domain 2: Security and Compliance

30% of the exam. Many names say little, so the phrase has to call them up.

### Round 4: Who does it?

For 30 to 36, say "AWS", "the customer" or "both".

30\. Installs Windows updates on an EC2 instance\
[The customer](recall:answer-30-Windows-updates-on-EC2)

31\. Patches the operating system under an RDS database\
[AWS](recall:answer-31-the-operating-system-under-RDS)

32\. Destroys the disks of an old storage server\
[AWS](recall:answer-32-the-disks-of-an-old-server)

33\. Updates the libraries packed with a Lambda function\
[The customer](recall:answer-33-libraries-in-a-Lambda-function)

34\. Decides who may read an S3 bucket\
[The customer](recall:answer-34-who-may-read-a-bucket)

35\. Keeps two companies apart that share a physical server\
[AWS](recall:answer-35-companies-that-share-a-server)

36\. Trains employees in security\
[Both, each for its own people](recall:answer-36-security-training)

For 37 to 39, say "only the root user" or "an administrator can".

37\. Close the AWS account\
[Only the root user](recall:answer-37-closing-the-account)

38\. Change the support plan\
[An administrator can](recall:answer-38-changing-the-support-plan)

39\. Open the billing pages to IAM users for the first time\
[Only the root user](recall:answer-39-opening-the-billing-pages)

### Round 5: Identities, secrets and keys

From here on, name the service or feature.

40\. A program on EC2 reads from S3 without stored access keys\
[An IAM role](recall:answer-40-a-program-without-stored-keys)

41\. Fifteen IAM users need the same permissions, and people come and go\
[An IAM group](recall:answer-41-permissions-for-fifteen-users)

42\. A stolen password alone must not be enough to sign in\
[Multi-factor authentication (MFA)](recall:answer-42-a-stolen-password)

43\. Employees sign in once and reach twelve AWS accounts\
[AWS IAM Identity Center](recall:answer-43-one-sign-in-for-twelve-accounts)

44\. Shoppers sign in to an app with their Google account\
[Amazon Cognito](recall:answer-44-shoppers-in-an-app)

45\. The database password changes by itself every 30 days\
[AWS Secrets Manager](recall:answer-45-a-password-that-changes-by-itself)

46\. Create encryption keys for S3 and EBS, and decide who may use them\
[AWS KMS](recall:answer-46-creating-keys-for-S3-and-EBS)

47\. Free HTTPS certificates that renew themselves\
[AWS Certificate Manager (ACM)](recall:answer-47-HTTPS-that-renews-itself)

### Round 6: Attacks and weak spots

48\. DDoS protection that is already on and costs nothing extra\
[AWS Shield Standard](recall:answer-48-DDoS-protection-at-no-extra-cost)

49\. Experts help during a DDoS attack, and scaling costs are covered\
[AWS Shield Advanced](recall:answer-49-expert-help-during-an-attack)

50\. Block web requests that hide SQL commands\
[AWS WAF](recall:answer-50-blocking-hidden-SQL-commands)

51\. Rules against web attacks, rolled out to 40 accounts from one place\
[AWS Firewall Manager](recall:answer-51-the-same-rules-in-many-accounts)

52\. Raise the alarm when an instance contacts an address known for malware\
[Amazon GuardDuty](recall:answer-52-contact-with-a-malware-address)

53\. Trace a finding back to its cause through weeks of activity\
[Amazon Detective](recall:answer-53-tracing-a-finding-back)

54\. Scan instances and container images for known vulnerabilities\
[Amazon Inspector](recall:answer-54-scanning-for-vulnerabilities)

55\. Find credit card numbers in S3 buckets\
[Amazon Macie](recall:answer-55-credit-card-numbers-in-S3)

56\. One ranked list of the security findings from all accounts\
[AWS Security Hub](recall:answer-56-one-list-of-findings)

### Round 7: Records, rules and proof

57\. Who deleted the table on Sunday, and from which IP address?\
[AWS CloudTrail](recall:answer-57-who-deleted-the-table)

58\. Collect log files and raise an alarm when errors pile up\
[Amazon CloudWatch](recall:answer-58-log-files-and-an-alarm)

59\. How was this security group set up in March?\
[AWS Config](recall:answer-59-a-security-group-in-March)

60\. Download the SOC and ISO reports about AWS\
[AWS Artifact](recall:answer-60-SOC-and-ISO-reports)

61\. Nobody in these accounts may use another Region, not even an administrator\
[A service control policy (SCP)](recall:answer-61-a-limit-for-administrators-too)

62\. Set up a multi-account environment by best practice\
[AWS Control Tower](recall:answer-62-a-new-multi-account-environment)

63\. All IAM users in one list, with key age and MFA status\
[The IAM credential report](recall:answer-63-one-list-of-all-users)

64\. Check the account for open ports, idle resources and limits\
[AWS Trusted Advisor](recall:answer-64-checking-the-whole-account)

> [!WARNING]
> Costly mix-up: CloudTrail knows who did it, Config how it is set up, and CloudWatch how it is running ([lesson 15](/learn/clf-c02/15-logging-auditing-governance)).

## Domain 3: Cloud Technology and Services

34% of the exam, and the most names.

### Round 8: Places and compute

65\. Separate groups of data centers within one Region\
[Availability Zones](recall:answer-65-groups-of-data-centers)

66\. The places where Amazon CloudFront keeps copies near users\
[Edge locations](recall:answer-66-where-copies-are-kept)

67\. AWS hardware in the company's own building\
[AWS Outposts](recall:answer-67-hardware-in-your-own-building)

68\. The same network, servers and database, built again from a template\
[AWS CloudFormation](recall:answer-68-building-from-a-template)

69\. Upload a web application's code, and AWS sets up the servers\
[AWS Elastic Beanstalk](recall:answer-69-uploading-a-web-application)

70\. A few seconds of code whenever a file arrives, and no cost in between\
[AWS Lambda](recall:answer-70-a-few-seconds-of-code)

71\. Containers that run for months, with no servers to manage\
[AWS Fargate](recall:answer-71-containers-without-servers)

72\. A managed control plane for Kubernetes\
[Amazon EKS](recall:answer-72-managed-Kubernetes)

73\. More EC2 instances at noon and fewer at night, automatically\
[Amazon EC2 Auto Scaling](recall:answer-73-more-instances-at-noon)

74\. One address for six web servers, and only healthy ones get requests\
[Elastic Load Balancing](recall:answer-74-one-address-for-six-servers)

### Round 9: Storage and databases

75\. Nobody can say which objects in S3 will be read again\
[S3 Intelligent-Tiering](recall:answer-75-objects-nobody-can-predict)

76\. Kept for ten years, almost never read, and a two-day wait is fine\
[S3 Glacier Deep Archive](recall:answer-76-files-kept-for-ten-years)

77\. Move objects to a cheaper storage class automatically after 90 days\
[An S3 Lifecycle policy](recall:answer-77-moving-objects-after-90-days)

78\. The disk of one EC2 instance, and the data survives a stop\
[Amazon EBS](recall:answer-78-a-disk-that-survives-a-stop)

79\. Many Linux servers open the same folder at once\
[Amazon EFS](recall:answer-79-a-folder-for-many-Linux-servers)

80\. Windows file shares over SMB, managed in the AWS Cloud\
[Amazon FSx for Windows File Server](recall:answer-80-shares-over-SMB)

81\. Office programs save to a shared folder, and the files land in S3\
[AWS Storage Gateway](recall:answer-81-a-shared-folder-in-the-office)

82\. The database switches to a standby when its Availability Zone fails\
[A Multi-AZ deployment](recall:answer-82-a-standby-database)

83\. Reports slow down an RDS database, so they get their own copy\
[A read replica](recall:answer-83-reports-with-their-own-copy)

84\. A serverless NoSQL table that finds each item by its key\
[Amazon DynamoDB](recall:answer-84-a-serverless-NoSQL-table)

85\. Popular answers come from memory instead of the relational database\
[Amazon ElastiCache](recall:answer-85-answers-from-memory)

### Round 10: Networks

86\. A firewall around one instance that has only allow rules\
[A security group](recall:answer-86-a-firewall-around-one-instance)

87\. Block one IP address for a whole subnet\
[A network ACL](recall:answer-87-blocking-an-address-for-a-subnet)

88\. Private servers fetch updates, but nobody outside can reach them\
[A NAT gateway](recall:answer-88-private-servers-that-fetch-updates)

89\. A private line to the data center that avoids the internet\
[AWS Direct Connect](recall:answer-89-a-private-line)

90\. Connect the whole office over its internet line by tomorrow, encrypted\
[AWS Site-to-Site VPN](recall:answer-90-connecting-the-office-by-tomorrow)

91\. Turns a domain name into an IP address\
[Amazon Route 53](recall:answer-91-a-domain-name)

92\. Videos start faster, because copies are stored close to the viewers\
[Amazon CloudFront](recall:answer-92-videos-close-to-viewers)

93\. Two fixed IP addresses for a UDP game in several Regions\
[AWS Global Accelerator](recall:answer-93-fixed-addresses-for-a-game)

94\. One hub for 40 VPCs and two offices\
[AWS Transit Gateway](recall:answer-94-one-hub-for-40-VPCs)

### Round 11: Data, AI and messages

95\. A SQL question about files in Amazon S3, with nothing to set up\
[Amazon Athena](recall:answer-95-a-SQL-question-about-files)

96\. Take in a stream of clicks and react within seconds\
[Amazon Kinesis](recall:answer-96-a-stream-of-clicks)

97\. A data warehouse for years of sales data\
[Amazon Redshift](recall:answer-97-a-data-warehouse)

98\. Read names and amounts from scanned invoices\
[Amazon Textract](recall:answer-98-scanned-invoices)

99\. Turn recorded phone calls into written text\
[Amazon Transcribe](recall:answer-99-recorded-phone-calls)

100\. Build and train a model on your own data\
[Amazon SageMaker AI](recall:answer-100-training-your-own-model)

101\. Orders wait safely until a slower program picks them up\
[Amazon SQS](recall:answer-101-orders-that-wait)

102\. One message goes to email, SMS and a function at once\
[Amazon SNS](recall:answer-102-one-message-to-many-receivers)

103\. Which part of the application makes this request slow?\
[AWS X-Ray](recall:answer-103-the-slow-part-of-a-request)

> [!WARNING]
> Costly mix-up: SQS keeps a message until one receiver fetches it, and SNS sends it to all subscribers at once ([lesson 28](/learn/clf-c02/28-application-integration)).

## Domain 4: Billing, Pricing, and Support

12% of the exam, with the clearest phrases.

### Round 12: Prices and costs

104\. The lowest EC2 price for jobs that may be interrupted\
[Spot Instances](recall:answer-104-jobs-that-may-be-interrupted)

105\. No commitment, no interruptions, and no known end date\
[On-Demand Instances](recall:answer-105-no-commitment)

106\. One hourly commitment that covers EC2, Fargate and Lambda\
[A Compute Savings Plan](recall:answer-106-one-commitment-for-three-services)

107\. The software license counts the cores of the physical server\
[A Dedicated Host](recall:answer-107-a-license-that-counts-cores)

108\. What will the new system cost? Nothing is running yet\
[AWS Pricing Calculator](recall:answer-108-the-price-of-a-planned-system)

109\. An email as soon as the cost forecast passes the limit\
[AWS Budgets](recall:answer-109-an-email-about-the-limit)

110\. A chart shows which service got more expensive in six months\
[AWS Cost Explorer](recall:answer-110-a-chart-of-past-months)

111\. A line for every hour and resource, in files in S3\
[AWS Cost and Usage Report](recall:answer-111-every-hour-as-a-line)

### Round 13: Bills, plans and people

112\. One bill for 14 accounts, with their usage added up\
[Consolidated billing](recall:answer-112-one-bill-for-14-accounts)

113\. Three projects share one account, and finance wants the cost of each\
[Cost allocation tags](recall:answer-113-three-projects-in-one-account)

114\. The lowest support plan that accepts technical cases\
[AWS Business Support+](recall:answer-114-the-lowest-plan-for-technical-cases)

115\. The lowest support plan with a designated Technical Account Manager\
[AWS Enterprise Support](recall:answer-115-the-lowest-plan-with-a-TAM)

116\. Will planned maintenance by AWS affect our servers?\
[AWS Health Dashboard](recall:answer-116-maintenance-that-affects-our-servers)

117\. Ask other AWS users a question in public, at no cost\
[AWS re:Post](recall:answer-117-asking-other-users)

118\. AWS's own consultants work on a paid project with your team\
[AWS Professional Services](recall:answer-118-consultants-for-a-paid-project)

119\. Subscribe to another company's software and pay for it on the AWS bill\
[AWS Marketplace](recall:answer-119-software-from-another-company)

> [!WARNING]
> Costly mix-up: AWS Budgets writes to you, and AWS Cost Explorer waits until you look ([lesson 34](/learn/clf-c02/34-cost-management-tools)).

## How the exam asks it

A real stem wraps the phrase in a story. Say your answer before you look at the options. Then search the stem for the second fact. If it doesn't fit your answer, it usually names the neighbor.

Try it. "Nightly job" and "lowest cost" call up one answer at once.

```exam-question
{
  "task": "4.1",
  "stem": "A company is looking for the lowest-cost way to run a nightly job on Amazon EC2 for the next two months. A trainee suggests Spot Instances. Which additional fact would make On-Demand Instances the better choice?",
  "cues": ["lowest-cost", "Spot Instances", "additional fact"],
  "options": [
    { "text": "The job is made of many small parts, and each part can be repeated.", "why": "Then an interruption costs almost nothing, because only one small part has to run again. This is ideal for Spot." },
    { "text": "The job may run at any time between midnight and 6 a.m.", "why": "Freedom in time helps Spot. The job can wait until spare capacity is available." },
    { "text": "The job saves its progress every minute and can continue from there.", "why": "Work that can stop and continue is what Spot Instances are made for." },
    { "text": "The job has to start again from zero if its server is taken away.", "correct": true, "why": "AWS can take Spot Instances back with two minutes of warning. A job that loses everything each time may never finish, so it needs instances that keep running." }
  ],
  "rule": "Lowest price and may be interrupted: Spot. Take away the second half, and it is On-Demand."
}
```

## Key takeaways

- Say the answer before you uncover it. Recalling trains your memory better than rereading.
- Write down your misses, look them up, and repeat only those.
- A phrase gives you a first answer, and a second fact in the stem confirms or changes it.
- Know the six advantages, the six pillars, the CAF perspectives and the 7 Rs by heart, because the wrong options come from the same list.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.5",
  "stem": "A company wants to connect its data center with its Amazon VPC. Two services come to mind: AWS Direct Connect and AWS Site-to-Site VPN. Which additional requirement points to AWS Site-to-Site VPN?",
  "cues": ["connect its data center", "additional requirement"],
  "options": [
    { "text": "The traffic must not travel over the public internet.", "why": "A Site-to-Site VPN is an encrypted tunnel through the internet. This requirement points to Direct Connect." },
    { "text": "The connection has to work by the end of this week.", "correct": true, "why": "A VPN uses the internet line that is already there, so it can be set up quickly. A Direct Connect line usually takes weeks." },
    { "text": "Every night, 20 TB must arrive at the same steady speed.", "why": "The speed of the internet changes from hour to hour. Steady performance for large transfers points to Direct Connect." },
    { "text": "The servers in the data center must reach private IP addresses in the VPC.", "why": "Both services make this possible, so it can't decide between them." }
  ],
  "rule": "Quick, encrypted, over the internet you already have: Site-to-Site VPN. Private and steady: Direct Connect."
}
```
```exam-question
{
  "task": "1.3",
  "stem": "A company will move an application from its data center to AWS. The first plan is to rehost it. Which change to the plan would turn it into a replatform?",
  "cues": ["rehost", "replatform"],
  "options": [
    { "text": "The move has to be finished four months earlier than planned.", "why": "A shorter deadline is a reason to rehost, because nothing has to be changed on the way." },
    { "text": "All 60 servers of the application will move, not only the first ten.", "why": "The number of servers doesn't change the strategy. Sixty servers that move as they are have still been rehosted." },
    { "text": "The application's code will be split into independent microservices.", "why": "This changes the design of the application itself, and that is a refactor." },
    { "text": "The application's database will run on Amazon RDS after the move.", "correct": true, "why": "One part is swapped for a managed service while the application keeps its design. A few improvements on the way make it a replatform." }
  ],
  "rule": "Nothing changes: rehost. A managed service on the way: replatform. A new design: refactor."
}
```
```exam-question
{
  "task": "2.4",
  "stem": "A company runs a public website behind an Application Load Balancer. After an attack, it asks which AWS service would have protected it. Which description of the attack points to AWS WAF and not to AWS Shield Advanced?",
  "cues": ["description of the attack", "AWS WAF"],
  "options": [
    { "text": "The search field received text that contained database commands.", "correct": true, "why": "This is SQL injection. AWS WAF looks inside web requests and can block the ones that carry such commands." },
    { "text": "Millions of meaningless network packets per second reached the site.", "why": "A flood of packets is a DDoS attack on the network, and that is what AWS Shield is for." },
    { "text": "The attack lasted two days, and nobody in the company knew how to react.", "why": "This speaks for AWS Shield Advanced, which gives access to AWS's DDoS response team." },
    { "text": "The servers scaled out to absorb the flood, and the bill was very high.", "why": "Protection against the costs of scaling during a DDoS attack is part of AWS Shield Advanced." }
  ],
  "rule": "Harmful content inside a web request: AWS WAF. A flood that is only meant to overload: AWS Shield."
}
```
