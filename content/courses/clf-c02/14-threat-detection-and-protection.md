---
title: "Threat detection and protection"
description: "Eight AWS security services and the one job of each: Shield, WAF and Firewall Manager at the front door, GuardDuty, Detective, Inspector and Macie inside your account, and Security Hub to see every finding."
section: "Security and Compliance"
order: 14
---

A food delivery startup has a bad Monday. At nine its website crawls, because thousands of hijacked machines are flooding it with junk traffic. At eleven someone types database commands into the search box, hoping the app will run them. After lunch, someone uses an access key a developer pushed to a public code repository to launch servers in a Region the company never uses, and the servers begin mining cryptocurrency. Meanwhile, one container image carries a library with a publicly known flaw, and a test bucket in Amazon S3 holds a spreadsheet of customers' home addresses.

Five problems, in five places: the traffic arriving from the internet, the requests inside it, the activity in the account, the software on the servers, and the data in storage. AWS has a security service watching each place. Their names sound alike, so every exam question about them comes down to one skill: matching a problem to the service that looks where the problem is.

> [!IDEA]
> Each security service has one job in one place, so find where the problem is (traffic at the front door, activity in the account, software on a server, data in S3) and the service follows.

## Where each service looks

Here is the map. Read it from the top: the front door where traffic arrives, then three places inside your account, and on the right the one place where all their reports come together.

![Where each service looks, in four rows. The front door, web traffic arriving from the internet: Shield absorbs DDoS floods, WAF filters web requests, and Firewall Manager sets the same rules in every account. Account activity, meaning API calls, traffic and DNS: GuardDuty detects threats, then Detective finds the root cause. Workloads, meaning EC2, container images and Lambda: Inspector finds vulnerable software and network exposure. Data in Amazon S3: Macie finds sensitive data such as personal data. Arrows from the three inside rows lead to Security Hub, which holds every finding in one place.](/learn/clf-c02/14-where-they-look.svg)

When one of these services spots a problem, it records a **finding**: a report that names the problem, the resource it affects and how severe it is.

Every service on the map is a tool for your side of the shared responsibility line from [lesson 10](/learn/clf-c02/10-shared-responsibility). AWS runs the services, but turning them on, reading what they report and fixing it is security in the cloud, and so it is yours. The one exception is Shield Standard, which protects every AWS customer without being asked.

When a question describes a problem, find its row first. Within a row only two or three services compete, and the sections below separate them.

## The front door: Shield, WAF and Firewall Manager

A website faces two kinds of attack at its front door, and they need different guards.

The first is brute force. In a **distributed denial of service (DDoS)** attack, thousands of machines, often hijacked computers and devices, send so much traffic at once that real customers cannot get through. No single packet is clever; the damage is the volume. The guard for this is **AWS Shield**.

The second is a clever request. **SQL injection** hides database commands inside an ordinary-looking form field, hoping the application will run them. **Cross-site scripting** (XSS) slips a script into a page so that it runs in other visitors' browsers. Each request looks almost normal, so the guard has to read what is inside it. That guard is **AWS WAF**, a web application firewall.

![Three kinds of traffic meet two guards on the way to an app. A flood from thousands of machines is absorbed by Shield. A request hiding SQL injection passes Shield, because it is a single request, and WAF blocks it with an HTTP 403 response. A normal order from one customer passes both and reaches the app. WAF runs on CloudFront, Application Load Balancers, API Gateway and more.](/learn/clf-c02/14-two-guards.svg)

Read the picture row by row. The flood never reaches the app: Shield absorbs it. The injection passes Shield, because it is one polite-looking request, and WAF stops it. The normal order passes both.

**Shield** comes in two tiers, and the exam asks which one a scenario needs:

| | Shield Standard | Shield Advanced |
| --- | --- | --- |
| Price | No additional charge | A paid subscription: at the time of writing, from about 3,000 USD a month with a one-year commitment |
| Turned on | Automatically, for every AWS customer | You subscribe, then choose the resources to protect |
| Protects against | The most common network and transport layer attacks: floods of packets and connections | Larger and more sophisticated attacks, including floods of web requests, with AWS WAF included for protected resources |
| Resources | Everything on AWS, with the most benefit on CloudFront, Route 53 and Global Accelerator | CloudFront, Route 53, Global Accelerator, Elastic Load Balancing and EC2 Elastic IP addresses |
| During an attack | Automatic mitigation | 24/7 access to the AWS Shield Response Team (SRT), DDoS specialists, and near real-time attack notifications |
| On the bill | Nothing extra | DDoS cost protection: credits for the scaling charges an attack causes |

Shield Standard works best on CloudFront, Route 53 and Global Accelerator, which [lesson 08](/learn/clf-c02/08-global-infrastructure) placed in edge locations around the world: an attack is absorbed there, far from your servers. Shield Advanced is for companies whose downtime costs real money, such as a bank or an online game mid-tournament. Two of its features are favorite trigger words: the response team you can call during an attack, and cost protection, because servers that scale out to absorb an attack would otherwise be billed for it.

**WAF** works with rules you choose. A rule can match requests by IP address or country of origin, look for SQL injection or cross-site scripting anywhere in the request, or limit an address that sends too many requests too fast (a rate-based rule). A matching request is blocked (the caller receives HTTP 403 Forbidden), allowed or just counted. AWS and AWS Marketplace sellers also offer ready-made rule sets, called managed rules. You attach WAF to whatever receives your web requests: an Amazon CloudFront distribution, an Application Load Balancer, an Amazon API Gateway REST API and a few others. It reads web requests (HTTP and HTTPS), nothing else.

Now picture a company with 50 AWS accounts, one per team, grouped in AWS Organizations, the service that manages many accounts together (lesson 15 covers it). Setting WAF rules by hand in 50 accounts, and remembering to do it in every new one, is how gaps appear. **AWS Firewall Manager** lets the security team set its protections once and applies them across the organization's accounts and resources, including accounts and resources added later. It manages AWS WAF rules, Shield Advanced protection, and the VPC security groups that lesson 10 called each instance's firewall, among others. Firewall Manager inspects no traffic itself: it is the manager of the guards, and it needs AWS Organizations to work.

AWS Network Firewall, which Firewall Manager can also manage, is on the exam guide's out-of-scope list. You will not be tested on it.

## Inside your account: GuardDuty, Detective, Inspector and Macie

Guards at the front door cannot see a stolen key being used, a flaw in your software, or a spreadsheet in the wrong bucket. Four services look inside the account, and each answers one question.

| Service | Its question | Where it looks | Example finding |
| --- | --- | --- | --- |
| Amazon GuardDuty | Is something bad happening? | Account activity: CloudTrail management events, VPC Flow Logs, DNS logs | An access key making API calls at 3 a.m. from a country where nobody works |
| Amazon Detective | How did it start, and what did it touch? | The same activity plus GuardDuty findings, up to a year back | Everything that key did in the past month, linked together |
| Amazon Inspector | What is weak, before anyone exploits it? | EC2 instances, container images in Amazon ECR, Lambda functions | An old library with a known flaw inside a container image |
| Amazon Macie | What is sensitive, and where? | Objects and bucket settings in Amazon S3 | A spreadsheet of home addresses in a test bucket |

**Amazon GuardDuty** is a threat detection service. The moment you turn it on, it reads three sources: AWS CloudTrail management events (the record of API calls that lesson 15 covers), VPC Flow Logs (which addresses your EC2 instances talk to), and DNS logs (which domain names they look up). You install no agents and set up none of those logs, because GuardDuty reads its own copy. It compares what it sees with threat intelligence, such as lists of known malicious IP addresses and domains, and with machine learning models of what is normal for your account. The startup's leaked key, launching servers in an unused Region that look up cryptocurrency mining domains, is exactly what it reports. Optional protection plans extend it to S3 data access, Amazon EKS, Amazon RDS logins, Lambda and malware scanning.

**Amazon Detective** starts where a GuardDuty finding ends. The finding says a key was used from an unusual place; the analyst then asks what else that key did, since when, and which resources it touched. Detective links CloudTrail activity, VPC Flow Logs and GuardDuty findings from up to a year back into visualizations, so the root cause can be found without writing queries. It investigates findings; it does not raise them.

**Amazon Inspector** is a vulnerability management service. It discovers your EC2 instances, container images in Amazon ECR and Lambda functions by itself, and keeps scanning them for software vulnerabilities and unintended network exposure, such as an instance reachable from the internet on a port nobody meant to open. Publicly known software flaws have IDs called CVEs (Common Vulnerabilities and Exposures), and when a new CVE affects your software, Inspector rescans by itself. It tells you what to patch; on EC2 the patching is still yours, as lesson 10 showed.

**Amazon Macie** inventories your S3 buckets and uses machine learning and pattern matching to find sensitive data in the objects: personal data such as names, addresses and national ID numbers, financial data such as credit card numbers, and credentials. It also watches bucket settings and raises a finding when, for example, a bucket becomes publicly accessible. Macie looks only in Amazon S3.

> [!WARNING]
> Detection is not protection. GuardDuty, Detective, Inspector and Macie report problems; none of them blocks traffic or fixes anything by itself. A question that asks to block or stop something wants a guard, such as Shield, WAF or a security group. A question that asks to find or detect something wants a detector.

One trap deserves its own sentence: S3 in a question does not automatically mean Macie. Macie looks at what is in a bucket. Someone reading the bucket at 3 a.m. from an IP address on a threat list is activity, and activity is GuardDuty.

## One view of every finding: Security Hub

By now the startup has findings in four consoles, in every account and Region it uses. **AWS Security Hub** is the one place they come together. It collects findings from GuardDuty, Inspector, Macie and other AWS services and partner products, across accounts and Regions, puts them in one format and helps rank them, so the security team starts with what matters most. It also runs automated checks of your accounts against security standards, such as AWS Foundational Security Best Practices and the CIS benchmark, and reports each setting that falls short. How closely your settings match those practices is called your security **posture**.

Apart from those checks, Security Hub does not go looking for problems itself. It neither watches activity like GuardDuty nor investigates like Detective: it is where you see, sort and act on what the others report.

> [!NOTE]
> Exam guide v1.3 says AWS Security Hub, and it means the service described above: one place for findings, plus automated best-practice checks. In the console you will meet two names. In 2025 AWS renamed the original service AWS Security Hub CSPM (cloud security posture management), which runs the best-practice checks, and launched a new AWS Security Hub, generally available since December 2025, that gathers findings from Security Hub CSPM, GuardDuty, Inspector and Macie and correlates them to rank the most urgent risks. On the exam, answer AWS Security Hub.

Here are all eight services, one card each. The "Exam says" line on every card holds the words that will point at it.

```concept-cards
{
  "title": "Eight security services, one job each",
  "cards": [
    {
      "tag": "Front door",
      "name": "AWS Shield",
      "body": "Protects against DDoS attacks. Shield Standard is automatic and at no additional charge for every customer. Shield Advanced is paid and adds wider coverage, a 24/7 response team and cost protection.",
      "cues": ["DDoS", "flood of traffic", "Shield Response Team", "DDoS cost protection"],
      "not": "AWS WAF, which reads each web request against your rules."
    },
    {
      "tag": "Front door",
      "name": "AWS WAF",
      "body": "A web application firewall: filters HTTP and HTTPS requests by rules such as SQL injection, cross-site scripting, IP addresses, countries and request rates. Runs on CloudFront, Application Load Balancers and API Gateway.",
      "cues": ["SQL injection", "cross-site scripting", "block countries or IP addresses", "rate limit"],
      "not": "AWS Shield, the DDoS service."
    },
    {
      "tag": "Across accounts",
      "name": "AWS Firewall Manager",
      "body": "Sets WAF rules, Shield Advanced protection and security group rules once, and applies them across the accounts of an AWS Organizations organization, including accounts added later.",
      "cues": ["many accounts", "centrally manage firewall rules", "AWS Organizations", "new accounts automatically"],
      "not": "AWS WAF itself, which filters requests where it is attached."
    },
    {
      "tag": "Activity",
      "name": "Amazon GuardDuty",
      "body": "Threat detection: reads CloudTrail management events, VPC Flow Logs and DNS logs, compares them with threat intelligence and machine learning, and reports malicious or unusual activity. Nothing to install.",
      "cues": ["malicious activity", "compromised credentials", "unusual API calls", "cryptocurrency mining"],
      "not": "Amazon Inspector, which looks for weak software, not suspicious behavior."
    },
    {
      "tag": "Activity",
      "name": "Amazon Detective",
      "body": "Investigates findings: links up to a year of CloudTrail activity, VPC Flow Logs and GuardDuty findings into visualizations that show what happened, since when, and what it touched.",
      "cues": ["root cause", "investigate a finding", "visualize", "security incident"],
      "not": "Amazon GuardDuty, which raises the finding that Detective investigates."
    },
    {
      "tag": "Workloads",
      "name": "Amazon Inspector",
      "body": "Vulnerability management: discovers EC2 instances, container images in Amazon ECR and Lambda functions, and keeps scanning them for software vulnerabilities and unintended network exposure.",
      "cues": ["software vulnerabilities", "CVEs", "unintended network exposure", "scan container images"],
      "not": "Amazon GuardDuty, which watches activity rather than installed software."
    },
    {
      "tag": "Data",
      "name": "Amazon Macie",
      "body": "Finds sensitive data in Amazon S3, such as personal data, financial data and credentials, with machine learning and pattern matching, and flags buckets that become publicly accessible.",
      "cues": ["sensitive data", "personal data", "PII", "S3 buckets"],
      "not": "Amazon GuardDuty, which watches who reads a bucket, not what is in it."
    },
    {
      "tag": "One view",
      "name": "AWS Security Hub",
      "body": "Collects and ranks findings from GuardDuty, Inspector, Macie and other services across accounts and Regions, and checks your accounts against security standards such as AWS Foundational Security Best Practices.",
      "cues": ["single view of findings", "aggregate findings", "security posture", "security standards"],
      "not": "Amazon Detective, which investigates one finding in depth."
    }
  ]
}
```

## How the exam asks it

Questions on this lesson describe a problem and offer security services that each answer some other question. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "DDoS", "flood of traffic", "stay available during an attack" | AWS Shield | AWS WAF, which filters requests by rules but is not the DDoS service |
| "24/7 DDoS response team", "protection from scaling charges during an attack" | AWS Shield Advanced | Shield Standard, which has neither |
| "SQL injection", "cross-site scripting", "block IP addresses or countries", "limit requests per IP" | AWS WAF | Shield, which absorbs floods but does not read what a request contains |
| "manage firewall rules across many accounts", "AWS Organizations", "new accounts automatically" | AWS Firewall Manager | WAF or security groups set up one account at a time |
| "malicious activity", "compromised credentials", "unusual API calls", "cryptocurrency mining" | Amazon GuardDuty | Inspector, which looks for weak software, not activity |
| "investigate", "root cause", "what else did it touch" | Amazon Detective | GuardDuty, which raises the finding but is not the investigation tool |
| "software vulnerabilities", "CVEs", "unintended network exposure", "scan EC2 instances or container images" | Amazon Inspector | GuardDuty, which watches behavior, not installed software |
| "sensitive data", "personal data", "PII" in Amazon S3 | Amazon Macie | GuardDuty, which watches who uses a bucket, not what is in it |
| "one view of security findings", "aggregate findings across accounts", "security standards such as CIS" | AWS Security Hub | Detective, which digs into one finding, or Trusted Advisor (lesson 16) |

> [!TIP]
> Two questions settle almost every item here. Where is the problem: traffic, activity, software or data? And what does the question want done with it: block it, detect it, investigate it, or see everything in one place?

Here is the classic front-door trap. Two options sound protective; only one reads requests.

```exam-question
{
  "task": "2.4",
  "stem": "An online bookstore runs its website behind Amazon CloudFront and an Application Load Balancer. Its logs show requests that hide SQL statements in the search field, and the security team wants to block requests like these before they reach the application. Which AWS service should the team use?",
  "cues": ["hide SQL statements", "block requests like these"],
  "options": [
    { "text": "AWS Shield Standard", "why": "Shield Standard absorbs floods of network traffic, and it is already on. It does not read what a single request contains, so an injection attempt passes it." },
    { "text": "AWS WAF", "correct": true, "why": "WAF inspects each web request against rules, and SQL injection is one of its built-in rule types. Attached to CloudFront or the load balancer, it blocks matching requests before they reach the app." },
    { "text": "Amazon GuardDuty", "why": "GuardDuty detects suspicious activity in account logs. It reports threats, but it does not sit in front of the website and it blocks nothing." },
    { "text": "Amazon Inspector", "why": "Inspector scans servers, images and functions for vulnerable software. It might reveal the weakness the attacker is probing for, but it does not filter requests." }
  ],
  "rule": "Blocking web requests by what they contain (SQL injection, cross-site scripting, IP addresses, countries) is WAF. Absorbing a flood is Shield."
}
```

Detection questions often come as multiple response, with each correct option looking at the same server from a different angle.

```exam-question
{
  "task": "2.2",
  "stem": "A company runs its application on Amazon EC2 instances. The security team has two requirements: be alerted if an instance starts communicating with domains associated with cryptocurrency mining, and get a list of the instances that run software with known vulnerabilities. Which AWS services meet these requirements?",
  "cues": ["cryptocurrency mining", "software with known vulnerabilities"],
  "options": [
    { "text": "Amazon GuardDuty", "correct": true, "why": "Contact with cryptocurrency mining domains shows up in DNS and network logs, which GuardDuty reads and compares with threat intelligence. It is the threat detection service." },
    { "text": "Amazon Macie", "why": "Macie finds sensitive data in Amazon S3. Neither requirement is about data in buckets." },
    { "text": "Amazon Detective", "why": "Detective investigates the root cause of a finding after it is raised. It is not the service that raises the alert." },
    { "text": "Amazon Inspector", "correct": true, "why": "Inspector discovers EC2 instances by itself and scans them for software vulnerabilities, listing every affected instance." },
    { "text": "AWS WAF", "why": "WAF filters incoming web requests. An instance's outgoing traffic and its installed software are both outside its view." }
  ],
  "rule": "Suspicious behavior is GuardDuty; weak software is Inspector. Both can watch the same EC2 instance, from different angles."
}
```

## Key takeaways

- AWS Shield protects against DDoS attacks: Shield Standard is automatic and at no additional charge for every customer, and Shield Advanced is a paid subscription that adds 24/7 access to the Shield Response Team, DDoS cost protection and wider coverage.
- AWS WAF filters web requests by rules, such as SQL injection, cross-site scripting, IP addresses, countries and request rates, on CloudFront, Application Load Balancers and API Gateway.
- AWS Firewall Manager applies WAF rules, Shield Advanced protection and security group rules across the accounts of an AWS Organizations organization, including accounts added later.
- Amazon GuardDuty detects threats in account activity, Amazon Detective investigates their root cause, Amazon Inspector scans workloads for software vulnerabilities, and Amazon Macie finds sensitive data in Amazon S3.
- AWS Security Hub collects the other services' findings in one place and checks your accounts against security standards.
- Detection services report problems but block nothing; blocking is the job of Shield, WAF and security groups.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.4",
  "stem": "A company manages 40 AWS accounts with AWS Organizations and creates new accounts every month. The security team wants the same AWS WAF rules on every Application Load Balancer in every account, including accounts that do not exist yet, without configuring each account by hand. Which service should it use?",
  "cues": ["40 AWS accounts", "accounts that do not exist yet"],
  "options": [
    { "text": "AWS Shield Advanced", "why": "Shield Advanced adds DDoS protection to the resources you choose. It does not distribute WAF rules across accounts." },
    { "text": "AWS Security Hub", "why": "Security Hub collects and ranks security findings. It reports on accounts but does not deploy rules to them." },
    { "text": "AWS Firewall Manager", "correct": true, "why": "Firewall Manager sets WAF rules once and applies them across the organization's accounts and resources, including accounts and resources added later." },
    { "text": "AWS WAF, configured separately in each account", "why": "This works today, but it is the manual work the team wants to avoid, and every new account stays unprotected until someone remembers it." }
  ],
  "rule": "Firewall rules across many accounts, applied automatically to new ones, is Firewall Manager."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "Amazon GuardDuty reports that an IAM user's access key made API calls from a country where the company has no staff. The security analyst now needs to see what else that user did over the past weeks, and which resources it touched, to find out how the incident started. Which AWS service should the analyst use?",
  "cues": ["what else that user did", "how the incident started"],
  "options": [
    { "text": "Amazon Detective", "correct": true, "why": "Detective links CloudTrail activity, network flows and GuardDuty findings into visualizations of up to a year of history, built for finding the root cause and scope of a finding." },
    { "text": "Amazon GuardDuty", "why": "GuardDuty already did its job by raising the finding. Tracing everything the user did to find the cause is Detective's job." },
    { "text": "Amazon Inspector", "why": "Inspector scans for software vulnerabilities. A misused access key is not a software flaw." },
    { "text": "Amazon Macie", "why": "Macie finds sensitive data in Amazon S3. It does not trace what an IAM user did." }
  ],
  "rule": "GuardDuty raises the alarm; Detective finds out how it started."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "A two-person startup has just launched its website on Amazon CloudFront. The founders ask what protection they have against common DDoS attacks, since they have not bought or configured any security service. What is true?",
  "cues": ["common DDoS attacks", "have not bought or configured"],
  "options": [
    { "text": "They have none until they subscribe to AWS Shield Advanced.", "why": "Shield Advanced adds more, but basic DDoS protection does not depend on it. Every customer already has Shield Standard." },
    { "text": "They have none until they write AWS WAF rules.", "why": "WAF filters requests by rules you choose, and it is billed for use. Protection against common network floods is already on without it." },
    { "text": "Amazon GuardDuty blocks DDoS traffic as soon as it is turned on.", "why": "GuardDuty detects threats in account activity and blocks nothing. It is not a DDoS service." },
    { "text": "AWS Shield Standard already protects them, automatically and at no additional charge.", "correct": true, "why": "Shield Standard protects every AWS customer against the most common network and transport layer DDoS attacks, and CloudFront at the edge benefits from it most." }
  ],
  "rule": "Shield Standard is automatic and free for everyone; Shield Advanced is the paid upgrade."
}
```
