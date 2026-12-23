---
title: "Compliance and where to find security help"
description: "AWS Artifact for AWS's audit reports and agreements, why compliance depends on industry, place and service, and where to read, buy, report and check when you need security help."
section: "Security and Compliance"
order: 16
---

A four-person startup sells appointment software to clinics in the United States and runs all of it on AWS. Before signing, its first hospital customer sends a security questionnaire. Send us an independent audit report on the data centers that will hold our patients' data. Show us your agreement with your cloud provider for handling health data, as US law requires. Confirm that every service you use is allowed to hold that data. And tell us who in your company can read it.

The startup owns no data center, yet the first request is easy: independent auditors examine AWS's infrastructure, and their reports are a download away. No AWS report can answer the last request, though, because who can read the data is the startup's own decision, as [lesson 10](/learn/clf-c02/10-shared-responsibility) showed.

> [!IDEA]
> Compliance is shared like security: AWS Artifact gives you the proof for AWS's half, you prove your own half, and every promise depends on the program, the service and the Region.

## AWS Artifact: the proof for AWS's half

**Compliance** means following the rules that a law, a regulator, an industry body or a customer's contract sets, and being able to prove it. The proof usually comes from an **audit**: an independent firm examines a company's controls, the safeguards lesson 10 described, and writes down what it found. Three names come up again and again:

- **SOC reports** (System and Organization Controls) describe a company's controls and say whether an independent auditor found them working.
- **ISO 27001** is an international standard for managing information security. A company is certified against it.
- **PCI DSS** (Payment Card Industry Data Security Standard) is the rulebook for anyone who stores, processes or sends card payment data.

When your company runs on AWS, your auditor also needs evidence about the buildings, servers and network underneath, and you have never been inside an AWS data center. So AWS has its own infrastructure audited against these programs and many others.

**AWS Artifact** is where you get the results. AWS's guide describes it as "on-demand downloads of AWS security and compliance documents": SOC reports, PCI reports, ISO certifications and more. It sits in the AWS Management Console, the documents cost nothing, and you hand them to your auditor or regulator as evidence for AWS's side. Artifact has two parts:

| | Artifact Reports | Artifact Agreements |
| --- | --- | --- |
| What it holds | Audit reports and certifications about AWS: SOC, ISO, PCI and others | Agreements between you and AWS, such as the business associate addendum |
| What you do with it | Download a report and give it to your auditor or regulator | Review and accept an agreement, and terminate it when you no longer need it |
| The exam says | "SOC report", "PCI report", "compliance documents" | "BAA", "agreement with AWS" |

The **business associate addendum (BAA)** is the agreement the exam names. HIPAA, the US law that protects health information, expects a company that lets another company handle its patients' data to have this contract with it. Companies subject to HIPAA typically need a BAA with AWS before they store protected health information (PHI), and they accept it in Artifact, once for every account if they use AWS Organizations. Artifact also holds compliance documents from some software vendors that sell in AWS Marketplace, so you can check a vendor before you buy.

![One audit, two halves. AWS's half, security of the cloud, covers the data centers, the servers, disks and network, the host operating system and virtualization, and the software of managed services, and it is proved by AWS's SOC, ISO and PCI reports downloaded from AWS Artifact. Your half, security in the cloud, covers your data, your IAM permissions, your security group and bucket rules and your encryption choices, and it is proved by your own evidence. The auditor needs both halves.](/learn/clf-c02/16-two-halves-of-an-audit.svg)

Now the half Artifact does not cover. AWS's guide adds that customers are responsible for the evidence of their own company's security and compliance. The controls you inherit from AWS, such as physical security, are proved by AWS's reports. Everything you do in the cloud is proved by you: your IAM permissions, your security group rules, whether you encrypted the data. Services such as AWS CloudTrail and AWS Config, which lesson 15 covers, gather much of that evidence.

> [!WARNING]
> Accepting the BAA does not make you HIPAA compliant, and downloading AWS's PCI report does not make your application PCI compliant. Both cover AWS's side only. AWS's HIPAA pages say plainly that customers are responsible for their own HIPAA compliance on every service they use.

## Compliance depends on industry, place and service

A **compliance program** is a standard, law or framework that AWS has been assessed against or helps its customers meet. Which ones matter to you depends on three things, and the exam guide names each of them.

The first is your industry. A bank, a hospital and a school answer to different rules. Card payments bring PCI DSS anywhere in the world; US healthcare brings HIPAA.

The second is place. Governments run programs of their own: US federal agencies require FedRAMP, the German government uses C5, Australia's uses IRAP, Singapore's MTCS and Japan's ISMAP. Other programs apply everywhere, such as SOC and ISO 27001. This is why [lesson 08](/learn/clf-c02/08-global-infrastructure) put compliance first when choosing a Region.

| Program | What it covers | Who needs it |
| --- | --- | --- |
| SOC 1, SOC 2, SOC 3 | Independent reports on AWS's controls | Almost any audited company |
| ISO 27001 | Managing information security | Companies anywhere |
| PCI DSS | Card payment data | Industry: card payments |
| HIPAA | Health information, by US law | Industry and place: US healthcare |
| FedRAMP | Cloud services for the US government | Place: US federal agencies |
| C5, IRAP, MTCS, ISMAP | National government programs | Place: Germany, Australia, Singapore, Japan |

HIPAA is a law, not a certificate. No cloud provider can be certified against laws like it, so AWS offers features, agreements such as the BAA, and guidance, and complying stays with the customer.

The third is the service, and it is the one that catches people out. Auditors do not assess "AWS" as one block. Each program covers a specific list of services, and AWS publishes the lists on a page called **AWS Services in Scope by Compliance Program**: one tab per program, with a check mark beside each service that its current reports cover. Amazon S3's user guide, for example, lists it under SOC, PCI DSS, FedRAMP and HIPAA. A newly launched service may not be on a list yet, because AWS adds services at the program's next assessment. HIPAA has a list of its own, the HIPAA Eligible Services Reference, and only services on it should hold PHI, once a BAA is in place.

Scope can depend on the Region as well. AWS's FedRAMP authorization covers the AWS GovCloud (US) Regions and four US Regions (Northern Virginia, Ohio, Oregon and Northern California), so the same service running in Frankfurt is outside it.

> [!TIP]
> Before you promise an auditor anything, check three things: the program, the service and the Region. A yes on one is not a yes on the others.

## Where to read, buy and report

When the startup gets stuck, the question it has decides where it should go. Here is the map, with Artifact and the Services in Scope page from the sections above at the top.

![Where to go for what, as eight rows. To get AWS's audit reports or the BAA, go to AWS Artifact. To check whether a service is in scope for a compliance program, the AWS Services in Scope by Compliance Program page. To fix one specific problem step by step, AWS Knowledge Center. To read AWS security guidance and bulletins, AWS Security Center. To follow new security features and how-tos, AWS Security Blog. To buy a third-party firewall or antivirus, AWS Marketplace. To report an AWS IP address attacking you, the AWS Trust and Safety team. To find open ports or a root user without MFA, AWS Trusted Advisor.](/learn/clf-c02/16-where-to-go.svg)

**AWS Knowledge Center** is a library of articles and videos, written by an AWS team, that answer the questions customers ask most often, such as how to troubleshoot an Access Denied error from Amazon S3 or how to report abuse. Since March 2023 it has lived on **AWS re:Post**, AWS's community questions-and-answers site, where its articles carry an AWS Official badge. Lesson 35 covers re:Post itself.

**AWS Security Center** is the exam guide's name for AWS's security pages on aws.amazon.com/security, titled AWS Cloud Security today. From there you reach security learning resources and best-practice guidance, the **security bulletins** (AWS's notices about vulnerabilities that affect its services, and what to do about them) and the page for reporting a vulnerability. The name Security Center comes from the exam guide, not from the site, so expect it in questions.

**AWS Security Blog** is AWS's blog for security: announcements of new security features, walkthroughs of how to use them, and best practices.

**AWS Marketplace** is a curated digital catalog of third-party software, data and services, and security is one of its categories: firewalls, endpoint protection, identity tools, SIEM products (security information and event management, which collect and analyze security logs) and ready-made rule sets for AWS WAF. Why buy there rather than from the vendor directly? The charges appear on your AWS bill, and AWS pays the seller. Products launch in a few clicks, for example as an Amazon Machine Image (a ready-to-run server image, lesson 18) or a SaaS subscription. Pricing includes free trials, hourly, annual and bring your own license. A company that has trusted one vendor's firewall for years can run the same product in front of its AWS workloads, and configuring it is still the company's job.

**The AWS Trust and Safety team** handles abuse of AWS resources: something running on AWS that attacks or harms someone else, with port scans, intrusion attempts, denial-of-service traffic, spam, phishing, malware or copyright infringement. Anyone can report it through AWS's abuse report form, AWS customer or not; AWS Support does not take these reports. AWS works with the customer whose resource it is, who is responsible for what runs in their account, and can suspend the resource if the abuse does not stop. The exam guide lists this team under Domain 4 too, and lesson 35 returns to it.

## Trusted Advisor's security checks

The startup's developer opened port 22 to the whole internet while testing and forgot about it, and nobody remembers whether the root user has MFA. Both mistakes are easy to make and easy to find.

**AWS Trusted Advisor** inspects your account and recommends changes wherever you could save money, improve availability and performance, or close security gaps. Its checks come in six categories: cost optimization, performance, security, fault tolerance, service limits and operational excellence. Each result is red (action recommended), yellow (investigation recommended) or green (no problem detected). Trusted Advisor only recommends: closing the port or turning on MFA is still your job, as lesson 10 said of security group rules.

The security checks look for settings that leave a door open:

| Security check | What it flags | On Basic Support |
| --- | --- | --- |
| MFA on root account | The root user has no MFA | Included |
| Security groups, specific ports unrestricted | Rules that open risky ports, such as 22 (SSH) or 3389 (remote desktop), to any address | Included |
| Amazon S3 Bucket Permissions | Buckets that let everyone, or any AWS user, list, upload or delete | Included |
| Amazon EBS and Amazon RDS Public Snapshots | Disk or database snapshots that any AWS account can copy | Included |
| Exposed Access Keys | Access keys found in public code repositories, or EC2 use that looks like a stolen key | Full set only |
| Root User Access Key | The root user has an access key | Full set only |
| IAM Password Policy | No password policy, or weak password rules | Full set only |

Every account gets part of Trusted Advisor at no cost. On Basic Support, the plan every account starts with, you get all the service limits checks and a few security and fault tolerance checks, including the ones marked "Included" above, and you refresh the security checks yourself. Business Support+, Enterprise Support and Unified Operations unlock every check, refresh them automatically and add the Trusted Advisor API. Lesson 35 compares the plans, and lesson 34 returns to the cost checks.

Three services that check things are easy to confuse. [Lesson 05](/learn/clf-c02/05-well-architected-framework) introduced the Well-Architected Tool and [lesson 14](/learn/clf-c02/14-threat-detection-and-protection) Security Hub:

| | AWS Trusted Advisor | AWS Security Hub | AWS Well-Architected Tool |
| --- | --- | --- | --- |
| What it is | Automated best-practice checks across your account | Security findings in one place, plus checks against security standards | A guided review of one workload |
| What it covers | Cost, performance, security, fault tolerance, service limits, operations | Security only | All six pillars |
| Exam says | "open ports", "root MFA", "public buckets", "service limits" | "aggregate findings", "security standards" | "review a workload", "high risk issues" |

## How the exam asks it

Questions on this lesson describe a need and offer four places that each answer a different one. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "SOC report", "PCI report", "compliance documents for an auditor" | AWS Artifact | Config or Security Hub, which check your own resources |
| "business associate addendum", "BAA" | AWS Artifact | Believing the BAA makes you HIPAA compliant |
| "is this service in scope for HIPAA, PCI or FedRAMP", "in this Region" | AWS Services in Scope by Compliance Program | Assuming every program covers every service in every Region |
| "third-party firewall", "security software from a vendor" | AWS Marketplace | AWS WAF or Shield, AWS's own services |
| "an AWS IP address is attacking us", "report abuse" | AWS Trust and Safety team | AWS Support, which does not take abuse reports |
| "open ports", "root user without MFA", "public buckets", "exposed access keys" | AWS Trusted Advisor | Security Hub or the Well-Architected Tool |
| "security best practices", "security bulletins", "new security features" | AWS Security Center or AWS Security Blog | Artifact, which holds audit reports, not guidance |
| "official answer to a common technical question" | AWS Knowledge Center, on re:Post | The Security Blog |

Here is the classic Artifact question. Three of the options check things, but only one holds evidence about AWS itself.

```exam-question
{
  "task": "2.2",
  "stem": "A payment processing company runs its platform on AWS. Its PCI DSS assessor asks for evidence that the AWS data centers and infrastructure under the platform meet PCI DSS requirements. Where can the company get this evidence?",
  "cues": ["PCI DSS assessor", "AWS data centers and infrastructure"],
  "options": [
    { "text": "AWS Config", "why": "Config records and evaluates the configuration of the company's own resources. It says nothing about AWS's data centers." },
    { "text": "AWS Artifact", "correct": true, "why": "Artifact provides AWS's compliance reports on demand, including its PCI DSS report, ready to hand to an assessor as evidence for AWS's side." },
    { "text": "AWS Security Hub", "why": "Security Hub checks the company's own accounts against security standards and collects findings. It covers the customer's half, not AWS's." },
    { "text": "AWS Trusted Advisor", "why": "Trusted Advisor flags risky settings in the company's account. It holds no audit reports about AWS." }
  ],
  "rule": "Evidence about AWS's own infrastructure is a report in AWS Artifact. Config, Security Hub and Trusted Advisor all look at your resources."
}
```

Trusted Advisor questions often list problems from every corner of security and ask which ones its checks catch. Sort each option by whether it is a setting, traffic, data or behavior.

```exam-question
{
  "task": "2.4",
  "stem": "A startup's security lead has just opened AWS Trusted Advisor and wants to know which problems its security checks can identify. Which problems can the Trusted Advisor security checks identify?",
  "cues": ["security checks"],
  "options": [
    { "text": "The root user does not have MFA turned on", "correct": true, "why": "MFA on root account is one of the security checks, and it is included even on Basic Support." },
    { "text": "A web request hides SQL statements in a form field", "why": "Inspecting requests is the job of AWS WAF (lesson 14). Trusted Advisor looks at account settings, not live traffic." },
    { "text": "Sensitive personal data is stored in an S3 object", "why": "Finding sensitive data inside objects is Amazon Macie. Trusted Advisor's S3 check looks at bucket permissions, not contents." },
    { "text": "A security group allows SSH on port 22 from any IP address", "correct": true, "why": "The specific-ports check flags rules that open risky ports, such as 22, to the whole internet." },
    { "text": "An EC2 instance is communicating with a known cryptocurrency mining domain", "why": "Suspicious activity like this is an Amazon GuardDuty finding. Trusted Advisor checks configuration, not behavior." }
  ],
  "rule": "Trusted Advisor flags risky settings: open ports, a root user without MFA, public buckets and snapshots, exposed keys. Traffic, data contents and behavior belong to WAF, Macie and GuardDuty."
}
```

## Key takeaways

- AWS Artifact gives free, on-demand access to AWS's compliance reports, such as SOC, ISO and PCI, and to agreements with AWS, such as the business associate addendum.
- Artifact proves AWS's half of an audit only; your data, access, configuration and encryption need your own evidence, and accepting the BAA does not make you HIPAA compliant.
- Compliance needs differ by industry and by country, and each program covers a specific list of services, sometimes only in specific Regions, published on the AWS Services in Scope by Compliance Program page.
- The AWS Knowledge Center (on re:Post), the AWS Security Center and the AWS Security Blog are where to read about AWS security, AWS Marketplace sells third-party security products billed through AWS, and the AWS Trust and Safety team takes reports of AWS resources used for abuse.
- AWS Trusted Advisor's security checks flag risky settings such as open ports, a root user without MFA, public S3 buckets and exposed access keys; a few checks come with every plan, and the full set comes with Business Support+ and higher.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.2",
  "stem": "A healthcare company has accepted the business associate addendum with AWS in AWS Artifact. A developer wants to store patient records in an AWS service the team started using last month. What should the company confirm before the developer stores any records?",
  "cues": ["business associate addendum", "patient records"],
  "options": [
    { "text": "Nothing more, because the BAA allows patient records in every AWS service.", "why": "The BAA covers HIPAA eligible services only. A service that is not on the list should not hold protected health information." },
    { "text": "That AWS Trusted Advisor shows no red checks for the account.", "why": "Clean Trusted Advisor results are good practice, but they say nothing about whether a service may hold PHI." },
    { "text": "That the service is on AWS's list of HIPAA eligible services.", "correct": true, "why": "Only eligible services should create, store or send PHI under the BAA, and the company must still configure them to meet HIPAA." },
    { "text": "That AWS's latest SOC report can be downloaded from AWS Artifact.", "why": "A SOC report describes AWS's controls. It does not say which services are HIPAA eligible." }
  ],
  "rule": "A BAA is necessary but not enough: check that each service is HIPAA eligible, then configure it properly yourself."
}
```

```exam-question
{
  "task": "4.3",
  "stem": "A small online shop that does not use AWS sees thousands of login attempts and port scans against its own server, all coming from IP addresses that belong to AWS. What should the shop do?",
  "cues": ["does not use AWS", "IP addresses that belong to AWS"],
  "options": [
    { "text": "Open a case with AWS Support.", "why": "AWS Support does not handle abuse reports. Reports of AWS resources being used for abuse go to a separate team." },
    { "text": "Subscribe to AWS Shield Advanced.", "why": "Shield Advanced protects resources that run on AWS. The shop's server is not on AWS, and a subscription is not a report." },
    { "text": "Turn on Amazon GuardDuty.", "why": "GuardDuty watches activity in your own AWS account. It cannot see the shop's server or stop someone else's resources." },
    { "text": "Report the activity to the AWS Trust and Safety team.", "correct": true, "why": "Trust and Safety handles reports of AWS resources used for abuse, and anyone can report, AWS customer or not." }
  ],
  "rule": "Something on AWS attacking you is reported to the AWS Trust and Safety team, whether or not you are an AWS customer."
}
```

```exam-question
{
  "task": "2.4",
  "stem": "A retailer has protected its data centers with one security vendor's firewall for years. It wants the same firewall in front of its new AWS workloads, deployed in minutes and paid for on its AWS bill. Where should it look?",
  "cues": ["same firewall", "paid for on its AWS bill"],
  "options": [
    { "text": "AWS WAF", "why": "WAF is AWS's own web application firewall. The retailer wants its existing vendor's product." },
    { "text": "AWS Marketplace", "correct": true, "why": "Marketplace sells third-party products, including security vendors' firewalls, that launch in a few clicks and are billed on the AWS bill." },
    { "text": "AWS Artifact", "why": "Artifact holds compliance documents, including some vendors' reports, but it sells nothing." },
    { "text": "AWS Firewall Manager", "why": "Firewall Manager applies AWS firewall rules across many accounts. It is not a store for third-party products." }
  ],
  "rule": "Third-party security software, bought through AWS and billed on the AWS bill, is AWS Marketplace."
}
```
