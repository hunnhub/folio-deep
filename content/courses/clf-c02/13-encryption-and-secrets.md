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
