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

## The root user, and the few jobs that need it

When you create an AWS account, AWS creates one identity with it: the **root user**. It signs in with the account's email address and password, and it has complete access to every service and resource in the account, billing included. Every other identity starts with nothing and gains permissions from policies. The root user starts with everything, and no IAM policy in the account can take that away.

So AWS's advice is blunt: don't use the root user for everyday tasks, not even administrative ones. Do daily work through an administrative identity, and keep the root user for the few tasks only it can perform. These are the entries on AWS's list worth knowing:

| Only the root user can | When it comes up |
| --- | --- |
| Change the root user's email address, password or access keys | They are its own credentials, in a standalone account |
| Close the account | Closing ends everything in it |
| Restore IAM permissions | The only administrator removed their own by mistake |
| Activate IAM access to the Billing and Cost Management console | Until then, no IAM user or role can open the billing pages |
| Turn on MFA delete for an S3 bucket | Deleting old object versions for good then needs MFA (lesson 21) |
| Edit or delete an S3 bucket policy that denies every principal | A Deny that matches everyone locks out every administrator too |
| Register as a seller in the Reserved Instance Marketplace | Selling unused EC2 reservations (lesson 32) |

Notice the pattern: the root user's jobs are about the account itself, its owner's credentials, whether it exists, and getting back in when every other door is locked.

> [!WARNING]
> Older prep material also lists changing the account name or the support plan as root-only. AWS's current pages let an IAM identity with the right permissions do both, so prefer a task from the table.

![Two panels. Left, the root user: complete access to the account, billing included, and no IAM policy can limit it; use it only to close the account, change its root email or password, restore a locked-out administrator and turn on IAM access to billing, plus a few more. Right, six protections with check marks: MFA, required by AWS, passkeys best; no access keys; a strong, unique password, never shared; a business email address such as a group mailbox; an administrative identity for daily work, created in IAM Identity Center; and an alert on every root sign-in.](/learn/clf-c02/12-root-user-locked-away.svg)

The checklist on the right starts with MFA, which AWS no longer leaves optional. It became required for the root users of management accounts in May 2024 and of standalone accounts in June 2024, and in 2025 the rule reached member accounts. A root user without MFA must register a device within 14 days of its first sign-in attempt.

The root user should have no access keys: they would be long-term credentials with complete access, exactly what the founders leaked, and root tasks are done in the console anyway. Its password is strong and unshared, and its email address is a mailbox the business controls, so the account survives someone leaving. Daily work happens through an administrative identity, which AWS recommends creating in IAM Identity Center, and an alert on any root sign-in (lesson 15) catches the rest.

Since November 2024, AWS Organizations (lesson 15) can go further for its member accounts: it can remove their root passwords, access keys and MFA altogether, leaving nothing to steal, and perform the rare root-only task from the management account instead.
