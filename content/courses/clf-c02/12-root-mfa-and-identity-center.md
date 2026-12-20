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

## MFA, password policies and access keys

A password is something you know, and anyone who learns it, from a phishing email or a breach of another site where it was reused, becomes you. **Multi-factor authentication (MFA)** asks for a second kind of proof at sign-in, usually something you have, such as a phone or a security key, so a stolen password alone gets the thief nowhere. AWS supports three kinds, for the root user and IAM users alike, and each identity can register up to eight devices, so a lost phone locks nobody out.

```concept-cards
{
  "title": "The MFA types AWS supports",
  "cards": [
    {
      "tag": "Recommended",
      "name": "Passkeys and security keys",
      "body": "Based on FIDO standards. A security key is a small device you touch, such as a YubiKey; a synced passkey lives in a credential manager from Apple, Google, Microsoft or a password manager and opens with a fingerprint, face or PIN.",
      "cues": ["phishing-resistant", "FIDO", "passkey", "security key"],
      "not": "A hardware TOTP token, which shows a code you type, so a fake sign-in page can capture it."
    },
    {
      "tag": "App on a phone",
      "name": "Virtual authenticator app",
      "body": "An app on a phone or other device that shows a short-lived code, a time-based one-time password (TOTP). Cheap and quick to set up; AWS suggests it while you wait for a security key.",
      "cues": ["virtual MFA device", "authenticator app", "smartphone"],
      "not": "Codes sent by text message: AWS no longer lets you set up SMS MFA."
    },
    {
      "tag": "Physical code",
      "name": "Hardware TOTP token",
      "body": "A key fob or card that shows a six-digit code based on the time. It must come from the suppliers AWS lists. If you want a physical device, AWS now recommends a security key instead.",
      "cues": ["hardware MFA device", "key fob", "token"],
      "not": "A security key, which you touch instead of typing a code, and which resists phishing."
    }
  ]
}
```

AWS recommends passkeys and security keys, an option since June 2024, because they are phishing-resistant: a passkey is tied to the real AWS sign-in address, so a fake page gets nothing it can reuse. A six-digit code can be typed into a fake page as easily as a password.

For IAM users, an administrator can also set an account **password policy**: the rules every IAM user's console password must follow. Without one, AWS's default asks for at least 8 characters, three of the four character types, and no expiry.

| A custom policy sets | Choices |
| --- | --- |
| Minimum length | 6 to 128 characters |
| Required characters | uppercase, lowercase, numbers, symbols |
| Expiration | after 1 to 1,095 days |
| Prevent reuse | the last 1 to 24 passwords |

The policy covers neither the root user's password nor access keys, and IAM cannot lock a user out after failed attempts, one more reason AWS pairs it with MFA.

The CLI and SDKs from [lesson 09](/learn/clf-c02/09-ways-to-use-aws) can't type a password. They send an **access key** with every request: an access key ID (like a user name) and a secret access key (like a password), used together. Access keys for an IAM user or the root user are long-term: they work until someone deactivates or deletes them. AWS shows the secret only once, when the key is created, and each IAM user can have two keys.

The second key exists for **rotation**, replacing an old credential with a new one: create the second key, move every application to it, deactivate the old key, check that nothing broke, then delete it. Better still is having no long-term keys at all. Temporary credentials expire on their own, so a leaked copy soon stops working. That is why lesson 11 gave the invoicing app on EC2 a role, and why people who use the CLI should sign in, through IAM Identity Center for example, instead of keeping keys on their laptops.

## Where secrets belong

The founders' worst mistake was where the keys ended up. Applications need secrets, such as a database password or a payment provider's API key, and every copy written into code or a configuration file can be read by anyone who can read that file.

![A decision with three branches from one question: your code needs a value, which kind? AWS credentials for code running on AWS lead to an IAM role, with nothing to store. A secret, such as a database password or an API key, leads to AWS Secrets Manager: encrypted with KMS, rotates automatically, priced per secret. Configuration, such as an AMI ID, a URL or a setting, leads to Parameter Store: part of Systems Manager, SecureString to encrypt, no extra cost, no rotation. A strip below says never in source code, a repository or a file on the server.](/learn/clf-c02/12-where-secrets-belong.svg)

For AWS credentials, the answer is to store none: give the code a role. A secret belongs in **AWS Secrets Manager**, which stores database credentials, API keys, OAuth tokens and other secrets, encrypted with a key from AWS Key Management Service (AWS KMS), the subject of lesson 13. The application fetches the secret when it needs it, so nothing sensitive sits in the code.

Its headline feature is automatic rotation. On a schedule you set, Secrets Manager changes the secret both where it is stored and in the database or service it opens, so the password changes without anyone editing the application. It works natively with databases such as Amazon RDS and rotates other secrets with a Lambda function. It is billed per secret per month and per API call.

Configuration, such as an AMI ID, an endpoint URL or a feature setting, belongs in **AWS Systems Manager Parameter Store**, part of Systems Manager (lesson 30). Values sit in a tree of names such as `/prod/web/api-url`, as plain text or as an encrypted SecureString, and standard parameters cost nothing extra. What Parameter Store lacks is rotation, so AWS recommends Secrets Manager for credentials, API keys and tokens.

| | AWS Secrets Manager | Systems Manager Parameter Store |
| --- | --- | --- |
| Built for | Secrets: database credentials, API keys, tokens | Configuration: AMI IDs, URLs, settings |
| Encryption | Always, with AWS KMS | Optional, as a SecureString |
| Automatic rotation | Yes | No |
| Cost | Per secret per month, plus API calls | Standard parameters at no extra charge |

## Signing in a whole company

Back to lesson 11's accounting firm, three years on: 300 staff, five AWS accounts, and a corporate directory, Microsoft Entra ID, where everyone already has a login with MFA. An IAM user per person per account would mean up to 1,500 IAM users, and five to delete every time someone leaves.

**AWS IAM Identity Center** is AWS's answer: one place where a workforce signs in once and reaches every AWS account and application assigned to them. People sign in to the **AWS access portal**, see what they have been given, and open it with temporary credentials, in the console or the CLI. Administrators grant access with **permission sets**: the permissions for a job, such as administrator or read-only, assigned to users and groups in the accounts they choose. Identity Center is offered at no extra charge, and AWS recommends it over IAM users for people. Until 2022 it was called AWS Single Sign-On, so "single sign-on" in a question points at it.

Its users can live in its own directory, in Active Directory, or in an external identity provider such as Entra ID or Okta. That last choice is **federation**: AWS trusts an identity provider (IdP) outside AWS to say who someone is, instead of keeping its own identity for them. The IdP checks the password and the MFA, sends its answer in a standard format such as SAML 2.0 or OpenID Connect (OIDC), and AWS grants temporary credentials through a role. Disable a leaver in the directory and their AWS sign-in stops too. Federation can also go straight into IAM for a single account, but for a workforce across accounts AWS recommends Identity Center.

![Four rows: who signs in, through what, and what they reach. The root user, one per account, signs in with an email, a password and MFA, and reaches the whole account for root-only tasks. Employees from a company directory sign in once through IAM Identity Center and reach many AWS accounts and business apps. Code on AWS, such as EC2 and Lambda, assumes an IAM role and reaches other AWS services. App customers sign in through Amazon Cognito, with Google or Apple too, and reach your own app, never the AWS console. A note keeps IAM users, with long-term passwords and keys, for the few cases that still need them.](/learn/clf-c02/12-who-signs-in-where.svg)

The exam asks you to match a scenario to one of these rows. Access between AWS accounts has a tool of its own: a **cross-account role**, a role in the account that owns the resources, whose trust policy names another account. People in that account switch to the role (Switch Role in the console) and get temporary credentials for exactly what it allows, with no IAM user in the account they visit.

Two look-alikes need one line each:

- **Amazon Cognito** adds sign-up and sign-in to your own web and mobile apps, for your customers, including sign-in with Google, Apple or Facebook. Identity Center is for your employees; Cognito is for your app's users.
- **AWS Directory Service** runs Microsoft Active Directory for you in AWS (AWS Managed Microsoft AD), or connects AWS to the one you already run (AD Connector).

> [!TIP]
> If you opened the practice account from [lesson 00](/learn/clf-c02/00-the-exam-decoded), check it against the root user checklist now: MFA registered, no root access keys, and a separate administrative identity for daily work.

## How the exam asks it

Questions on this lesson name a need and ask which tool or practice meets it. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "only the root user can", "requires root user credentials" | Close the account, change the root email or password, restore a locked-out administrator | Tasks any administrator can do, such as creating IAM users |
| "protect the root user" | MFA, no access keys, use it only for root-only tasks | An IAM policy that limits the root user |
| "a second factor", "stolen password" | MFA; a passkey or security key if "phishing-resistant" | A stricter password policy |
| "store database credentials", "rotate automatically" | AWS Secrets Manager | Parameter Store, which has no rotation |
| "configuration values", "no additional cost" | Systems Manager Parameter Store | Secrets Manager, billed per secret |
| "employees sign in once", "many AWS accounts" | IAM Identity Center | An IAM user per person in every account |
| "existing corporate identities", "SAML 2.0" | Federation, usually through IAM Identity Center | Creating IAM users for everyone |
| "customers of a mobile app", "sign in with Google" | Amazon Cognito | IAM Identity Center, which is for the workforce |
| "access resources in another AWS account" | A cross-account IAM role | Sharing access keys between accounts |
| "long-term credentials", "access keys in code" | A role or other temporary credentials | Rotating the keys more often |

Here is the classic root question. Two options sound like they could work.

```exam-question
{
  "task": "2.3",
  "stem": "The only IAM administrator in a company's AWS account accidentally detached the AdministratorAccess policy from their own IAM user. No other IAM user can manage IAM. How can the company restore the administrator's permissions?",
  "cues": ["only IAM administrator", "their own IAM user"],
  "options": [
    { "text": "Open a case with AWS Support and ask AWS to reattach the policy.", "why": "AWS does not manage the identities and permissions in your account; that is your side of the shared responsibility model. The account already holds an identity that can fix it." },
    { "text": "Sign in as the root user and reattach the policy to the administrator's IAM user.", "correct": true, "why": "Restoring IAM permissions when the only administrator is locked out is one of the tasks AWS lists for the root user, which no policy can limit." },
    { "text": "Have the administrator sign in again, because detaching a policy takes effect only after a day.", "why": "Policy changes take effect quickly. Signing in again does not bring back a policy that is no longer attached." },
    { "text": "Ask a developer to attach the policy, because every IAM user can manage their colleagues' permissions.", "why": "A new IAM user can do nothing until a policy allows it. Managing other users' permissions needs IAM permissions that no remaining user has." }
  ],
  "rule": "When every administrator is locked out of IAM, the root user restores the permissions. It is one of the few jobs that need root."
}
```

Protection questions often come as multiple response. Each correct option is on the checklist.

```exam-question
{
  "task": "2.3",
  "stem": "A security review of a company's standalone AWS account finds that the root user has an active access key and that the founders sign in as the root user every day. Which actions follow AWS best practices for protecting the root user?",
  "cues": ["active access key", "every day"],
  "options": [
    { "text": "Delete the root user's access key and do not create a new one.", "correct": true, "why": "Root access keys are long-term credentials with complete access. AWS recommends never having them; root tasks are done in the console." },
    { "text": "Attach an IAM policy to the root user that allows only billing actions.", "why": "No IAM policy in the account can limit the root user. Protection comes from MFA, no keys and rare use, not from a policy." },
    { "text": "Register a passkey or security key as MFA for the root user, and create an administrative identity for daily work.", "correct": true, "why": "MFA is required for root users and phishing-resistant MFA is AWS's recommendation. Daily work then moves to an identity that policies can limit." },
    { "text": "Share the root password with every administrator so the account is never locked.", "why": "Sharing the most powerful credential multiplies the ways it can leak. AWS advises against sharing it except where there is a strict business need." },
    { "text": "Rotate the root user's access key every 90 days and keep using it in scripts.", "why": "Rotation shortens how long a leaked key works, but the key still has complete access. The best practice is no root access key at all." }
  ],
  "rule": "Protect the root user with MFA, no access keys, and an administrator identity for everything else. No policy can do it for you."
}
```

## Key takeaways

- The root user comes with the account, has complete access that no IAM policy can limit, and is needed only for a few tasks, such as closing the account, changing its root credentials and restoring a locked-out administrator.
- Protect the root user with MFA, which AWS now requires, no access keys, an unshared password on a business email address, and an administrative identity for daily work.
- MFA adds something you have to something you know; AWS supports passkeys and security keys (recommended, because they resist phishing), virtual authenticator apps and hardware TOTP tokens.
- Access keys are long-term credentials for the CLI, SDKs and API: keep them out of code, rotate them, and prefer roles and other temporary credentials.
- Secrets Manager stores secrets such as database credentials and rotates them automatically; Parameter Store keeps configuration values, can encrypt them, and has no rotation.
- IAM Identity Center signs a workforce in once to many AWS accounts and apps, through federation when the company already has an identity provider; Amazon Cognito signs in an app's customers.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.3",
  "stem": "A company is building a mobile game. Players must be able to create accounts and sign in, including with their existing Google or Apple identities. Which AWS service should the company use?",
  "cues": ["mobile game", "Players", "Google or Apple"],
  "options": [
    { "text": "AWS IAM Identity Center", "why": "Identity Center signs in a company's own workforce to AWS accounts and business apps. Players of a game are customers, not employees." },
    { "text": "IAM users, one for each player", "why": "IAM users are identities in the company's AWS account. Players should never get credentials to the company's AWS account, and millions of IAM users is not a sign-in system." },
    { "text": "Amazon Cognito", "correct": true, "why": "Cognito adds sign-up and sign-in to web and mobile apps for their users, including sign-in through social identity providers such as Google and Apple." },
    { "text": "AWS Directory Service", "why": "Directory Service runs or connects Microsoft Active Directory, a directory for a company's employees and computers, not the players of an app." }
  ],
  "rule": "Customers signing in to your app is Cognito. Employees signing in to AWS is IAM Identity Center."
}
```

```exam-question
{
  "task": "2.3",
  "stem": "An application on Amazon EC2 connects to an Amazon RDS database with a user name and password. The security team requires that the password is not stored in the application's code and that it changes automatically every 30 days. Which AWS service meets these requirements?",
  "cues": ["not stored in the application's code", "changes automatically"],
  "options": [
    { "text": "AWS Systems Manager Parameter Store", "why": "Parameter Store can keep the password out of the code, encrypted as a SecureString, but it has no automatic rotation." },
    { "text": "An encrypted file in Amazon S3 that the application downloads at startup", "why": "The password leaves the code, but nothing changes it. Someone would have to update both the file and the database by hand every month." },
    { "text": "AWS Key Management Service (AWS KMS)", "why": "KMS creates and manages encryption keys. It encrypts secrets but does not store or rotate a database password." },
    { "text": "AWS Secrets Manager", "correct": true, "why": "Secrets Manager stores the credentials, hands them to the application at runtime, and rotates them on a schedule, changing the password in the database too." }
  ],
  "rule": "Database credentials plus automatic rotation is always Secrets Manager."
}
```

```exam-question
{
  "task": "2.3",
  "stem": "A company has 12 AWS accounts in AWS Organizations and manages its 800 employees in Okta. It wants employees to sign in once with their existing Okta credentials and reach only the AWS accounts they are assigned. What should the company do?",
  "cues": ["12 AWS accounts", "sign in once", "existing Okta credentials"],
  "options": [
    { "text": "Use IAM Identity Center with Okta as its identity source, and assign permission sets to employees in each account.", "correct": true, "why": "This is federation through Identity Center: Okta proves who the employee is, and the access portal opens each assigned account with temporary credentials." },
    { "text": "Create an IAM user for every employee in each of the 12 accounts, with MFA.", "why": "This creates thousands of new long-term identities and ignores the Okta logins the employees already have." },
    { "text": "Set up an Amazon Cognito user pool for the employees.", "why": "Cognito is built for the customers of an application. Workforce access to many AWS accounts is Identity Center's job." },
    { "text": "Deploy AD Connector from AWS Directory Service.", "why": "AD Connector links AWS to an existing Microsoft Active Directory. The employees here are in Okta, not Active Directory, and the need is sign-in across many accounts." }
  ],
  "rule": "Employees, many accounts, an existing identity provider: federate it through IAM Identity Center."
}
```
