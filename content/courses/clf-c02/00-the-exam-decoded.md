---
title: "The exam, decoded, and your 12-day plan"
description: "What CLF-C02 actually tests, how it is scored, how AWS writes its questions, what changed in 2026, and a day-by-day plan from zero to exam day."
section: "Start Here"
order: 0
---

The AWS Certified Cloud Practitioner exam does not test whether you can build things on AWS. It tests whether you can explain what the cloud is, who is responsible for what, which AWS service solves which problem, and how AWS charges for it. Nothing on it asks you to write code or design an architecture, which is good news if you are starting from zero.

It is broad, though. The exam guide names more than a hundred services, and most questions are short business stories where two of the four answers sound reasonable. Passing comes down to two skills: recognizing what a scenario is really asking for, and knowing why the other answers are wrong. Every lesson in this guide trains both.

> [!IDEA]
> You pass by spotting which idea or service a short scenario points at, and by being able to say why each of the other answers is wrong.

## What the exam looks like

Here is the whole exam in one picture. Each square is a question. Look at the lighter ones first.

```exam-blueprint
{
  "title": "CLF-C02 at a glance",
  "questions": 65,
  "unscored": 15,
  "minutes": 90,
  "pass": 700,
  "scale": [100, 1000],
  "domains": [
    { "name": "Cloud Concepts", "weight": 24 },
    { "name": "Security and Compliance", "weight": 30 },
    { "name": "Cloud Technology and Services", "weight": 34 },
    { "name": "Billing, Pricing, and Support", "weight": 12 }
  ]
}
```

Fifteen of the 65 questions don't count. AWS is trying out questions for future exams on you, and they look exactly like the real ones, with no marker. Since you can't tell which they are, the only sensible strategy is to treat every question as if it counts.

There are only two kinds of question. **Multiple choice** has one correct answer out of four. **Multiple response** says "(Select TWO.)" and gives five or more options. You get the point only if every option you pick is correct: one right and one wrong earns nothing. There is no partial credit.

Ninety minutes for 65 questions is about 83 seconds each. That is comfortable, because most questions are three or four sentences long. If one stumps you, pick your best guess, flag it, and move on. The exam lets you come back to flagged questions before you submit.

## How the score works

Your result is a **scaled score** between 100 and 1,000, and 700 passes. Scaled means AWS converts your raw result so that every version of the exam is equally hard to pass. Because of that conversion, 700 is not exactly 70% correct, and AWS does not publish the formula. The practical target in this guide is **80% or more on the mock exams**, which leaves you a safe margin.

The scoring is **compensatory**: there is no minimum per domain, only one overall score. A weak spot in billing can be paid for with strength in security. Look at the domain split in the picture again, though. Security and Technology together are 64% of the scored questions, so that is where an hour of study buys the most points.

A wrong answer and a blank one score the same: zero. There is no penalty for guessing, so never leave a question unanswered, even with ten seconds left.

## How AWS writes a question

Almost every question has the same three parts:

1. **A scenario.** "A company runs a website on Amazon EC2..." This tells you the situation, and usually contains one or two words that point straight at the answer. This guide calls them **trigger words**.
2. **The requirement.** "Which service should the company use?" Watch for qualifiers in capitals: **MOST** cost-effective, **LEAST** operational overhead, **MOST** secure. They decide between two answers that would both work.
3. **Distractors.** The wrong options are real AWS services or real cloud ideas that sit near the right one. They are wrong for this scenario, not wrong in general. That is why memorizing service names isn't enough: you need to know what each one does *not* do.

Try one now. You haven't studied these services yet, so read the explanations as a preview of how every question in this guide is debriefed. After you answer, notice which words in the question light up.

```exam-question
{
  "task": "2.2",
  "stem": "A company runs its website on Amazon EC2 instances. The operations team wants to receive an email when the average CPU utilization of the instances goes above 80%. Which AWS service should the team use?",
  "cues": ["CPU utilization", "goes above 80%"],
  "options": [
    { "text": "AWS CloudTrail", "why": "CloudTrail records who called which AWS API and when, like an audit log of actions. It does not watch performance numbers such as CPU." },
    { "text": "Amazon CloudWatch", "correct": true, "why": "CloudWatch collects metrics such as CPU utilization, and a CloudWatch alarm fires when a metric crosses a threshold. The alarm can send the email through Amazon SNS." },
    { "text": "AWS Config", "why": "Config records how your resources are configured and how that changes over time. A CPU spike is not a configuration change." },
    { "text": "AWS Trusted Advisor", "why": "Trusted Advisor checks your account against best practices, for example flagging idle instances. It does not alert on a live metric crossing a threshold." }
  ],
  "rule": "A number crossing a threshold is CloudWatch. Who did what is CloudTrail. What a resource's settings were is Config. This trio appears on almost every exam."
}
```

Multiple-response questions work the same way, with one extra trap: two options can each be half true. Pick the two that are fully true for the scenario.

```exam-question
{
  "task": "1.1",
  "stem": "A company is moving its applications from its own data center to the AWS Cloud. Which benefits will the company gain from the move?",
  "options": [
    { "text": "The company no longer needs to secure its applications and data.", "why": "AWS secures the data centers, hardware and network. Securing what you put in the cloud, your data, users and settings, stays your job. Lesson 10 draws this line exactly." },
    { "text": "The company pays only for the compute capacity it actually uses.", "correct": true, "why": "Pay-as-you-go pricing replaces buying servers up front. AWS calls this trading fixed expense for variable expense." },
    { "text": "The company can run its applications in other parts of the world within minutes.", "correct": true, "why": "AWS has Regions around the world, so deploying close to new customers takes minutes instead of building a data center. AWS calls this going global in minutes." },
    { "text": "AWS creates and manages the company's users and their permissions.", "why": "AWS provides the tools, such as IAM, but deciding who can do what is always the customer's responsibility." },
    { "text": "The company's monthly bill will be the same every month.", "why": "It is the opposite. With pay-as-you-go pricing the bill follows usage, so it changes from month to month." }
  ],
  "rule": "Moving to AWS hands the data center work to AWS. It never hands over the security of your data and access, so any option claiming AWS secures everything for you is wrong."
}
```

## What is not on the exam

The exam guide says plainly what it does not test: coding, designing cloud architecture, troubleshooting, implementation, and load or performance testing. You need to know what a service is for, not how to configure it.

It also lists services that are out of scope. Courses and practice tests often still cover some of them, so here are the ones you can skip with a clear conscience: AWS CodeDeploy, AWS CloudShell, AWS CodeArtifact, Amazon CodeGuru, Amazon MSK, Amazon Personalize, Amazon Fraud Detector, AWS Network Firewall, AWS Transfer Family, Amazon Keyspaces, Amazon MemoryDB, Amazon FSx for Lustre, AWS Wavelength and AWS IoT Greengrass.

## What changed in 2026

AWS published four versions of the exam guide in 2026. This guide follows version 1.3 from October 29, 2026, which is what exams in December and January test, because AWS publishes changes about a month before they reach the exam. Older material is wrong in a few places that matter:

| You may read elsewhere | What the exam says now | Lesson |
| --- | --- | --- |
| Developer, Business, Enterprise On-Ramp and Enterprise Support | Basic Support, Business Support+, Enterprise Support and Unified Operations | 35 |
| Amazon QuickSight | Amazon Quick (its dashboards part is Quick Sight) | 26 |
| Amazon SageMaker | Amazon SageMaker AI | 27 |
| Amazon WorkSpaces Web | Amazon WorkSpaces Secure Browser | 29 |

If a practice question from another source asks about a Developer Support plan, it was written before these changes. Learn the new names; the lessons mention the old ones once so you recognize them.

## Your 12-day plan

About two hours a day. Days 1 to 9 teach the four domains, with a checkpoint after each. Days 10 to 12 are exam practice.

| Day | Read | Then practice |
| --- | --- | --- |
| 1 | 00 This page, 01 Why the cloud exists, 02 Service and deployment models, 03 Availability, elasticity, agility | The practice set under each lesson |
| 2 | 04 Cloud economics, 05 Well-Architected Framework, 06 Migration and the CAF | 07 Checkpoint: Cloud Concepts |
| 3 | 08 Global infrastructure, 09 Ways to use AWS, 10 Shared responsibility, 11 IAM | Practice sets |
| 4 | 12 Root user, MFA, Identity Center, 13 Encryption, 14 Threat detection | Practice sets |
| 5 | 15 Logging and governance, 16 Compliance and security help | 17 Checkpoint: Security |
| 6 | 18 EC2, 19 Scaling and load balancing, 20 Containers and serverless, 21 S3 | Practice sets |
| 7 | 22 Block, file and hybrid storage, 23 Databases, 24 VPC, 25 Connectivity and edge | Practice sets |
| 8 | 26 Analytics, 27 AI and ML, 28 Integration, 29 Dev tools and IoT, 30 Operations | 31 Checkpoint: Technology |
| 9 | 32 Compute pricing, 33 Transfer and storage pricing, 34 Cost tools, 35 Support plans | 36 Checkpoint: Billing and Support |
| 10 | 37 The look-alike services | 40 Mock exam 1, then review every miss |
| 11 | 38 Keyword rapid fire | 41 Mock exam 2, then review every miss |
| 12 | 39 The exam-day playbook | 42 Mock exam 3 in the morning, light review, early night |

Every concept lesson has the same shape, so you always know where you are: a short story, the one idea to remember, a few sections that each teach one thing with a picture or a lab, then **How the exam asks it** with the trigger words, **Key takeaways**, and **Check yourself**. Under each lesson sits a practice set of exam-style questions you can retake.

Two habits make the plan work. Answer every exam-style question before you read its explanation, because guessing first and then being corrected is what makes the fact stick. And after each mock exam, review every question you got wrong and every one you got right by guessing. A lucky guess is a gap that hasn't cost you yet.

The **Topics** page of this guide lists every skill in AWS's official exam guide, 88 of them, each linked to the lesson that teaches it. Tick one once you can explain it without looking. By exam day, every line should be ticked.

> [!TIP]
> If English is not your first language, AWS offers an accommodation called ESL +30: thirty extra minutes. Request it in your AWS Certification account before you book. AWS arranges accommodations before registration, so an exam that is already booked may need to be rescheduled to get the extra time, which is possible until 24 hours before the appointment.

> [!WARNING]
> Compare your ID with your AWS Certification account today, not the evening before the exam. First name, last name and date of birth must be the same in both, or you won't be let in, and a correction can take two business days. A test center wants two IDs: one from a government, with your photo, date of birth and signature, and a second one with your name and a signature or photo. The online exam needs one. If you have no such ID from the country you test in, bring your passport.

## A practice account, if you want one

You don't need an AWS account to pass. Clicking through the real console does make services stick, though, so here is the safe way to set one up.

New AWS accounts created since July 15, 2025 start on the **Free plan**: $100 in credits at sign-up, up to $100 more for trying certain services, for six months or until the credits run out. Most new customers no longer need a payment method to sign up, though AWS may ask for one to check who you are. You are not charged on the Free plan unless you upgrade to a paid plan.

Do two things on the first day. Turn on multi-factor authentication (MFA) for the root user, the all-powerful login you signed up with, and then stop using it for everyday work; lesson 12 explains why. Then open AWS Budgets and create a budget that emails you when spending goes above zero; lesson 34 covers Budgets. Both are exam topics, so the setup is study too.

## Key takeaways

- The exam has 65 questions in 90 minutes; 50 are scored and 15 are unscored, unmarked and mixed in, so treat every question as scored.
- Multiple-response questions give credit only when every option you pick is correct.
- The score is scaled from 100 to 1,000, 700 passes, and there is no minimum per domain, so aim for 80% on mock exams.
- Security and Technology make up 64% of the scored questions.
- Wrong answers are usually real services that do something nearby, so learn what each service does not do.
- Guessing costs nothing, so never leave a question blank.

## Check yourself

Three questions, one at a time. Answer each before you read why.

```exam-question
{
  "stem": "Question 23 looks unusually hard, and you suspect it is one of the 15 unscored questions. What should you do?",
  "cues": ["unscored"],
  "options": [
    { "text": "Skip it, since it probably doesn't count.", "correct": false, "why": "Unscored questions are unmarked and look exactly like scored ones. A hard question is just as likely to count, and a blank one scores zero." },
    { "text": "Answer it with your best guess, flag it, and move on.", "correct": true, "why": "You can't tell which questions are unscored, and a guess costs nothing. Flag it and come back if time is left over." },
    { "text": "Spend extra time on it, because hard questions are worth more.", "correct": false, "why": "Every scored question counts the same. Minutes sunk into one question are taken from easier ones." },
    { "text": "Ask the proctor whether the question is scored.", "correct": false, "why": "Nobody at the test center knows which questions are unscored, and the clock keeps running while you ask." }
  ],
  "rule": "Treat every question as scored: answer, flag if unsure, move on."
}
```

```exam-question
{
  "stem": "A question says (Select TWO.) You pick one correct option and one wrong option. What do you score for that question?",
  "cues": ["(Select TWO.)"],
  "options": [
    { "text": "Half the point.", "correct": false, "why": "AWS gives no partial credit. Both picks must be correct." },
    { "text": "A penalty, because one pick was wrong.", "correct": false, "why": "Wrong answers are never penalized; they simply score zero." },
    { "text": "Nothing.", "correct": true, "why": "A multiple-response question scores only when every option you pick is correct." },
    { "text": "The full point, because one pick was correct.", "correct": false, "why": "One correct pick isn't enough. The question is all or nothing." }
  ],
  "rule": "Multiple response is all or nothing, so make sure of both picks."
}
```

```exam-question
{
  "stem": "You are strong in security and technology but weak in billing and support. Can you still pass?",
  "options": [
    { "text": "Yes. Only the overall score has to reach 700.", "correct": true, "why": "Scoring is compensatory. Billing and support are 12% of the scored questions, so strength elsewhere can carry you, though it is cheap to learn too." },
    { "text": "No. You must reach 700 in every domain.", "correct": false, "why": "There is no per-domain minimum. The score report shows how you did per domain, but the pass mark applies to the whole exam." },
    { "text": "Only if billing and support is above 50%.", "correct": false, "why": "There is no threshold for any single domain. Only the overall scaled score decides." },
    { "text": "Only if you answer every billing question.", "correct": false, "why": "Answering every question is wise because blanks score zero, but no rule ties passing to one domain." }
  ],
  "rule": "One overall score decides: 700 out of 1,000, no minimum per domain."
}
```
