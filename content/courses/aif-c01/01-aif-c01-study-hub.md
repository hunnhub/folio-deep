---
title: "AIF-C01 Study Hub"
description: "A merged AIF-C01 reference: exam guide, domain roadmap, service scope, and revision notes in one trackable study hub."
section: "Study Hub"
order: 0
---

The AWS Certified AI Practitioner (AIF-C01) exam validates foundational AI, ML, and generative AI knowledge, with emphasis on business use cases, responsible usage, and AWS AI services.

Use this hub as the single source for the current local AIF-C01 materials:

- Exam shape and scoring
- Target candidate profile and study boundaries
- Domain objectives and weights
- In-scope and out-of-scope AWS services
- Version 1.1 revision notes

The course overview includes the interactive tracker. This page is the merged reference behind that tracker.

## Exam format and scoring

The exam can include these question types:

- **Multiple choice:** one correct response and three distractors.
- **Multiple response:** two or more correct responses from five or more options. All correct responses are required for credit.
- **Ordering:** three to five responses must be placed in the correct order.
- **Matching:** three to seven prompts must be matched with corresponding responses.

Unanswered questions are scored as incorrect. There is no penalty for guessing.

The exam includes:

| Item | Detail |
| --- | --- |
| Scored questions | 50 |
| Unscored questions | 15 |
| Score range | 100-1,000 |
| Passing score | 700 |
| Scoring model | Compensatory: pass the exam overall, not every section independently |

AWS uses unscored questions to evaluate future scored questions. These unscored questions are not identified during the exam.

## Candidate and boundaries

The target candidate has up to 6 months of exposure to AI/ML technologies on AWS. The target candidate uses AI/ML solutions but does not necessarily build them from scratch.

Recommended AWS knowledge:

- Core AWS services such as Amazon EC2, Amazon S3, AWS Lambda, Amazon Bedrock, and Amazon SageMaker AI
- AWS shared responsibility model
- IAM basics for securing and controlling access
- AWS service pricing models

Out-of-scope job tasks for the target candidate:

- Developing or coding AI/ML models or algorithms
- Implementing data engineering or feature engineering techniques
- Performing hyperparameter tuning or model optimization
- Building and deploying AI/ML pipelines or infrastructure
- Conducting mathematical or statistical analysis of AI/ML models
- Implementing security or compliance protocols for AI/ML systems
- Developing governance frameworks and policies for AI/ML solutions

## Study operating system

The exam is broad, so study by objective instead of by service name alone:

1. Read one task statement.
2. Convert every objective into a recall prompt.
3. Attach only the AWS services that directly support that objective.
4. Test whether you can explain the tradeoff in plain language.
5. Mark the topic done in the tracker after recall, not after passive reading.

The highest-weight domain is Domain 3, but the exam is foundational. Do not over-optimize for a single section. The safest route is to build shallow-to-medium confidence across every task statement, then drill into weak spots.

## Content domains and weights

| Domain | Scored weight | Focus |
| --- | ---: | --- |
| Domain 1: Fundamentals of AI and ML | 20% | AI/ML vocabulary, use cases, lifecycle |
| Domain 2: Fundamentals of GenAI | 24% | GenAI concepts, value, limits, AWS infrastructure |
| Domain 3: Applications of Foundation Models | 28% | FM design, prompt engineering, fine-tuning, evaluation |
| Domain 4: Guidelines for Responsible AI | 14% | Responsible AI, transparency, explainability |
| Domain 5: Security, Compliance, and Governance | 14% | Secure AI systems, governance, compliance |

## Content Domain 1: Fundamentals of AI and ML

Domain 1 represents 20% of scored content.

### Task Statement 1.1: Explain basic AI concepts and terminology

Objectives:

- Define basic AI terms such as AI, ML, deep learning, neural networks, computer vision, natural language processing (NLP), model, algorithm, training, inferencing, bias, fairness, fit, large language model (LLM), generative AI (GenAI), and agentic AI.
- Describe similarities and differences between AI, ML, GenAI, deep learning, and agentic AI.
- Describe inferencing types such as batch, real-time, asynchronous, and serverless.
- Describe data types in AI models such as labeled, unlabeled, tabular, time-series, image, text, structured, and unstructured data.
- Describe AI/ML learning types such as supervised learning, unsupervised learning, and reinforcement learning.

### Task Statement 1.2: Identify practical use cases for AI

Objectives:

- Recognize applications where AI/ML provides value, such as assisting human decision making, improving solution scalability, and automating work.
- Determine when AI/ML solutions are not appropriate, such as when cost-benefit analysis fails or when a specific deterministic outcome is required instead of a prediction.
- Select appropriate AI/ML techniques for use cases, such as regression, classification, and clustering.
- Identify examples of real-world AI applications, such as computer vision, NLP, speech recognition, recommendation systems, fraud detection, forecasting, knowledge bases, and agentic AI.
- Explain capabilities of AWS managed AI/ML services such as Amazon SageMaker AI, Amazon Transcribe, Amazon Translate, Amazon Comprehend, Amazon Lex, and Amazon Polly.
- Identify when traditional ML models or foundation models are appropriate for a use case, based on regulatory concerns, explainability requirements, and operational constraints.

### Task Statement 1.3: Describe the AI/ML development lifecycle

Objectives:

- Describe and differentiate components of an AI/ML pipeline.
- Describe sources of foundation models, such as open source pre-trained models and custom-trained models.
- Describe methods to use a model in production, such as managed API services and self-hosted APIs.
- Identify relevant AWS services and features for each stage of an AI/ML pipeline, such as Amazon Bedrock, Amazon Q, Amazon Quick, Kiro, and SageMaker AI.
- Describe MLOps concepts such as experimentation, repeatable processes, scalable systems, managing technical debt, production readiness, model monitoring, and model retraining.
- Describe model performance metrics such as accuracy, precision, recall, and F1 score, and business metrics such as cost per user, development costs, customer feedback, and ROI.

## Content Domain 2: Fundamentals of GenAI

Domain 2 represents 24% of scored content.

### Task Statement 2.1: Explain basic generative AI concepts

Objectives:

- Define foundational GenAI concepts such as tokens, chunking, embeddings, vectors, prompt engineering, transformer-based LLMs, foundation models, multi-modal models, and diffusion models.
- Identify GenAI use cases such as image, video, and audio generation; summarization; AI assistants; translation; code generation; customer service agents; search; and recommendation engines.
- Describe the FM lifecycle, including data selection, model selection, pre-training, fine-tuning, evaluation, deployment, and feedback.
- Describe token-based pricing and its effect on inference cost and performance.
- Describe the role of context engineering in FM applications.
- Define agentic AI concepts such as multi-agent system patterns, Model Context Protocol (MCP), multi-agent communication patterns, memory management, tool usage, and workflow orchestration.

### Task Statement 2.2: Understand GenAI capabilities and limitations

Objectives:

- Describe GenAI advantages such as adaptability, responsiveness, conversational capability, and content generation.
- Identify GenAI disadvantages such as hallucinations, interpretability challenges, inaccuracy, and nondeterminism.
- Identify model selection factors such as model type, performance requirements, capabilities, constraints, compliance, cost, latency, and model complexity.
- Determine business value and metrics for GenAI applications, such as cross-domain performance, ROI, efficiency, conversion rate, average revenue per user, accuracy, and customer lifetime value.

### Task Statement 2.3: Describe AWS infrastructure for GenAI applications

Objectives:

- Identify AWS services and features for GenAI application development, such as Amazon Bedrock, Amazon SageMaker AI, SageMaker JumpStart, Amazon Quick, Kiro, Strands Agents, and Amazon Bedrock AgentCore.
- Describe advantages of using AWS GenAI services, such as accessibility, lower barrier to entry, efficiency, cost-effectiveness, speed to market, and ability to meet business objectives.
- Describe AWS infrastructure benefits for GenAI applications, such as security, compliance, responsibility, and safety.
- Describe AWS GenAI cost tradeoffs, such as responsiveness, availability, redundancy, performance, regional coverage, token-based pricing, provisioned throughput, and custom models.

## Content Domain 3: Applications of Foundation Models

Domain 3 represents 28% of scored content.

### Task Statement 3.1: Describe FM application design considerations

Objectives:

- Identify selection criteria for foundation models, such as cost, modality, latency, multilingual support, model size, model complexity, customization, input/output length, and prompt caching.
- Describe the effect of inference parameters on model responses, such as temperature and input/output length.
- Define Retrieval Augmented Generation (RAG) and describe business applications, such as Amazon Bedrock Knowledge Bases.
- Identify AWS services that store embeddings within vector databases, such as Amazon OpenSearch Service, Amazon Aurora, Amazon Neptune, and Amazon RDS for PostgreSQL.
- Explain cost tradeoffs of FM customization approaches, such as pre-training, fine-tuning, in-context learning, RAG, and model distillation.
- Define the role of AI agents and describe AI agents' business applications.

### Task Statement 3.2: Choose effective prompt engineering techniques

Objectives:

- Define prompt engineering concepts and constructs, such as context, instruction, and negative prompts.
- Define prompt engineering techniques, such as chain-of-thought, zero-shot, single-shot, few-shot, and prompt templates.
- Identify benefits and best practices, such as response quality improvement, experimentation, guardrails, discovery, specificity, concision, and using multiple comments.
- Define prompt engineering risks and limitations, such as exposure, poisoning, hijacking, and jailbreaking.
- Describe prompt versioning and management strategies that use Amazon Bedrock Prompt Management.

### Task Statement 3.3: Describe FM training and fine-tuning

Objectives:

- Describe key elements of FM training, such as pre-training, fine-tuning, continuous pre-training, and distillation.
- Define methods for fine-tuning an FM, such as instruction tuning, domain adaptation, transfer learning, and continuous pre-training.
- Describe how to prepare data to fine-tune an FM, such as data curation, governance, size, labeling, representativeness, and reinforcement learning from human feedback (RLHF).

### Task Statement 3.4: Describe methods to evaluate FM performance

Objectives:

- Determine approaches to evaluate FM performance, such as human-in-the-loop evaluation, benchmark datasets, and Amazon Bedrock Model Evaluation.
- Identify metrics to assess FM performance, such as ROUGE, BLEU, BERTScore, and LLM-as-a-judge.
- Determine whether an FM meets business objectives, such as productivity, user engagement, and task engineering.
- Identify approaches to evaluate applications built with FMs, such as RAG, agents, and workflows.
- Identify business objective alignment metrics for AI applications, such as task completion rate, user satisfaction, and cost per interaction.

## Content Domain 4: Guidelines for Responsible AI

Domain 4 represents 14% of scored content.

### Task Statement 4.1: Explain responsible AI systems

Objectives:

- Identify features of responsible AI, such as bias, fairness, inclusivity, robustness, safety, and veracity.
- Explain how to use tools to identify responsible AI features, such as Amazon Bedrock Guardrails.
- Define responsible practices for model selection, such as environmental considerations and sustainability.
- Identify legal risks of working with GenAI, such as intellectual property infringement claims, biased outputs, loss of customer trust, end-user risk, and hallucinations.
- Identify dataset characteristics such as inclusivity, diversity, curated data sources, and balanced datasets.
- Describe effects of bias and variance, such as demographic effects, inaccuracy, overfitting, and underfitting.
- Describe tools to detect and monitor bias, trustworthiness, and truthfulness, such as label quality analysis, human audits, subgroup analysis, Amazon SageMaker Clarify, SageMaker Model Monitor, and Amazon Augmented AI (Amazon A2I).

### Task Statement 4.2: Recognize transparent and explainable models

Objectives:

- Describe differences between transparent and explainable models and models that are not transparent or explainable.
- Describe tools to identify transparent and explainable models, such as Amazon SageMaker Model Cards, SageMaker Clarify, Amazon Bedrock Model Evaluations, open source models, data, and licensing.
- Identify tradeoffs between model safety and transparency, such as interpretability and performance.
- Describe human-centered design principles for explainable AI, such as user feedback mechanisms and AI decision transparency.

## Content Domain 5: Security, Compliance, and Governance for AI Solutions

Domain 5 represents 14% of scored content.

### Task Statement 5.1: Explain methods to secure AI systems

Objectives:

- Identify AWS services and features to secure AI systems, such as IAM roles, policies, permissions, encryption, Amazon Macie, AWS PrivateLink, AWS shared responsibility model, Amazon Bedrock AgentCore Identity, Policy in AgentCore, and Amazon Bedrock Guardrails.
- Describe source citation and data-origin documentation, such as data lineage, data cataloging, and Amazon SageMaker Model Cards.
- Describe secure data engineering best practices, such as data quality assessment, privacy-enhancing technologies, data access control, and data integrity.
- Describe security and privacy considerations for AI systems, such as application security, threat detection, vulnerability management, infrastructure protection, prompt injection, encryption at rest and in transit, data leakage prevention, output filtering and validation, audit trail and logging requirements for AI interactions, and toxicity.
- Describe hallucination detection and grounding methods, such as RAG grounding, output validation, and confidence scoring.

### Task Statement 5.2: Recognize governance and compliance regulations

Objectives:

- Identify AWS services and features that assist with governance and regulatory compliance, such as AWS Config, Amazon Inspector, AWS Audit Manager, AWS Artifact, AWS CloudTrail, and AWS Trusted Advisor.
- Describe data governance strategies, such as data lifecycles, logging, residency, monitoring, observation, and retention.
- Describe governance processes, such as policies, review cadence, review strategies, governance frameworks including the Generative AI Security Scoping Matrix, transparency standards, and team training requirements.

## In-scope AWS services

This list is non-exhaustive and can change. Use it as a scope map.

### Analytics

- AWS Data Exchange
- Amazon EMR
- AWS Glue
- AWS Glue DataBrew
- AWS Lake Formation
- Amazon OpenSearch Service
- Amazon Quick
- Amazon Redshift

### Cloud Financial Management

- AWS Budgets
- AWS Cost Explorer

### Compute

- Amazon EC2
- AWS Lambda

### Containers

- Amazon Elastic Container Service (Amazon ECS)
- Amazon Elastic Kubernetes Service (Amazon EKS)

### Database

- Amazon Aurora
- Amazon DocumentDB (with MongoDB compatibility)
- Amazon DynamoDB
- Amazon ElastiCache
- Amazon Neptune
- Amazon RDS

### Developer Tools

- Kiro
- Strands Agents
- Amazon Q

### Machine Learning

- Amazon Augmented AI (Amazon A2I)
- Amazon Bedrock
- Amazon Bedrock AgentCore
- Amazon Comprehend
- Amazon Kendra
- Amazon Lex
- Amazon Nova
- Amazon Personalize
- Amazon Polly
- Amazon Rekognition
- Amazon SageMaker AI
- Amazon SageMaker JumpStart
- Amazon Textract
- Amazon Transcribe
- Amazon Translate
- AWS Transform

### Management and Governance

- AWS CloudTrail
- Amazon CloudWatch
- AWS Config
- AWS Trusted Advisor
- AWS Well-Architected Tool

### Networking and Content Delivery

- Amazon CloudFront
- Amazon VPC

### Security, Identity, and Compliance

- AWS Artifact
- AWS Audit Manager
- AWS Identity and Access Management (IAM)
- Amazon Inspector
- AWS Key Management Service (AWS KMS)
- Amazon Macie
- AWS Secrets Manager

### Storage

- Amazon S3
- Amazon S3 Glacier

## Out-of-scope AWS services

This list is non-exhaustive and can change. Use it to avoid spending study time on unrelated services.

### Analytics

- AWS Clean Rooms
- Amazon CloudSearch
- Amazon Managed Streaming for Apache Kafka (Amazon MSK)

### Application Integration

- Amazon AppFlow
- Amazon MQ
- Amazon Simple Workflow Service (Amazon SWF)

### Business Applications

- Amazon Chime
- Amazon Pinpoint
- Amazon Simple Email Service (Amazon SES)
- AWS Supply Chain
- AWS Wickr
- Amazon WorkMail

### Cloud Financial Management

- AWS Application Cost Profiler
- AWS Billing Conductor
- AWS Marketplace

### Compute

- AWS App Runner
- AWS Elastic Beanstalk
- EC2 Image Builder
- Amazon Lightsail

### Containers

- Red Hat OpenShift Service on AWS (ROSA)

### Customer Enablement

- AWS IQ
- AWS Managed Services (AMS)
- AWS re:Post Private
- AWS Support

### Database

- Amazon Keyspaces (for Apache Cassandra)
- Amazon Quantum Ledger Database (Amazon QLDB)
- Amazon Timestream

### Developer Tools

- AWS AppConfig
- AWS Application Composer
- AWS CloudShell
- Amazon CodeCatalyst
- AWS CodeStar
- AWS Fault Injection Service
- AWS X-Ray

### End User Computing

- Amazon AppStream 2.0
- Amazon WorkSpaces
- Amazon WorkSpaces Thin Client
- Amazon WorkSpaces Web

### Frontend Web and Mobile

- AWS Amplify
- AWS AppSync
- AWS Device Farm
- Amazon Location Service

### Internet of Things (IoT)

- AWS IoT Analytics
- AWS IoT Core
- AWS IoT Device Defender
- AWS IoT Device Management
- AWS IoT Events
- AWS IoT FleetWise
- FreeRTOS
- AWS IoT Greengrass
- AWS IoT 1-Click
- AWS IoT RoboRunner
- AWS IoT SiteWise
- AWS IoT TwinMaker

### Machine Learning

- AWS DeepComposer
- AWS HealthImaging
- AWS HealthOmics
- Amazon Monitron
- AWS Panorama

### Management and Governance

- AWS Control Tower
- AWS Health Dashboard
- AWS Launch Wizard
- AWS License Manager
- Amazon Managed Grafana
- Amazon Managed Service for Prometheus
- AWS OpsWorks
- AWS Organizations
- AWS Proton
- AWS Resilience Hub
- AWS Resource Explorer
- AWS Resource Groups
- AWS Systems Manager Incident Manager
- AWS Service Catalog
- Service Quotas
- AWS Telco Network Builder
- AWS User Notifications

### Media

- Amazon Elastic Transcoder
- AWS Elemental MediaConnect
- AWS Elemental MediaConvert
- AWS Elemental MediaLive
- AWS Elemental MediaPackage
- AWS Elemental MediaStore
- AWS Elemental MediaTailor
- Amazon Interactive Video Service (Amazon IVS)
- Amazon Nimble Studio

### Migration and Transfer

- AWS Application Discovery Service
- AWS Application Migration Service
- AWS Database Migration Service (AWS DMS)
- AWS DataSync
- AWS Mainframe Modernization
- AWS Migration Hub
- AWS Snow Family
- AWS Transfer Family

### Networking and Content Delivery

- AWS App Mesh
- AWS Cloud Map
- AWS Direct Connect
- AWS Global Accelerator
- AWS Private 5G
- Amazon Route 53
- Amazon Route 53 Application Recovery Controller
- Amazon VPC IP Address Manager (IPAM)

### Security, Identity, and Compliance

- AWS Certificate Manager (ACM)
- AWS CloudHSM
- Amazon Cognito
- Amazon Detective
- AWS Directory Service
- AWS Firewall Manager
- Amazon GuardDuty
- AWS IAM Identity Center
- AWS Payment Cryptography
- AWS Private Certificate Authority
- AWS Resource Access Manager (AWS RAM)
- AWS Security Hub
- Amazon Security Lake
- AWS Shield
- AWS Signer
- Amazon Verified Permissions
- AWS WAF

### Storage

- AWS Backup
- AWS Elastic Disaster Recovery

## Revision log

AWS exam guides are periodically reviewed and updated. Guide updates are published approximately one month before they are reflected on the exam.

| Version | Publication date |
| --- | --- |
| 1.0 | March 26, 2026 |
| 1.1 | April 30, 2026 |

### Objective changes in version 1.1

| Area | Version 1.1 emphasis |
| --- | --- |
| 1.1.1 | Adds GenAI and agentic AI to basic AI terms. |
| 1.1.2 | Adds agentic AI to comparisons between AI, ML, GenAI, and deep learning. |
| 1.1.3 | Adds asynchronous and serverless inferencing. |
| 1.1.5 | Reframes learning types as supervised, unsupervised, and reinforcement learning methods. |
| 1.2.4 | Adds knowledge bases and agentic AI to real-world AI applications. |
| 1.3.1 | Broadens the pipeline objective to AI/ML pipeline components. |
| 1.3.4 | Updates lifecycle service examples to Amazon Bedrock, Amazon Q, Amazon Quick, Kiro, and SageMaker AI. |
| 1.3.6 | Updates model metrics to accuracy, precision, recall, and F1 score. |
| 2.2.1 | Adds conversational capability and content generation as GenAI advantages. |
| 2.2.3 | Adds cost, latency, and model complexity as model selection factors. |
| 2.2.4 | Adds ROI to GenAI business metrics. |
| 2.3.1 | Updates GenAI service examples to Amazon Bedrock, Amazon SageMaker AI, SageMaker JumpStart, Amazon Quick, Kiro, Strands Agents, and Amazon Bedrock AgentCore. |
| 3.1.5 | Adds model distillation to FM customization tradeoffs. |
| 3.1.6 | Reframes agents around role and business applications. |
| 3.4.1 | Adds human-in-the-loop evaluation wording. |
| 3.4.2 | Adds LLM-as-a-judge to FM evaluation metrics. |
| 4.2.2 | Adds SageMaker Clarify and Amazon Bedrock Model Evaluations to explainability tools. |
| 4.2.4 | Adds user feedback mechanisms and AI decision transparency. |
| 5.1.1 | Adds Amazon Bedrock AgentCore Identity, Policy in AgentCore, and Amazon Bedrock Guardrails. |
| 5.1.4 | Adds data leakage prevention, output filtering and validation, audit trails, logging requirements, and toxicity. |

### Objectives added in version 1.1

- Objective 1.2.6: Identify when traditional ML models versus foundation models are appropriate for a use case.
- Objective 2.1.4: Describe token-based pricing and its effect on inference cost and performance.
- Objective 2.1.5: Describe context engineering in FM applications.
- Objective 2.1.6: Define agentic AI concepts, including multi-agent patterns, MCP, communication, memory, tool usage, and workflow orchestration.
- Objective 3.2.5: Describe prompt versioning and management strategies that use Amazon Bedrock Prompt Management.
- Objective 3.4.5: Identify business objective alignment metrics for AI applications.
- Objective 5.1.5: Describe hallucination detection methods and grounding techniques.

### Services added to the in-scope list

- Amazon Aurora
- Amazon Bedrock AgentCore
- Kiro
- Strands Agents
- Amazon Q
- Amazon SageMaker JumpStart
- AWS Transform

### Services removed from the in-scope list

- Amazon MemoryDB

### Services removed from the out-of-scope list

- AWS DeepComposer
- Amazon FinSpace
- Amazon Honeycode
- AWS IAM Identity Center
- AWS Marketplace
- AWS Organizations
- Amazon WorkDocs
