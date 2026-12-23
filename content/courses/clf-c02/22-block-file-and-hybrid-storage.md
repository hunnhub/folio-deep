---
title: "Block, file and hybrid storage"
description: "Amazon EBS and instance store, Amazon EFS and Amazon FSx, how AWS Storage Gateway links an office to the cloud, and what AWS Backup and AWS Elastic Disaster Recovery protect."
section: "Storage and Databases"
order: 22
---

An engineering office with ninety people is moving to AWS. In the server room stands a machine whose database writes to its own disk all day long. In the corridor hangs a cable to the shared drive, the famous "P drive", where everybody opens the same drawings. And in the basement a cupboard is full of backup tapes, which somebody labels by hand every Friday.

The first idea is to put everything into Amazon S3, because S3 is cheap and never loses anything. It fails on the first morning. The database can't change four bytes in the middle of an S3 object, and the drawing program looks for a drive letter, not for a bucket.

Each of these needs a different kind of storage, and AWS has one for each. The names are easy to mix up. The question behind them isn't: who has to reach the data, and how?

> [!IDEA]
> Block storage is a disk for one server (EBS, instance store). File storage is a shared folder for many servers (EFS, FSx). Object storage is S3. Storage Gateway lets an office keep working with files, disks or tapes while the data lives in AWS.

## Block storage: a disk for a server

**Block storage** gives a server a raw disk. The operating system formats it and can change any small piece at any time, which is what operating systems and databases do all day. On AWS there are two kinds, and they differ in what happens when the instance stops.

![Three kinds of storage and who reaches them. Block storage, Amazon EBS or an instance store, is a disk attached to one server. File storage, Amazon EFS or Amazon FSx, is a shared folder that many servers open at the same time. Object storage, Amazon S3, holds whole files that any program can fetch over the network by name.](/learn/clf-c02/22-three-kinds-of-storage.svg)

**Amazon Elastic Block Store (Amazon EBS)** provides **volumes**, network disks that you attach to an EC2 instance. A volume lives its own life: stop the instance, and the data is still there tomorrow. You can detach a volume from one instance and attach it to another, as long as both are in the volume's Availability Zone.

To copy a volume, you take a **snapshot**, a backup of the volume at one moment. The first snapshot copies everything, and each later one saves only what has changed. Snapshots are kept for the whole Region rather than in one zone, so you can create a new volume from one in any zone, or copy it to another Region.

An **instance store** is a disk inside the physical computer that your instance runs on. It is very fast, because nothing lies between the two, and it is **temporary**. A reboot is fine, but if the instance is stopped or terminated, or the disk fails, the data is gone.

| | Amazon EBS | Instance store |
| --- | --- | --- |
| Where the disk is | On the network, in the same Availability Zone | Inside the physical server |
| After a stop | Data stays | Data is lost |
| Backup | Snapshots | You copy the data elsewhere yourself |
| Good for | Operating systems, databases, anything to keep | Caches, buffers, scratch files that can be made again |

> [!NOTE]
> A volume normally keeps its data in one Availability Zone, and that is what the exam expects. AWS now also offers multi-AZ volumes, which keep a second copy in another zone.

The engineering office puts its database on an EBS volume and takes a snapshot every night. The temporary files its simulations produce can go to an instance store.

## File storage: one folder, many servers

An EBS volume belongs to one server. The P drive is opened by ninety people and several servers at once. That is **file storage**: a file system on the network with folders, file names and permissions, which many machines open together. Two services offer it, and the operating system usually decides between them.

**Amazon Elastic File System (Amazon EFS)** is a shared file system for **Linux**. It speaks NFS, the usual file sharing protocol there. You never choose a size: it grows when files are added, shrinks when they are deleted, and you pay for what is stored. A normal EFS file system keeps its data in several Availability Zones, so servers in all of them can work on the same files.

**Amazon FSx** runs well-known file systems for you, for programs that need exactly one of them:

- **FSx for Windows File Server**, for Windows applications and shared drives. It speaks SMB, the Windows protocol, and works with Microsoft Active Directory.
- **FSx for Lustre**, for very fast processing such as machine learning, video processing and scientific simulations.
- **FSx for NetApp ONTAP** and **FSx for OpenZFS**, for companies that already use those systems.

```concept-cards
{
  "title": "Disk, folder or bucket?",
  "cards": [
    {
      "tag": "Disk that stays",
      "name": "Amazon EBS",
      "body": "A network disk for an EC2 instance. It keeps its data when the instance stops, and snapshots back it up.",
      "cues": ["boot volume", "database on EC2", "persistent block storage"],
      "not": "Amazon EFS, unless many instances must share the files."
    },
    {
      "tag": "Disk that forgets",
      "name": "Instance store",
      "body": "A very fast disk inside the physical server. Its data is lost when the instance stops or terminates.",
      "cues": ["temporary", "cache or buffer", "scratch data", "highest disk speed"],
      "not": "Amazon EBS, if the data must survive a stop."
    },
    {
      "tag": "Shared, Linux",
      "name": "Amazon EFS",
      "body": "A shared file system that many Linux instances open at once, over several Availability Zones. It grows and shrinks by itself.",
      "cues": ["shared by many instances", "Linux", "NFS", "grows automatically"],
      "not": "FSx for Windows File Server, when the servers run Windows."
    },
    {
      "tag": "Shared, special",
      "name": "Amazon FSx",
      "body": "Managed file systems of well-known kinds: Windows File Server, Lustre, NetApp ONTAP and OpenZFS.",
      "cues": ["Windows", "SMB", "Active Directory", "Lustre"],
      "not": "Amazon EFS, which is for Linux."
    },
    {
      "tag": "Whole files by name",
      "name": "Amazon S3",
      "body": "Object storage for any number of files, reached over the network by their key. No disk, no drive letter.",
      "cues": ["images and videos", "data lake", "static website", "archive"],
      "not": "Block or file storage, when a program expects a disk or a shared folder."
    }
  ]
}
```

> [!TIP]
> Two words settle most file storage questions. "Linux" points to EFS and "Windows" points to FSx. If the scenario says Lustre or high performance computing, it is FSx too.

The engineering office works on Windows, so its P drive becomes FSx for Windows File Server. The drawing program still finds its drive letter and never learns that anything has moved.

## Storage Gateway: the office stays, the data moves

Not everybody can move at once. A branch office may have to keep its own servers for years, and still want the space and durability of AWS. **AWS Storage Gateway** is made for that. It is a piece of software, usually a virtual machine, that you run in your own building. To your programs it looks like a normal file server, disk or tape machine. Behind the scenes it stores the data in AWS.

The files people use most stay in a **cache** on the gateway, so they open at local speed. That is why the exam guide calls Storage Gateway a **cached file system**.

![AWS Storage Gateway sits in the office between local programs and AWS. The File Gateway offers a shared folder and stores the files as objects in Amazon S3. The Volume Gateway offers disks and keeps their data in AWS, with EBS snapshots. The Tape Gateway offers virtual tapes, stored in Amazon S3 and S3 Glacier. Recently used data stays in a cache in the office.](/learn/clf-c02/22-storage-gateway.svg)

There are three types to recognize, one for each thing it can pretend to be:

- **S3 File Gateway** is a shared folder. Each file becomes an object in an S3 bucket.
- **Volume Gateway** is a disk. Its data is stored in AWS, and you can take EBS snapshots of it.
- **Tape Gateway** is a tape library. The backup program writes to virtual tapes, which end up in S3 and the Glacier classes. This one empties the cupboard in the basement, and nobody has to change the backup program.

## Backup, and a plan for the worst day

By now the office has data in EBS, FSx, S3 and a database. Each has its own way to make backups, and one of them will be forgotten. **AWS Backup** puts them in one place. You write a **backup plan** that says how often to back up, how long to keep the copies and where, and you assign resources to it, for example everything with the tag `production`. It covers EBS, EFS, FSx, S3, RDS, DynamoDB and others, and it can copy backups to another Region or another account.

A backup brings your data back. It doesn't bring a whole company back in twenty minutes. **AWS Elastic Disaster Recovery** does something different: it continuously copies complete servers, from your own data center or from the cloud, into a low-cost waiting area in AWS. If the originals fail, you start the copies there within minutes.

| | AWS Backup | AWS Elastic Disaster Recovery |
| --- | --- | --- |
| Protects | Data in many AWS services | Whole servers and the applications on them |
| How | Copies on a schedule, kept as long as you say | Continuous copying, ready to start |
| You use it when | A file, a volume or a table must come back | The site itself has failed |
| Words to look for | "Centralize", "backup policy", "compliance" | "Minimize downtime", "recover in minutes" |

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "persistent block storage for an EC2 instance" | Amazon EBS | Instance store, which is also block storage but temporary |
| "temporary", "highest performance", "data can be lost" | Instance store | Amazon EBS |
| "shared file system", "many Linux instances" | Amazon EFS | Amazon EBS, a disk for one instance |
| "Windows file shares", "SMB", "Active Directory" | Amazon FSx for Windows File Server | Amazon EFS, which is for Linux |
| "high performance computing file system" | Amazon FSx for Lustre | Amazon EFS |
| "on-premises applications need cloud storage", "local cache" | AWS Storage Gateway | AWS Direct Connect, which is a line and stores nothing |
| "replace physical tapes" | Tape Gateway (AWS Storage Gateway) | S3 Glacier alone, which a tape program can't write to |
| "centrally manage and automate backups across services" | AWS Backup | EBS snapshots, which cover only volumes |

Count the servers first. One server that needs a disk and twenty that need a folder are different questions.

```exam-question
{
  "task": "3.6",
  "stem": "A publisher runs its website on twelve Linux Amazon EC2 instances in three Availability Zones. All of them must read and write the same set of article files at the same time, and the amount of data grows unpredictably. Which storage service fits BEST?",
  "cues": ["twelve Linux Amazon EC2 instances", "read and write the same set of article files", "grows unpredictably"],
  "options": [
    { "text": "Amazon EBS", "why": "A volume is a disk for one instance in one Availability Zone. Twelve instances in three zones can't share it as a common folder." },
    { "text": "Amazon EFS", "correct": true, "why": "EFS is a shared file system for Linux. Many instances in several zones open it together, and it grows and shrinks by itself." },
    { "text": "Instance store", "why": "Each instance would have its own temporary disk. The files would not be shared and would be lost when an instance stops." },
    { "text": "Amazon FSx for Windows File Server", "why": "This is a shared file system too, but it is made for Windows servers and the SMB protocol." }
  ],
  "rule": "One server, one disk: EBS. Many Linux servers, one folder: EFS. Many Windows servers, one folder: FSx for Windows File Server."
}
```

When a scenario has an office or data center in it, check whether the programs there have to stay.

```exam-question
{
  "task": "3.6",
  "stem": "An architecture firm keeps its applications in its own data center, but its file server is running out of space. The firm wants to store the files in Amazon S3, keep recently used files fast for the staff, and leave the applications unchanged. Which AWS service should it use?",
  "cues": ["in its own data center", "recently used files fast", "leave the applications unchanged"],
  "options": [
    { "text": "AWS Storage Gateway", "correct": true, "why": "A File Gateway appears as an ordinary shared folder, stores the files in S3 and keeps recently used ones in a local cache." },
    { "text": "AWS Backup", "why": "AWS Backup makes and manages copies of data. It doesn't give the staff a file share to work on." },
    { "text": "Amazon EBS", "why": "EBS volumes attach to EC2 instances in AWS. A server in the firm's data center can't use one as its disk." },
    { "text": "AWS Direct Connect", "why": "Direct Connect is a private line to AWS. It moves data but doesn't store any, and it doesn't offer a file share." }
  ],
  "rule": "Programs stay on premises, data goes to AWS, recent files stay in a local cache: AWS Storage Gateway."
}
```

## Key takeaways

- EBS is a persistent disk for an EC2 instance. It stays in one Availability Zone unless you choose otherwise, and snapshots back it up for the whole Region.
- An instance store is a fast disk inside the physical server, and its data is lost when the instance stops.
- EFS is a shared file system for Linux that grows by itself; FSx offers file systems for Windows, Lustre, NetApp ONTAP and OpenZFS.
- Storage Gateway lets on-premises programs use AWS storage as a folder, a disk or a tape library, with recent data cached locally.
- AWS Backup manages backups of many services from one place; AWS Elastic Disaster Recovery keeps whole servers ready to start in AWS.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.6",
  "stem": "A program on an Amazon EC2 instance needs the fastest possible disk for temporary files while it sorts data. If the files are lost, the program simply starts again. Which storage option is the BEST fit?",
  "cues": ["fastest possible disk", "temporary files"],
  "options": [
    { "text": "Amazon S3", "why": "S3 is reached over the network and stores whole objects. It is not a disk for sorting data piece by piece." },
    { "text": "Amazon EFS", "why": "EFS is a shared file system. Nothing here is shared, and a network folder is slower than a disk inside the server." },
    { "text": "An Amazon EC2 instance store", "correct": true, "why": "The disk is inside the physical server, which makes it very fast. Its data doesn't survive a stop, and here that does no harm." },
    { "text": "AWS Storage Gateway", "why": "Storage Gateway gives programs in your own building access to AWS storage. This program already runs in AWS." }
  ],
  "rule": "Temporary data plus the highest disk speed: instance store. Data that must stay: Amazon EBS."
}
```

```exam-question
{
  "task": "3.6",
  "stem": "A company has an Amazon EBS volume in one Availability Zone and wants to use a copy of its data on an EC2 instance in a different Availability Zone of the same Region. What should it do?",
  "cues": ["different Availability Zone of the same Region"],
  "options": [
    { "text": "Attach the volume to the instance in the other zone", "why": "A volume can only be attached to an instance in its own Availability Zone." },
    { "text": "Turn the volume into an instance store", "why": "An instance store is part of a physical server. A volume can't be turned into one." },
    { "text": "Move the volume into an S3 Glacier storage class", "why": "Volumes don't have S3 storage classes. Those belong to objects in S3." },
    { "text": "Take a snapshot and create a new volume from it in the other zone", "correct": true, "why": "Snapshots are kept for the whole Region, so a new volume can be created from one in any of its Availability Zones." }
  ],
  "rule": "To move EBS data to another zone or Region, go through a snapshot."
}
```

```exam-question
{
  "task": "3.6",
  "stem": "An auditor finds that a company backs up its Amazon EBS volumes, Amazon RDS databases and Amazon EFS file systems with three different scripts, and that one of them stopped working months ago. The company wants one place to schedule, keep and monitor all of these backups. Which service should it use?",
  "cues": ["one place to schedule, keep and monitor all of these backups"],
  "options": [
    { "text": "AWS Backup", "correct": true, "why": "It manages backups of many AWS services from one place. A backup plan sets the schedule and how long copies are kept." },
    { "text": "AWS Elastic Disaster Recovery", "why": "It copies whole servers so that they can be started after a failure. It doesn't manage scheduled backups of databases and file systems." },
    { "text": "Amazon S3 Lifecycle policies", "why": "Lifecycle rules move or delete objects in S3. They don't back up volumes, databases or file systems." },
    { "text": "AWS Storage Gateway", "why": "It connects on-premises programs to AWS storage. The company's resources are already in AWS." }
  ],
  "rule": "One plan for the backups of many AWS services: AWS Backup."
}
```
