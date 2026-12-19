---
title: "Encryption, keys and certificates"
description: "Why encryption makes stolen data useless, encryption at rest and in transit, and the services behind them: AWS KMS for keys, AWS CloudHSM for dedicated hardware, and ACM for TLS certificates."
section: "Security and Compliance"
order: 13
---

A physiotherapy chain runs its booking app on AWS: a website, a database of patients and appointments, and an S3 bucket of scanned referral letters. Its security lead keeps two nightmares on a sticky note. In the first, a backup of the patient database ends up somewhere it shouldn't. In the second, a patient books an appointment over a café's Wi-Fi while someone at the next table records every packet on the network.

In both nightmares the attacker walks away with bytes. Whether those bytes become a headline depends on one question: were they encrypted, and does the attacker also have the key? **Encryption** turns readable data (plaintext) into scrambled data (ciphertext) that only someone holding the right **key** can turn back. A stolen copy of encrypted data, without its key, is noise.

> [!IDEA]
> Encryption makes stolen data useless without the key, so you encrypt data at rest and in transit, then guard the keys: AWS KMS manages them, AWS CloudHSM keeps them in hardware only you control, and AWS Certificate Manager supplies the certificates that encrypt traffic.

## At rest and in transit

At any moment, data is either sitting somewhere or moving somewhere, and the exam asks you to tell the two apart. Data **at rest** is stored: on the disk of a server, as an object in Amazon S3, in a database, in a backup. Data **in transit** is moving over a network: from a browser to your website, from your app to its database, from one AWS service to another.

You already use encryption in transit every day: it is HTTPS. **TLS** (Transport Layer Security) encrypts the connection between two machines, and the padlock in the browser means it is on. The exam often writes "SSL/TLS", because SSL was the older name for it. For the browser to trust that it is talking to your site and not to someone in between, your server presents a **certificate**: a file, signed by a certificate authority the browser already trusts, that ties your domain name to the key that sets up the encrypted connection.

Here is the booking app with both kinds of protection turned on.

![One request through the booking app, in two bands. In transit, at the top: the browser connects over HTTPS (TLS) to a load balancer that presents an ACM certificate, and the load balancer connects to the app on Amazon EC2 over TLS, so the network carries only ciphertext. At rest, at the bottom: the app saves data to an EBS volume, an RDS database and an S3 bucket, and each store is encrypted with a key from AWS KMS. A note says that bytes stolen from the wire or from storage are useless without the key.](/learn/clf-c02/13-at-rest-and-in-transit.svg)

Read the top band first. The patient's browser connects over HTTPS to a load balancer, the front door that [lesson 03](/learn/clf-c02/03-availability-elasticity-agility) put in front of a group of servers. The load balancer presents the site's certificate, which comes from AWS Certificate Manager, and it can open a second TLS connection to the app behind it. The eavesdropper in the café records only ciphertext.

Then the bottom band. When the app saves a booking, data lands in three places: the server's own disk (an Amazon EBS volume, lesson 22), the Amazon RDS database, and the S3 bucket. Each one encrypts what it writes with a key held by AWS KMS, and an encrypted RDS database encrypts its backups and snapshots too, so the stray backup from the first nightmare is ciphertext as well.

Each band needs its own protection: TLS covers data only while it travels, and encryption at rest only where it is stored. A requirement that says "at rest and in transit" needs both.

## AWS KMS: the keys are the real secret

Encryption moves the problem rather than removing it. Once data is ciphertext, everything depends on the key: whoever holds it can read everything, and if it is lost, nobody can, you included. Keeping the key in a file on the same server as the data is like taping the house key to the front door.

**AWS Key Management Service (AWS KMS)** is AWS's service for creating and controlling encryption keys. Three things make it the usual answer:

- Keys stay inside. KMS keys are created and used inside **hardware security modules (HSMs)**, tamper-resistant devices built to store keys and run cryptography, validated to FIPS 140-3 Security Level 3, a US government standard for such devices. The keys never leave KMS unencrypted, and AWS designs KMS so that no one, AWS employees included, can retrieve a plaintext key. To use a key, you or a service acting for you ask KMS to do the work.
- It is built into the services. AWS describes KMS as integrated with most other AWS services. S3, EBS, RDS and DynamoDB encrypt with a KMS key you pick in their settings, with no encryption code of your own.
- Every use is controlled and recorded. Each KMS key has a key policy: a resource-based policy, the kind [lesson 11](/learn/clf-c02/11-iam-essentials) taught, attached to the key and saying who may use and manage it. IAM policies can grant access to a key only when its key policy allows that. And every call to KMS, including the calls services make on your behalf, is recorded by AWS CloudTrail, the service that logs who did what in your account (lesson 15).

A key that never leaves KMS still protects a 5 GB file, through **envelope encryption**: KMS gives the service a fresh data key to encrypt the file with, and that data key is stored beside the file, encrypted under the KMS key.

KMS keys come in three kinds, and they differ in who controls them:

| Kind of key | Who creates and manages it | What you can do with it | Cost, at the time of writing |
| --- | --- | --- | --- |
| AWS owned key | An AWS service, in an account of its own | Nothing: you can't see it, audit it or change it | Free |
| AWS managed key | An AWS service, in your account, named like `aws/ebs`; KMS rotates it every year | View it and audit its use, but not change its policy or rotation, or delete it | No monthly fee; some use is charged |
| Customer managed key | You | Everything: write the key policy, turn on automatic rotation, disable it, schedule its deletion | About 1 USD a month per key, plus requests |

The exam's version is simpler. An AWS owned or AWS managed key is encryption without the work. A **customer managed key** is encryption with control: when a question says the company must decide who can use the key, rotate it on its own schedule or switch it off, the answer is a customer managed key in KMS.

The last choice is who does the encrypting. Everything so far is **server-side encryption**: your app sends plaintext over TLS, and the service encrypts it before writing it to disk and decrypts it for callers allowed to read it. **Client-side encryption** means your application encrypts the data before it leaves, so AWS only ever receives ciphertext; you then manage the process, the keys and the tools yourself. Server-side is the everyday choice. Client-side is for data a company wants unreadable even to the service that stores it.

Many services now encrypt at rest without being asked, but not all of them, and choosing the encryption stays the customer's job, as [lesson 10](/learn/clf-c02/10-shared-responsibility) showed:

| Service | Encrypted at rest by default? | What stays your choice |
| --- | --- | --- |
| Amazon S3 | Yes: every new object since January 5, 2023, with keys S3 manages for you (SSE-S3) | A KMS key (SSE-KMS), for control and a record of key use |
| Amazon DynamoDB | Yes, always, with an AWS owned key | An AWS managed or customer managed key instead |
| Amazon EBS | Only after you turn on encryption by default, a setting per Region | Turning it on, and which KMS key: `aws/ebs` or your own |
| Amazon RDS | Only if you choose encryption when you create the database | Choosing it at creation; an unencrypted database needs an encrypted copy |

## AWS CloudHSM: a key vault of your own

KMS is one service that AWS runs for all its customers, which suits most companies. Some cannot accept that: a bank's regulator or a payment network's rules may require keys to live in a hardware security module that the company alone controls, with no other customer on the device.

**AWS CloudHSM** gives you dedicated HSMs in the AWS Cloud. Each HSM is single-tenant, and it appears as a network resource inside your own VPC, the private network inside AWS that [lesson 02](/learn/clf-c02/02-service-and-deployment-models) introduced. You create the users on the HSM and the keys in it, outside IAM. AWS provisions the hardware, manages its firmware and takes encrypted backups, but AWS states that no AWS personnel have access to your keys, and that it has no way to recover them if you lose your credentials.

![AWS KMS and AWS CloudHSM side by side. Left, AWS KMS, a managed key service: one HSM fleet run by AWS holds the keys of many customers, yours among them; it is shared, you manage keys and key policies, AWS runs the HSMs and their uptime, it works with S3, EBS, RDS and more, and it bills per key and per request. Right, AWS CloudHSM: two HSMs inside your VPC, in two zones, holding only your keys; it is single-tenant and dedicated, you manage the HSM users and keys, AWS runs the hardware and backups, it works with your own apps, and it bills per HSM per hour. At the bottom: both keep keys in HSMs validated at FIPS Level 3, so tell them apart by tenancy and by who manages the HSM.](/learn/clf-c02/13-kms-vs-cloudhsm.svg)

On the left, AWS runs everything except your keys and their policies, and S3, EBS and RDS use those keys straight from their settings. On the right the hardware is yours alone, and control comes with work: you manage the HSM's users and keys, and you add HSMs in more than one Availability Zone so that one failure doesn't take your keys offline. Applications reach the HSM through standard interfaces such as PKCS #11, the same ones an on-premises HSM offers, so applications moving from a data center need few changes. KMS bills per key and per request, CloudHSM an hourly fee for each HSM.

So the rule is KMS, unless the scenario demands dedicated hardware: "dedicated", "single-tenant" and "the company manages the HSM" point to CloudHSM, and every other key requirement points to KMS, which does the same job with far less to run.

> [!WARNING]
> Older prep material separates the two by a number, KMS at FIPS 140-2 Level 2 and CloudHSM at Level 3, and it is out of date. AWS's pages now give the KMS HSMs FIPS 140-3 Security Level 3, and CloudHSM's HSMs FIPS 140-2 or 140-3 Level 3, depending on the HSM type. A level alone no longer tells them apart; tenancy does. If an older question offers "FIPS 140-2 Level 3" as its only clue, it was written with CloudHSM in mind.

## AWS Certificate Manager: the padlock that renews itself

Back to the café. The patient's connection is safe only while the site presents a valid certificate, and certificates expire. Anyone who has run a website remembers a morning when the certificate lapsed and every browser showed a full-page warning.

**AWS Certificate Manager (ACM)** creates, stores and renews SSL/TLS certificates for your AWS websites and applications. Three things about it are tested:

- Public certificates are free: they come at no additional charge, and you pay only for the resources that run your site.
- It installs them for you. ACM is integrated with Elastic Load Balancing, Amazon CloudFront, Amazon API Gateway and other services: you pick the certificate in their settings, and ACM puts it in place. ACM can now also issue public certificates that you export to servers you run yourself.
- It renews them for you. ACM automatically renews the certificates it issues when you validate the domain through DNS (with email validation it sends reminders instead), and the renewed certificate stays in place on the services that use it. A certificate you import from another certificate authority is not renewed by ACM: that stays your job.

AWS's own Secrets Manager guide sorts secrets this way; learn the table as one picture:

| The secret | Where it belongs | Lesson |
| --- | --- | --- |
| Keys that encrypt your data | AWS KMS | 13 |
| Keys that must sit in single-tenant HSMs you control | AWS CloudHSM | 13 |
| TLS certificates for HTTPS | AWS Certificate Manager | 13 |
| Database passwords, API keys and tokens, rotated automatically | AWS Secrets Manager | 12 |
| Access for an application running on AWS | An IAM role, never a stored access key | 11 |

The fourth row is the trap. A database password is a secret but not an encryption key, so it doesn't go in KMS: AWS Secrets Manager stores it, hands it to your application at run time, and can change it on a schedule (lesson 12). The two are easy to confuse because Secrets Manager encrypts every secret with a KMS key.

## How the exam asks it

Most questions here describe a requirement and ask which encryption or service meets it. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "stored data", "on disk", "database storage", "backups" | Encryption at rest | TLS, which covers only the network |
| "data moving between", "over the internet", "HTTPS", "public Wi-Fi" | Encryption in transit, with TLS | Encrypting the database |
| "create and manage encryption keys", "integrated with S3 and EBS", "audit key usage" | AWS KMS | CloudHSM, which adds hardware to run |
| "control the key policy", "rotate on its own schedule", "disable the key" | A customer managed key in KMS | An AWS managed key, which you can view but not change |
| "dedicated HSM", "single-tenant", "the company manages the HSM" | AWS CloudHSM | KMS, a shared managed service |
| "SSL/TLS certificate", "HTTPS on a load balancer", "renew automatically" | AWS Certificate Manager | KMS, which manages keys, not certificates |
| "store a database password", "rotate API keys" | AWS Secrets Manager (lesson 12) | KMS, which holds encryption keys, not passwords |
| "AWS never receives the data unencrypted" | Client-side encryption | Server-side encryption, which starts from plaintext |
| "who is responsible for encrypting" | The customer | AWS, because the encryption features are AWS's |

Here is the classic version. Three options are real security services; only one is dedicated hardware.

```exam-question
{
  "task": "2.2",
  "stem": "A bank is moving a payments application to AWS. Its regulator requires the encryption keys to be generated and stored in hardware security modules that are dedicated to the bank, with no other customer on the device, and administered by the bank's own security team. Which AWS service meets this requirement?",
  "cues": ["dedicated to the bank", "no other customer on the device"],
  "options": [
    { "text": "AWS Key Management Service (AWS KMS) with customer managed keys", "why": "Tempting, because customer managed keys give the bank control of the key policy. But KMS runs on HSMs that AWS operates for all its customers, so the device is not dedicated to the bank." },
    { "text": "AWS CloudHSM", "correct": true, "why": "CloudHSM gives the bank single-tenant HSMs in its own VPC. The bank's team creates the HSM users and the keys, and no AWS personnel can access them." },
    { "text": "AWS Certificate Manager (ACM)", "why": "ACM provides and renews TLS certificates for encryption in transit. It is not a place to generate and hold the bank's encryption keys." },
    { "text": "AWS Secrets Manager", "why": "Secrets Manager stores secrets such as database passwords and API keys. It encrypts them with KMS keys itself and offers no dedicated hardware." }
  ],
  "rule": "Dedicated, single-tenant HSMs that the customer administers are CloudHSM. Every other key requirement is KMS."
}
```

Requirements often name both kinds of encryption at once, and the question comes as multiple response: one option for each.

```exam-question
{
  "task": "2.2",
  "stem": "A company is launching an online store on Amazon EC2 instances behind an Application Load Balancer. Orders will be kept in a new Amazon RDS database. A security policy requires customer data to be encrypted in transit between shoppers' browsers and the store, and at rest in the database. Which actions meet the policy?",
  "cues": ["in transit between shoppers' browsers and the store", "at rest in the database"],
  "options": [
    { "text": "Request a public certificate in AWS Certificate Manager and use it for HTTPS on the load balancer.", "correct": true, "why": "This turns on TLS between the browsers and the load balancer, which is encryption in transit. ACM provides the certificate at no additional charge and renews it." },
    { "text": "Store the database's master password in AWS Secrets Manager.", "why": "A good practice, but it protects the password, not the orders. Nothing in the database or on the network becomes encrypted." },
    { "text": "Move the company's keys into AWS CloudHSM so that all data is encrypted automatically.", "why": "CloudHSM holds keys; it encrypts nothing on its own. Nothing in the policy asks for dedicated hardware either." },
    { "text": "Create the RDS database with encryption turned on, using a key from AWS KMS.", "correct": true, "why": "RDS encryption protects the database storage, its backups and its snapshots at rest with a KMS key. It is chosen when the database is created." },
    { "text": "Turn on AWS Shield for the load balancer.", "why": "Shield protects against distributed denial of service attacks (lesson 14). It encrypts no data, at rest or in transit." }
  ],
  "rule": "In transit means TLS, with a certificate from ACM. At rest means the storage encrypts with a KMS key. A policy that names both needs both."
}
```

## Key takeaways

- Encryption makes stolen or exposed data useless without its key: encryption at rest protects data where it is stored, and encryption in transit, with TLS, protects it while it moves over a network.
- AWS KMS creates and controls encryption keys in FIPS-validated HSMs, is built into services such as S3, EBS and RDS, controls each key with a key policy and IAM, and records every call in AWS CloudTrail.
- AWS owned and AWS managed keys give encryption without the work; a customer managed key gives you control of its policy, rotation and deletion.
- AWS CloudHSM gives you dedicated, single-tenant HSMs in your own VPC, where you manage the users and keys; choose it only when a requirement demands dedicated hardware.
- AWS Certificate Manager provides public SSL/TLS certificates at no additional charge, installs them on services such as Elastic Load Balancing and CloudFront, and renews the ones it issued automatically.
- Passwords and API keys belong in AWS Secrets Manager, not KMS, and deciding what to encrypt, and how, is always the customer's responsibility.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.2",
  "stem": "A company stores sensitive reports in Amazon S3. Its security team must decide which roles can use the encryption key, turn on automatic key rotation, and be able to disable the key at once if it suspects a breach. The team wants the LEAST operational overhead. What should it use?",
  "cues": ["decide which roles can use the encryption key", "disable the key", "LEAST operational overhead"],
  "options": [
    { "text": "The default S3 encryption, with keys that S3 manages (SSE-S3)", "why": "The objects are encrypted, but S3 manages those keys. The team gets no key policy to write and no key it can disable." },
    { "text": "The AWS managed key for S3 in AWS KMS", "why": "The team could view this key and audit its use, but it cannot change the key policy or the rotation, or disable the key." },
    { "text": "A cluster of HSMs in AWS CloudHSM", "why": "It would give control, but the team would run the HSMs, their users and their availability. That is far more work than the requirement needs." },
    { "text": "A customer managed key in AWS KMS, set as the bucket's default encryption", "correct": true, "why": "The team writes the key policy, can turn on automatic rotation and can disable the key, while KMS runs everything underneath." }
  ],
  "rule": "Control over who uses a key, its rotation and its life is a customer managed key in KMS. CloudHSM only when dedicated hardware is required."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "A news site is served through Amazon CloudFront. Last year its TLS certificate expired over a weekend, and readers saw browser warnings until Monday. The company wants certificates for its domain to be provided and renewed automatically, without paying for the certificates themselves. Which AWS service should it use?",
  "cues": ["TLS certificate expired", "renewed automatically", "without paying for the certificates"],
  "options": [
    { "text": "AWS Key Management Service (AWS KMS)", "why": "KMS creates and controls the keys that encrypt data. It does not issue or renew the certificates that browsers check." },
    { "text": "AWS Certificate Manager (ACM)", "correct": true, "why": "ACM issues public certificates at no additional charge, puts them in place on CloudFront, and renews the certificates it issued automatically." },
    { "text": "AWS Secrets Manager", "why": "Secrets Manager stores and rotates secrets such as passwords and API keys. It does not issue certificates or install them on CloudFront." },
    { "text": "AWS CloudHSM", "why": "CloudHSM provides dedicated HSMs for keys you manage yourself. It issues no public certificates and renews nothing for you." }
  ],
  "rule": "A TLS certificate, HTTPS, or automatic certificate renewal points to ACM."
}
```

```exam-question
{
  "task": "2.2",
  "stem": "A research lab will store genome files in Amazon S3. Its funding agreement requires that the data never reach AWS in readable form, not even for the moment it takes S3 to write it to disk. What should the lab do?",
  "cues": ["never reach AWS in readable form"],
  "options": [
    { "text": "Rely on the default S3 encryption, which encrypts every new object.", "why": "That is server-side encryption: S3 receives the readable data and encrypts it before writing it to disk." },
    { "text": "Upload the files over HTTPS.", "why": "TLS protects the files on the network, but the connection is decrypted when it reaches S3, so S3 receives readable data." },
    { "text": "Encrypt the files in the lab's own application before uploading them.", "correct": true, "why": "This is client-side encryption. S3 only ever receives ciphertext, and the lab manages the encryption process and the keys itself." },
    { "text": "Set a customer managed KMS key as the bucket's default encryption.", "why": "This changes which key S3 uses, but it is still server-side encryption: S3 receives the readable data first." }
  ],
  "rule": "If the service must never see readable data, the answer is client-side encryption. Server-side encryption, with any key, starts from plaintext."
}
```
