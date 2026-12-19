# CLF-C02 guide: curriculum

The guide is `content/courses/clf-c02`, titled "AWS Cloud Practitioner (CLF-C02), From Zero". It teaches the AWS Certified Cloud Practitioner exam to someone who has never used AWS, in 12 days, and is measured against the official exam guide.

## Source of truth

Everything here follows the official exam guide, read on 2026-12-19:

- Exam guide CLF-C02, version 1.3, published 2026-10-29: https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html
- Revisions page (1.0 on 2026-06-24, 1.1 on 2026-08-28, 1.2 on 2026-09-24, 1.3 on 2026-10-29). AWS publishes guide updates about one month before the exam reflects them, so a sitting in late December 2026 tests version 1.3.
- In-scope and out-of-scope service lists: the `clf-02-in-scope-services` and `clf-02-out-of-scope-services` pages of the same guide.

The exam: 65 questions (50 scored, 15 unscored and unmarked), 90 minutes, multiple choice (1 of 4) and multiple response (2 or more of 5 or more, all needed for credit), scaled score 100 to 1,000, pass at 700, compensatory scoring, no penalty for guessing. 100 USD. Domains: Cloud Concepts 24%, Security and Compliance 30%, Cloud Technology and Services 34%, Billing, Pricing, and Support 12%.

### What changed in 2026 (older prep material gets these wrong)

- **Support plans:** the guide names Basic Support, AWS Business Support+, AWS Enterprise Support and AWS Unified Operations (announced December 2025). Developer Support, classic Business Support and Enterprise On-Ramp are being retired around 2027-01-01. Teach the new names, mention the old ones once.
- **Amazon Quick** is the analytics name in the guide (QuickSight became Amazon Quick Suite in October 2025, then Amazon Quick; its BI part is Quick Sight; a November 2026 rename to "AWS Quick" is reported but the exam guide still says Amazon Quick).
- **Amazon SageMaker AI** (not "SageMaker"), **Amazon WorkSpaces Secure Browser** (was WorkSpaces Web), **Amazon Q** in scope.
- **Out of scope now:** CodeDeploy, CloudShell, CodeArtifact, CodeGuru, Device Farm, MSK, Personalize, Fraud Detector, Network Firewall, Transfer Family, Keyspaces, MemoryDB, FSx for Lustre, Wavelength, IoT Greengrass, the Elemental media services. Name them only to say "you will not be tested on this".
- Amazon Bedrock is in neither list. Mention it in the AI lesson as context, never as a tested answer.

## How a lesson is built

Every concept lesson has the same shape, so a reader always knows where they are:

1. **Intro**: a concrete situation in one to three short paragraphs, then `> [!IDEA]` with the one sentence to remember.
2. **Teaching sections** (`##`, two to four): plain sentences, each term defined before it is used, the reason behind every fact. Each section leans on a picture: a figure, a cloud-kit block, or a table. Text explains what the picture shows.
3. **How the exam asks it**: the trigger words that point at each answer, then one or two `exam-question` blocks worked with elimination (why each wrong option is wrong).
4. **Key takeaways**: three to six complete sentences.
5. **Check yourself**: two or three `exam-question` blocks in a row (they render as a deck, one card at a time; `task` may be left out for a "Quick check" about the exam itself), then the lesson's practice set (an exercise JSON of 10 to 15 exam-style questions, sat in the exam room launched from the card under the lesson).

Checkpoints and mock exams are short pages whose weight is the exercise: a checkpoint is 20 questions on one domain, a mock is 65 questions in 90 minutes weighted like the real exam.

## The 12-day plan

About two hours a day. Days 1 to 9 teach, days 10 to 12 are exam practice.

| Day | Lessons | Practice |
| --- | --- | --- |
| 1 | 00, 01, 02, 03 | practice sets 01 to 03 |
| 2 | 04, 05, 06 | 07 Checkpoint: Cloud Concepts |
| 3 | 08, 09, 10, 11 | practice sets |
| 4 | 12, 13, 14 | practice sets |
| 5 | 15, 16 | 17 Checkpoint: Security |
| 6 | 18, 19, 20, 21 | practice sets |
| 7 | 22, 23, 24, 25 | practice sets |
| 8 | 26, 27, 28, 29, 30 | 31 Checkpoint: Technology |
| 9 | 32, 33, 34, 35 | 36 Checkpoint: Billing and Support |
| 10 | 37 | 40 Mock exam 1, then review every miss |
| 11 | 38 | 41 Mock exam 2, then review every miss |
| 12 | 39 | 42 Mock exam 3 in the morning, light review, early night |

## Lessons

Each brief: what it teaches, the task statements it covers, the services it must name, and the traps.

### Part 0 · Start here

#### 00 · The exam, decoded, and your 12-day plan
Format, scoring (scaled, compensatory, unscored questions you cannot spot), domain weights as question counts, how AWS writes a question (scenario, requirement word, distractors), what is out of scope, the 2026 changes, the 12-day plan, and an optional safe practice account (Free plan since July 2025, MFA on root, a zero-spend budget). Visuals: exam-at-a-glance figure; two worked exam questions, one single answer and one "Select TWO".

### Part 1 · Cloud concepts (Domain 1, 24%)

#### 01 · Why the cloud exists
AWS's definition (on-demand delivery of IT resources over the internet with pay-as-you-go pricing), the problem it solved (Amazon's own teams rebuilding infrastructure; S3 March 2006, EC2 August 2006), capacity planning on premises vs in the cloud, and the six advantages exactly as AWS names them. Tasks 1.1, 1.4. Visuals: definition figure, capacity lab, six-advantages cards. Trap: "economies of scale" vs "trade fixed for variable expense"; "speed and agility" vs "go global in minutes".

#### 02 · IaaS, PaaS, SaaS, and where the cloud runs
Service models by what you still manage, and deployment models: cloud, hybrid, on-premises (private cloud). Where Outposts and Direct Connect fit in hybrid. Tasks 3.1 (deployment models), 1.1. Visual: responsibility stack per model.

#### 03 · High availability, elasticity and agility
Scalability vs elasticity, vertical vs horizontal scaling, high availability vs fault tolerance vs disaster recovery, agility. These words decide many questions. Task 1.1. Visual: capacity lab reused with an auto scaling strategy.

#### 04 · Cloud economics: where the money goes
CapEx vs OpEx, fixed vs variable cost, the hidden costs of on premises (power, cooling, space, staff, refresh), TCO, BYOL vs license included, rightsizing, automation, economies of scale. Task 1.4. Visual: on-premises cost iceberg; rightsizing example.

#### 05 · The Well-Architected Framework
The six pillars (operational excellence, security, reliability, performance efficiency, cost optimization, sustainability), the design principles the exam quotes for each, how to tell pillars apart, and the Well-Architected Tool. Task 1.2. Visual: pillar cards with their trigger phrases.

#### 06 · Moving to AWS: the CAF and the 7 Rs
The Cloud Adoption Framework (six perspectives: business, people, governance, platform, security, operations; and its outcomes: reduced business risk, improved ESG performance, increased revenue, increased operational efficiency), the 7 migration strategies, and the migration services: Migration Hub, Application Discovery Service, Application Migration Service, DMS, SCT, Migration Evaluator. Task 1.3. Trap: rehost vs replatform vs refactor.

#### 07 · Checkpoint: Cloud Concepts
20 questions across Domain 1.

### Part 2 · How AWS is built (Domain 3)

#### 08 · Regions, Availability Zones and edge locations
How they nest, what an AZ is physically, why AZs share no single point of failure, multi-AZ for high availability, when to use several Regions (disaster recovery, business continuity, latency, data sovereignty), choosing a Region (compliance, latency, service availability, price), edge locations, Local Zones, Outposts. Task 3.2, 1.1. Visual: infrastructure map; region-choice decision.

#### 09 · Ways to use AWS: console, CLI, SDKs and code
Management Console, CLI, SDKs, APIs, infrastructure as code (CloudFormation), one-time vs repeatable work, Elastic Beanstalk as "deploy without managing". Task 3.1.

### Part 3 · Security and compliance (Domain 2, 30%)

#### 10 · The shared responsibility model
Security OF the cloud vs IN the cloud, the shared controls (patch, configuration, awareness), and how the line moves for EC2, RDS, Lambda and S3. Task 2.1. Visual: interactive responsibility stack by service.

#### 11 · IAM: users, groups, roles and policies
Principals, policies (managed vs custom, identity vs resource), reading a policy, least privilege, roles for services and other accounts. Task 2.3.

#### 12 · The root user, MFA and IAM Identity Center
Tasks only the root user can do, protecting it, MFA kinds, password policies, access keys and where credentials live (Secrets Manager, Systems Manager Parameter Store), IAM Identity Center, federation, cross-account roles, Cognito and Directory Service in one line each. Task 2.3.

#### 13 · Encryption, keys and certificates
At rest vs in transit, KMS, CloudHSM, ACM, Secrets Manager rotation. Task 2.2.

#### 14 · Threat detection and protection
Shield (Standard, Advanced), WAF, Firewall Manager, GuardDuty, Inspector, Macie, Detective, Security Hub. The most confused group on the exam. Tasks 2.2, 2.4. Visual: where each one looks (network edge, workloads, data, accounts).

#### 15 · Logging, auditing and governance
CloudWatch (metrics, logs, alarms), CloudTrail (who did what), Config (what changed, compliance of settings), Organizations and SCPs, Control Tower, IAM access reports. Task 2.2. Trap: CloudTrail vs CloudWatch vs Config.

#### 16 · Compliance and where to find security help
AWS Artifact, compliance programs by region and industry, compliance that varies by service, Trusted Advisor security checks, Marketplace security products, Knowledge Center, Security Center, Security Blog, reporting abuse to the Trust and Safety team. Tasks 2.2, 2.4.

#### 17 · Checkpoint: Security
20 questions across Domain 2.

### Part 4 · Compute (Domain 3)

#### 18 · EC2 fundamentals
Instances, AMIs, instance families (general purpose, compute optimized, memory optimized, accelerated computing, storage optimized) and how to match a workload, EC2-hosted vs managed services. Task 3.3.

#### 19 · Auto Scaling and load balancers
Auto Scaling as elasticity, scaling policies at a glance, Elastic Load Balancing (Application, Network, Gateway) and what each balances. Task 3.3.

#### 20 · Containers and serverless
ECS, EKS, ECR, Fargate, Lambda, plus Batch, Lightsail, Elastic Beanstalk and Outposts as "which one would you pick". Task 3.3.

### Part 5 · Storage and databases (Domain 3)

#### 21 · S3 and its storage classes
Objects and buckets, durability vs availability, every storage class and when it wins (Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant Retrieval, Glacier Flexible Retrieval, Glacier Deep Archive), lifecycle policies, versioning, static websites. Task 3.6. Visual: storage-class picker.

#### 22 · Block, file and hybrid storage
EBS vs instance store, EFS vs FSx, Storage Gateway (cached file systems), AWS Backup, Elastic Disaster Recovery. Task 3.6.

#### 23 · Databases
Relational (RDS, Aurora), NoSQL (DynamoDB, DocumentDB), graph (Neptune), in-memory (ElastiCache), warehouse (Redshift), managed vs EC2-hosted, migrating with DMS and SCT. Task 3.4.

### Part 6 · Networking (Domain 3)

#### 24 · VPC and network security
VPC, subnets (public, private), internet gateway, NAT gateway, route tables, security groups vs network ACLs (stateful vs stateless), Inspector's role. Task 3.5. Visual: a two-tier VPC diagram.

#### 25 · Connectivity, DNS and the edge
Route 53, CloudFront, Global Accelerator, Direct Connect, Site-to-Site VPN, Client VPN, Transit Gateway, PrivateLink, API Gateway. Task 3.5.

### Part 7 · Data, AI and the other services (Domain 3)

#### 26 · Analytics services
Athena, Kinesis, Glue, EMR, Redshift, OpenSearch Service, Amazon Quick. Task 3.7.

#### 27 · AI and ML services
SageMaker AI, Lex, Polly, Transcribe, Translate, Comprehend, Rekognition, Textract, Amazon Q; Bedrock as context only. Task 3.7. Visual: input-to-output map (text, speech, images, documents).

#### 28 · Application integration and business apps
SQS, SNS, EventBridge, Step Functions; SES and Connect. Task 3.8. Trap: SQS vs SNS vs EventBridge.

#### 29 · Developer tools, end-user computing and IoT
CLI, CodeBuild, CodePipeline, X-Ray; AppStream 2.0, WorkSpaces, WorkSpaces Secure Browser; Amplify; IoT Core. Task 3.8.

#### 30 · Managing and operating AWS
Systems Manager, CloudFormation recap, Service Catalog, License Manager, Service Quotas, Compute Optimizer, Health Dashboard, Well-Architected Tool, Auto Scaling, Control Tower recap. In-scope management services.

#### 31 · Checkpoint: Technology
20 questions across Domain 3.

### Part 8 · Billing, pricing and support (Domain 4, 12%)

#### 32 · Paying for compute
On-Demand, Reserved Instances (standard vs convertible, regional flexibility, sharing in Organizations), Savings Plans, Spot, Dedicated Hosts vs Dedicated Instances, Capacity Reservations. Task 4.1. Visual: pick the purchase option from the workload's shape.

#### 33 · Data transfer and storage pricing
Inbound free, outbound charged, between Regions vs within a Region vs between AZs, what S3 and EBS bill for. Task 4.1.

#### 34 · Cost management tools
Budgets, Cost Explorer, Pricing Calculator, Cost and Usage Reports, cost allocation tags (AWS-generated vs user-defined), Organizations consolidated billing, the Free Tier. Task 4.2. Trap: Budgets (alerts, forward-looking) vs Cost Explorer (analysis, past and forecast).

#### 35 · Support plans and where to get help
Basic, Business Support+, Enterprise, Unified Operations: what each adds and its response times; Support Center; re:Post, Knowledge Center, Prescriptive Guidance, documentation, whitepapers; Partners (APN, ISVs, system integrators) and their benefits; Marketplace; Professional Services and solutions architects; Trusted Advisor and Health Dashboard and Health API; Trust and Safety. Task 4.3.

#### 36 · Checkpoint: Billing and Support
20 questions across Domain 4.

### Part 9 · Exam sprint

#### 37 · The look-alike services
Every pair and trio the exam uses as distractors, side by side, with the one question that separates them.

#### 38 · Keyword rapid fire
Trigger words to answers as recall reveals, grouped by domain.

#### 39 · The exam-day playbook
Reading a stem, elimination, multiple response, time per question, flagging, online proctoring or test center check-in, the night before.

#### 40 · Mock exam 1
#### 41 · Mock exam 2
#### 42 · Mock exam 3
65 questions each, 90 minutes, weighted like the exam (16 Domain 1, 19 Domain 2, 22 Domain 3, 8 Domain 4), some "Select TWO", every option explained, sat in the exam room (no untimed mode).
