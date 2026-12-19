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
