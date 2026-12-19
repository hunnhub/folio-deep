---
title: "IAM: users, groups, roles and policies"
description: "Who can do what to which resource: IAM users, groups and roles, how a JSON policy decides each request, managed and custom policies, and least privilege as the rule that ties them together."
section: "Security and Compliance"
order: 11
---

Picture an accounting firm of twelve people that has just moved its invoicing app to AWS. To get everyone working on day one, the IT lead creates a single login with full permissions and posts the password in the team chat. It works until one Friday afternoon, when a production database disappears. Who deleted it? Nobody can say, because all twelve people were the same login. And the contractor who left last month still knows the password.

AWS did nothing wrong in that story. The firm gave everyone the power to delete everything, and no way to tell them apart. The AWS service that fixes both problems is **AWS Identity and Access Management (IAM)**: it controls who can do what to which resource in an AWS account.

> [!IDEA]
> Every person and every program gets its own identity, every identity starts with no permissions, and policies grant each one only what its job needs.

## Who is asking: users, groups and roles

IAM answers two questions about every request made to AWS, whether it is a click in the console, a CLI command or an SDK call from your code. **Authentication** asks who is making the request: are they signed in as who they claim to be? **Authorization** asks whether that identity has permission to do this to this resource. The identity making the request is called the **principal**.

Two facts about IAM itself are worth knowing. It is a feature of every AWS account offered at no additional charge: you pay only for the other services your identities use. And it is global: the users, roles and policies you create apply in every Region, so you never choose a Region for them.

IAM gives you three building blocks for the "who". Read each card; its "Exam says" line holds the words that point at it.

```concept-cards
{
  "title": "The three kinds of identity in IAM",
  "cards": [
    {
      "tag": "One person or program",
      "name": "IAM user",
      "body": "One identity for one person or one application, with long-term credentials: a password to sign in to the console, access keys for code. A new user can do nothing until a policy allows it.",
      "cues": ["each employee", "one person", "long-term credentials"],
      "not": "An IAM group, which holds users but is not an identity anyone signs in as."
    },
    {
      "tag": "Same job",
      "name": "IAM group (user group)",
      "body": "A collection of users who share a job, such as Developers. Attach a policy to the group and every member gets it. Nobody signs in as a group, and a group cannot contain another group.",
      "cues": ["several people with the same job", "manage permissions for a team"],
      "not": "An IAM role. A group sorts people by job; a role is something you assume for a while."
    },
    {
      "tag": "Assumed for a while",
      "name": "IAM role",
      "body": "An identity with permissions but no password or long-term keys. Whoever assumes it gets temporary credentials that expire on their own. Used by AWS services such as EC2 and Lambda, by people from another account, and by federated users.",
      "cues": ["temporary credentials", "an AWS service needs access", "application on EC2"],
      "not": "An IAM user with access keys: those are long-term and never expire on their own."
    }
  ]
}
```

The picture shows all three at work in the accounting firm. Read it from left to right: who asks, which policy is attached, and what that policy lets them touch.

![Three columns: who asks, the policy attached, and what it touches. Three IAM users, ana, ben and chen, sit inside a group called Developers; the AWS managed policy AmazonEC2ReadOnlyAccess is attached to the group and lets them view EC2 instances. Below, an EC2 instance assumes a role called invoice-app with temporary credentials, and the customer managed policy InvoiceReadWrite on the role lets it get and put objects in the S3 bucket example-invoices.](/learn/clf-c02/11-identities-and-policies.svg)

Ana, ben and chen have no policies of their own. They get their permissions from the Developers group, so when a fourth developer joins, the administrator creates one user, adds it to the group, and the newcomer has exactly the team's permissions. When ben moves to finance, he leaves Developers and joins Finance; nobody edits his permissions line by line. A user can belong to several groups, but groups cannot be nested.

The group itself never makes a request. When ana views an instance, the principal is ana, and IAM checks the policies on her user together with the policies of every group she is in.

The bottom row is a role. The invoicing app runs on an EC2 instance and saves invoices in S3. The instance assumes the role invoice-app, and AWS gives it temporary credentials that are renewed before they expire. A role works like a visitor badge at a front desk: it belongs to nobody, anyone on the approved list may borrow it, and it stops working after a while. The approved list is the role's trust policy; what the badge opens is its permissions policy.

Roles also let people from another AWS account work in yours, and they are how **federated users**, people who sign in with an identity from outside AWS such as the company's own directory, get their permissions. Lesson 12 covers both.

> [!NOTE]
> AWS's current advice is that the people in a company sign in through IAM Identity Center with temporary credentials, keeping IAM users for the few cases that need long-term ones. Lesson 12 covers Identity Center. The exam still asks about users and groups, and the ideas are the same either way: one identity per person, permissions given by job.

## Reading a policy, line by line

A **policy** is a JSON document that lists which actions are allowed or denied on which resources. Here is one the firm attaches to its Accountants group. It is about Amazon S3, which stores files (objects) in containers called buckets; lesson 21 covers it. Accountants may download and upload invoices from the office network, and may never delete one.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::example-invoices/*",
      "Condition": {
        "IpAddress": { "aws:SourceIp": "203.0.113.0/24" }
      }
    },
    {
      "Effect": "Deny",
      "Action": "s3:DeleteObject",
      "Resource": "arn:aws:s3:::example-invoices/*"
    }
  ]
}
```

| Element | In this policy | What it means |
| --- | --- | --- |
| `Version` | `2012-10-17` | The current version of the policy language. It is not the date the policy was written. |
| `Statement` | two statements | Each statement is one permission. A policy can hold several. |
| `Effect` | `Allow`, then `Deny` | Whether the statement grants the actions or forbids them. |
| `Action` | `s3:GetObject`, `s3:PutObject` | The operations, written as service:operation. These two download and upload an object. |
| `Resource` | `arn:aws:s3:::example-invoices/*` | Which resources, by **Amazon Resource Name (ARN)**, the name that identifies one resource across all of AWS. The `/*` means every object in the bucket. |
| `Condition` | the office's IP range | Optional. The statement applies only when this is true: here, when the request comes from the office network. |

Notice what the policy never says: who it is for. Whoever it is attached to, here each member of Accountants, is the principal. The next section shows the kind of policy that does name its principal.

Every request is checked against every policy that applies to it, always in this order:

![A flow in three steps. A request arrives with a starting answer of deny. Step 1: does a Deny match? If yes, the request is denied, because an explicit Deny always wins, for example s3:DeleteObject. If no, step 2: does an Allow match? If yes, the request is allowed, for example s3:GetObject from the office. If no, it is denied because nothing allowed it, for example s3:ListBucket. A note defines explicit deny as a policy saying Deny, and implicit deny as no policy saying Allow.](/learn/clf-c02/11-request-evaluation.svg)

The rule has three parts. Everything starts denied: a new user with no policies can do nothing at all, which AWS calls an **implicit deny**. An Allow that matches the request grants it. And an **explicit deny**, a matching statement whose Effect is Deny, beats any number of Allows, in any policy, attached anywhere. The one identity outside the default deny is the root user, created with the account, which has full access; lesson 12 covers it.

Now follow four requests from an accountant. Downloading an invoice from the office: no Deny matches and the first statement allows it, so it is allowed. The same download from a café: the Condition is false, the Allow does not apply, and the request falls back to the default deny. Deleting an invoice: the second statement denies it. Listing what is in the bucket: nothing denies it, but `s3:ListBucket` is not in the policy, so nothing allows it either.

Why write that Deny at all, when delete was never allowed? Because permissions from several policies add up. If someone later attaches a broad policy to the Accountants group that allows every S3 action, accountants could suddenly delete invoices. The explicit Deny is a guardrail that holds whatever else gets attached.

## Where a policy sits, and who writes it

Policies differ in two ways the exam asks about: what they are attached to, and who writes them.

An **identity-based policy** is attached to a user, group or role and says what that identity can do. Everything so far has been identity-based. A **resource-based policy** is attached to a resource and says who can use it. The standard example is an S3 **bucket policy**. Because it sits on the resource, it must name its principal in a `Principal` element, and that principal can be in another AWS account:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:role/Auditor" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::example-invoices/*"
    }
  ]
}
```

This bucket policy lets a role called Auditor, in the external auditors' account 111122223333, download invoices. Across accounts, both sides must agree: the auditors' own account must also allow that role to read the bucket. Inside one account, an Allow in either kind of policy is enough, and an explicit Deny in either still wins.

| | Identity-based policy | Resource-based policy |
| --- | --- | --- |
| Attached to | a user, group or role | a resource, such as an S3 bucket |
| Answers | what can this identity do? | who can use this resource? |
| Names a principal | no: the principal is whoever it is attached to | yes, always |
| Example | the accountants' policy above | an S3 bucket policy |

The second question is who writes the policy. Identity-based policies come in three kinds:

| Kind | Who writes it | Can you edit it? | Attached to | When it fits |
| --- | --- | --- | --- | --- |
| **AWS managed policy** | AWS | no, AWS updates it | many identities | a quick start for common jobs: AdministratorAccess, ReadOnlyAccess, DatabaseAdministrator |
| **Customer managed policy** | you | yes, in one place | many identities | permissions fitted to your own resources, the exam's "custom policy" |
| **Inline policy** | you | yes, on that identity | exactly one identity | a permission that must never reach anyone else, deleted with its identity |

AWS managed policies are the quick start, and AWS keeps them current: when a new service launches, AWS adds it to ReadOnlyAccess, for example. The price of that convenience is breadth. They are written for every AWS customer at once, so AWS itself says they don't grant least privilege for your particular needs.

Customer managed policies are where least privilege is built: your actions, your bucket, your conditions, written once and attached to every identity that needs them. Change the policy and every identity it is attached to changes with it. That is why AWS recommends managed policies over inline ones in most cases, and keeps inline policies for a permission that must belong to one identity only.

Watch the words. Both AWS managed and customer managed policies are "managed", meaning standalone and reusable. When a question contrasts a managed policy with a custom one, it means a policy AWS wrote against one you wrote for your own resources.

## Least privilege ties it together

The **principle of least privilege** means granting only the permissions a task needs, and nothing more. It is the rule behind every choice above. [Lesson 05](/learn/clf-c02/05-well-architected-framework) listed "implement a strong identity foundation" as a design principle of the security pillar, and least privilege, applied through IAM, is at the heart of it.

AWS's advice is to start with the minimum and add permissions as they are needed, because that is safer than starting broad and trying to tighten later. In practice it looks like this:

| Instead of | Do this | Why |
| --- | --- | --- |
| One shared admin login | One identity per person | Every action traces back to one person, and leavers lose access the day they leave |
| Policies attached to each person, one by one | A group per job, with the policy on the group | One change updates the whole team |
| AdministratorAccess "to save time" | A customer managed policy with only the needed actions | A mistake or a stolen password can only do what the job allowed |
| Access keys saved in a file on an EC2 instance | An IAM role attached to the instance | Temporary credentials, renewed automatically, nothing long-lived to leak |

The last row is the most tested answer here. An application on EC2 that calls other AWS services needs credentials. The tempting shortcut is to create an IAM user and copy its access keys onto the server. Those keys never expire on their own, they sit on disk for anyone who gets into the server, and changing them means touching every instance. A role attached to the instance gives the application temporary credentials that AWS renews automatically, and the AWS SDK finds them without any credential code. The same holds for a Lambda function and any AWS service that needs to reach another: the answer is a role.

All of this sits on your side of the shared responsibility model, which lesson 10 lays out: AWS runs IAM itself, but who gets which permissions is always the customer's decision. [Lesson 02](/learn/clf-c02/02-service-and-deployment-models) showed the same thing as the one layer that never changes hands: your data, and who can reach it.

> [!WARNING]
> A role is not a group. A group is a list of users who share a job, so you can give them permissions in one place. A role is an identity that someone or something takes on for a while. Users are never "in" a role, and an EC2 instance is never in a group.

## How the exam asks it

Most questions on this lesson describe who needs access and ask which IAM tool fits. Map the trigger words:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "temporary credentials", "an AWS service needs access", "an application on EC2 needs to reach S3" | An IAM role | An IAM user whose access keys are stored on the instance |
| "several people with the same job", "manage permissions for a team" | An IAM group with a policy attached | A role, which is assumed, not a list of people |
| "each employee", "trace every action to one person", "a new hire" | One identity per person | One shared login for the team |
| "only the permissions needed", "minimum access" | Least privilege | AdministratorAccess "to save time" |
| "maintained by AWS", "common job function", "quick start" | An AWS managed policy | A customer managed policy, which you maintain |
| "specific actions on the company's own resources", "update in one place" | A customer managed (custom) policy | An AWS managed policy, which is broad and can't be edited |
| "attached to the bucket", "who can access this resource", "another account" | A resource-based policy, such as a bucket policy | An identity-based policy |
| "one policy allows, another explicitly denies" | Denied: the explicit Deny wins | Allowed, because an Allow exists |

Here is the classic. Two options would work; only one is secure.

```exam-question
{
  "task": "2.3",
  "stem": "A developer is deploying an application on Amazon EC2 instances. The application must upload files to an Amazon S3 bucket. What is the MOST secure way to give the application access to the bucket?",
  "cues": ["application on Amazon EC2", "MOST secure"],
  "options": [
    { "text": "Create an IAM user for the application and save its access keys in a configuration file on each instance.", "why": "It works, but the keys are long-term credentials sitting on disk. Anyone who reaches the server can copy them, and they keep working until someone changes them by hand." },
    { "text": "Add the EC2 instances to an IAM group that has permission to write to the bucket.", "why": "Groups contain IAM users only. An instance cannot be a member of a group, and a group is never the identity that makes a request." },
    { "text": "Create an IAM role that allows writing to the bucket, and attach it to the instances.", "correct": true, "why": "The application gets temporary credentials that AWS renews automatically, and the role allows only what the application needs. Nothing long-lived is stored on the instance." },
    { "text": "Attach the AdministratorAccess policy to the developer's IAM user and let the application use the developer's credentials.", "why": "This breaks two rules: the application borrows a person's long-term credentials, and AdministratorAccess grants every action on every resource instead of one bucket." }
  ],
  "rule": "An application on EC2, or any AWS service, that needs access gets an IAM role. Access keys stored on the instance are always the wrong answer."
}
```

Team questions often come as multiple response: one correct option picks the tool, the other makes it least privilege.

```exam-question
{
  "task": "2.3",
  "stem": "A company has 40 data analysts. Each needs read-only access to the same three Amazon S3 buckets, and analysts join and leave every month. The security team requires the principle of least privilege and wants permissions that are easy to manage. Which actions should the company take?",
  "cues": ["same three Amazon S3 buckets", "least privilege", "easy to manage"],
  "options": [
    { "text": "Create one IAM user called analysts and share its password with the team.", "why": "A shared login makes it impossible to tell who did what, and everyone who leaves keeps the password. Every person needs their own identity." },
    { "text": "Create an IAM group for the analysts and add each analyst's own IAM user to it.", "correct": true, "why": "A group is the tool for several people with the same job. A new analyst is added to the group and a leaver is removed, with no permissions edited one by one." },
    { "text": "Attach the AdministratorAccess AWS managed policy so analysts are never blocked.", "why": "AdministratorAccess allows every action on every resource. That is the opposite of least privilege for people who only read three buckets." },
    { "text": "Attach a customer managed policy to the group that allows only reading those three buckets.", "correct": true, "why": "Specific actions on specific resources is least privilege. Because the policy is on the group, every member gets exactly this and nothing more." },
    { "text": "Create an IAM role for each analyst and add the roles to the group.", "why": "Groups hold IAM users, not roles. A role is an identity to assume for a while, not a way to organize people who share a job." }
  ],
  "rule": "Several people with the same job means a group, and least privilege means the group's policy allows only what that job needs."
}
```

## Key takeaways

- IAM controls who is authenticated and authorized to do what to which resource in an AWS account; it is global and offered at no additional charge.
- An IAM user is one person or application with long-term credentials; a group gathers users who share a job, cannot sign in and cannot be nested; a role is assumed for a while and hands out temporary credentials.
- A policy is a JSON document whose statements set an Effect, Actions, Resources and an optional Condition; a resource-based policy, such as an S3 bucket policy, also names its Principal.
- Every request starts denied, a matching Allow grants it, and an explicit Deny beats every Allow.
- AWS managed policies are written and updated by AWS but are broad; customer managed (custom) policies are yours to fit and reuse; inline policies belong to exactly one identity.
- Least privilege means granting only what each job needs: one identity per person, groups for shared jobs, and a role, never stored access keys, for applications on EC2.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.3",
  "stem": "An IAM user belongs to two groups. One group's policy allows s3:DeleteObject on a bucket. The other group's policy explicitly denies s3:DeleteObject on the same bucket. What happens when the user tries to delete an object in that bucket?",
  "cues": ["explicitly denies"],
  "options": [
    { "text": "The request is allowed, because one of the user's policies allows it.", "why": "An Allow only counts when no Deny matches. Here a Deny matches, so the Allow never gets a say." },
    { "text": "The request is denied, because an explicit deny overrides any allow.", "correct": true, "why": "AWS checks for a matching Deny first. One explicit Deny beats any number of Allows, wherever they are attached." },
    { "text": "The policy that was attached most recently decides the result.", "why": "The order of attachment plays no part. AWS evaluates every policy that applies, together, on every request." },
    { "text": "The request is allowed, because permissions from groups are added together.", "why": "Allows from several groups do add up, but adding more Allows never cancels an explicit Deny." }
  ],
  "rule": "Everything starts denied, a matching Allow grants, and an explicit Deny always wins."
}
```

```exam-question
{
  "task": "2.3",
  "stem": "A company needs a policy that allows exactly three actions on one Amazon DynamoDB table. The same permissions must be attached to four IAM roles, and the security team wants to change them in one place later. Which type of policy should the company use?",
  "cues": ["exactly three actions", "four IAM roles", "in one place"],
  "options": [
    { "text": "An AWS managed policy, such as AmazonDynamoDBFullAccess", "why": "AWS managed policies are written for every customer and cannot be edited. Full access to DynamoDB is far more than three actions on one table." },
    { "text": "An inline policy copied into each of the four roles", "why": "Inline policies belong to one identity each. Four copies mean four edits for every change, which is what the team wants to avoid." },
    { "text": "A group policy, with the four roles added to an IAM group", "why": "Groups contain IAM users only, so roles cannot be added to one." },
    { "text": "A customer managed policy attached to all four roles", "correct": true, "why": "You write it for your own table and actions, attach it to many identities, and one edit updates all four roles." }
  ],
  "rule": "Your own exact permissions, reused across identities and changed in one place, is a customer managed (custom) policy."
}
```

```exam-question
{
  "task": "2.3",
  "stem": "A company stores reports in an Amazon S3 bucket. It wants to control access on the bucket itself, including read access for a role in a partner's AWS account. What should the company use?",
  "cues": ["on the bucket itself", "partner's AWS account"],
  "options": [
    { "text": "A bucket policy, a resource-based policy that names the partner's role as the principal", "correct": true, "why": "A resource-based policy sits on the resource and says who may use it, including principals in other accounts. The partner's account must also allow its role to read the bucket." },
    { "text": "An IAM group in the company's account that contains the partner's users", "why": "A group holds IAM users from its own account only. The partner's identities live in the partner's account." },
    { "text": "The AWS managed policy ReadOnlyAccess, attached to the bucket", "why": "AWS managed policies are identity-based: they attach to users, groups and roles, never to buckets. Resource-based policies are always written on the resource itself." },
    { "text": "An inline policy on each of the company's own IAM users", "why": "These say what the company's own users can do. They grant nothing to an identity in another account, and they are not on the bucket." }
  ],
  "rule": "A policy on the resource that names who may use it is resource-based, and an S3 bucket policy is the standard example."
}
```
