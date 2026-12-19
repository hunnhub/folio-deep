---
title: "The root user, MFA and IAM Identity Center"
description: "The all-powerful root user and the few tasks that need it, MFA, password policies and access keys, where secrets belong, and how a workforce signs in through IAM Identity Center and federation."
section: "Security and Compliance"
order: 12
---

Two founders start a company on AWS. One signs up with her personal email address, and both of them use that sign-in for everything. When a script needs to upload files, she creates access keys for it, pastes them into the code and pushes the code to a public repository. Within hours a stranger finds the keys and starts dozens of large EC2 instances to mine cryptocurrency. The keys belonged to the root user, which can do anything in the account, so the stranger could too.

[Lesson 11](/learn/clf-c02/11-iam-essentials) built identities and policies. This lesson protects the sign-ins themselves, and each of its tools removes one step of that story: the all-powerful login used every day, the long-term keys, the secret written into code.

> [!IDEA]
> Lock the root user away behind MFA for the few tasks only it can do, sign people in with MFA and temporary credentials through IAM Identity Center, and keep every secret out of your code.
