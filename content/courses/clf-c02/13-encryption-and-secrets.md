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
