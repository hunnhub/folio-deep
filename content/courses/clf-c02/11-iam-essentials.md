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
