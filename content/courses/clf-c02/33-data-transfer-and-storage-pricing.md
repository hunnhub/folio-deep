---
title: "Data transfer and storage pricing"
description: "Which data transfers on AWS are free and which cost money, why the way in is free and the way out is not, and what Amazon S3, EBS and EFS put on the bill."
section: "Billing, Pricing and Support"
order: 33
---

A bird club on the American east coast films eagle nests. Twelve cameras send video to AWS day and night, and anybody can watch the nests on the club's website. In April two chicks hatch, a newspaper writes about them, and people all over the country start watching. At the end of the month the bill is more than double the usual one.

The treasurer suspects the cameras, because they upload 8 TB of video a month. But the transfer line for their uploads says $0. The viewers cost about $800. Another $360 went to a NAT gateway, for video that never left AWS. And $40 was for the disk of a server that has been switched off since autumn.

None of this is a mistake. Each line follows a simple rule, and with those rules you can look at a drawing of any system and point to where it costs money.

> [!IDEA]
> Data coming into AWS from the internet is free. Data going out costs money, and so does data crossing to another Availability Zone or Region. For storage, EBS bills the size you reserve, while S3 and EFS bill what you keep in them.

## Which arrows cost money

Three things make up most of almost every AWS bill: **compute** (how long things run), **storage** (how much you keep) and **data transfer out** (how much leaves). Lesson 32 covered compute. The other two follow here, starting with the one that surprises people.

**Data transfer** is data moving from one place to another, counted by the gigabyte. Whether it costs anything depends on where the arrow starts and where it ends.

![A map of data transfers around one AWS Region, with free arrows in green and charged arrows in red. Free: from cameras on the internet into Amazon S3, between S3 and a server in the same Region, between two servers in one Availability Zone, and from S3 to CloudFront. Charged a little: between a server in zone A and a server in zone B, and from the Region to another Region. Charged most: from S3 to viewers on the internet, and from CloudFront to viewers.](/learn/clf-c02/33-data-transfer-map.svg)

Follow the club's video through the picture. The cameras send it in from the internet, and that is free, however much it is. It lands in S3. A server that cuts it into short clips reads it from there, and because the server and the bucket are in the same Region, this is free again. Then somebody opens the website and watches. Now the video leaves AWS for the internet, and that is the expensive arrow.

The arrows with a single dollar sign are charged too, only less. When data crosses from one Availability Zone to another, AWS charges a small amount at both ends: once for leaving the first zone and once for entering the second. When it goes to another Region, only the sending Region charges.

| The arrow | Does it cost? | For 1 TB, about |
| --- | --- | --- |
| Internet into AWS | No | $0 |
| AWS out to the internet | Yes, the most | $90 |
| One Region to another | Yes, on the sending side | $20 to most Regions |
| One zone to another in the same Region | Yes, at both ends | $10 at each end |
| Inside one zone, over private addresses | No | $0 |
| Between EC2 and S3 in the same Region | No | $0 |
| S3 or EC2 to CloudFront | No | $0 |
| CloudFront to viewers in North America or Europe | Yes | $85, after a free first TB each month |

These are examples for US East (N. Virginia) at the time of writing. The exam won't ask for numbers, so learn the order: in is free, across costs a little, out costs the most.

Two details complete the picture. The first 100 GB that you send out to the internet each month are free, counted over all services and Regions together. And servers in one zone talk for free only over their **private** IP addresses. Over their public ones, AWS charges at both ends.

> [!WARNING]
> "Same Region" doesn't always mean free. Two EC2 instances in different zones pay for what they send each other. S3 is different: a bucket belongs to the whole Region, so instances in all of its zones read it without a transfer charge.

## Why it works this way, and what to do about it

AWS doesn't publish the reasoning behind each price, but a simple picture fits. Inside one zone, data travels a short way over AWS's own cables. Between zones and Regions it needs long lines. To reach a viewer's living room, it also has to pass through the networks of other companies. And the way in is free because AWS wants your data: whatever you upload will be stored and processed there.

For anyone designing a system, four habits follow.

| Habit | Why it saves | At the bird club |
| --- | --- | --- |
| Keep parts that talk a lot close together | No border to cross, nothing to pay | The cutting server is in the same Region as the bucket |
| Put Amazon CloudFront in front of what people watch or download | S3 to CloudFront is free, and in North America and Europe CloudFront's own price is a little lower | The viewers cost about $680 instead of $800, and the video starts faster |
| Reach S3 through a gateway endpoint, not through a NAT gateway | A NAT gateway charges for each gigabyte, the endpoint doesn't | The $360 line disappears |
| Choose the Region with care | Every Region has its own prices | It stays in N. Virginia. Sending data out from São Paulo costs about two thirds more |

The third habit needs a closer look. Reading from S3 in the same Region is free, so why did the club pay? Its cutting server sits in a private subnet and reached S3 through the NAT gateway from [lesson 24](/learn/clf-c02/24-vpc-and-network-security). A NAT gateway has its own fee for every gigabyte that passes through, wherever that gigabyte is going. For 8 TB, at about 4.5 cents per gigabyte, that makes $360.

A **gateway endpoint** is a private door from your VPC straight to S3 (it also works for DynamoDB). It costs nothing, neither by the hour nor by the gigabyte. The club adds one, the route table sends the S3 traffic through that door, and the server stays private.

> [!WARNING]
> Don't save on the wrong arrow. Running in two Availability Zones means paying a little for the traffic between them, and that is the price of surviving a failed zone. If a question asks for high availability, moving everything into one zone is wrong, even though it is cheaper.

## What storage bills for

That leaves the $40 for a server nobody uses. Its disk is an **EBS volume** of 500 GB with 150 GB of old files on it.

![The same 150 GB of files in two kinds of storage. In a 500 GB Amazon EBS volume of type gp3, 500 GB are billed: while its server runs, while its server is stopped, and while it is attached to nothing. In Amazon S3 or Amazon EFS, only the 150 GB that are stored are billed.](/learn/clf-c02/33-provisioned-or-stored.svg)

You choose the size of an EBS volume in advance, which AWS calls **provisioning**, and you pay for that size until you delete the volume. How much of it you use makes no difference, and neither does the server. [Lesson 18](/learn/clf-c02/18-ec2-fundamentals) showed that stopping an instance ends the charge for the instance, but its disk is still reserved for you. Even a volume attached to nothing costs the same.

Think of a rented garage. You pay for its size, whether there is a car in it or not. S3 and EFS work like a luggage counter instead: hand in three bags and pay for three, take one back and pay for two. You never pay for empty space, although that doesn't make them cheaper in every case: a gigabyte on EFS costs several times as much as one on EBS.

| Storage | What you pay for | Easy to forget |
| --- | --- | --- |
| **Amazon S3** | The amount stored, at the price of its storage class; requests; reading from the colder classes; data that leaves the Region | Old versions of files, and minimum storage times |
| **Amazon EBS** | The size you provision; extra speed, if you order it; snapshots | Volumes left behind by stopped or terminated instances |
| **Amazon EFS** | The amount stored, at the price of its storage class; the data you read and write | Its cheaper classes for files that are rarely opened |
| **Instance store** | Nothing extra, it is part of the instance price | The data is lost when the instance stops |

The extra speed on EBS is usually measured in **IOPS**, the number of reads and writes per second. The common volume type, gp3, includes 3,000 of them, and you pay more only if you order more.

A **snapshot** is billed as well, but only for the data in it. So when you want to keep the data and don't need the disk, take a snapshot and delete the volume. The club does that and pays about $7.50 a month for the 150 GB, instead of $40.

> [!NOTE]
> In November 2026 AWS added Adaptive Volumes (gp3a and io2a), EBS volumes that bill for the data stored. They are newer than the exam guide. For the exam, EBS means that you pay for what you provision.

## When the cheap class costs more

The treasurer now reads the S3 price list and has an idea. The raw video is deleted after a week anyway. Why not keep it in S3 Glacier Flexible Retrieval, for about a sixth of the price?

Two charges stand in the way, and [lesson 21](/learn/clf-c02/21-s3-and-storage-classes) named both. The first is the **minimum storage duration**. S3 Glacier Flexible Retrieval bills every object for at least 90 days, even if you delete it sooner. One terabyte that stays for a week costs about $5.40 in S3 Standard. In the Glacier class it is billed for the full 90 days, which makes about $10.80. The cheap class costs twice as much, and the server would have to wait for every restore.

The second is the **retrieval fee**, charged for every gigabyte you read from the colder classes. This is one terabyte for one month, storage and retrieval together:

| Storage class | Nobody reads it | All of it read once | All of it read every week |
| --- | --- | --- | --- |
| S3 Standard | $23 | $23 | $23 |
| S3 Standard-IA | $12.50 | $22.50 | $52.50 |
| S3 Glacier Instant Retrieval | $4 | $34 | $124 |

If nobody opens the data, the coldest class wins. If it is read once a month, Standard and Standard-IA cost nearly the same, which is why lesson 21 drew the line there. If it is read every week, Standard is by far the cheapest, although its storage price is the highest.

So the raw video stays in Standard. The clips from past years, which nobody opens and the club wants to keep for decades, belong in S3 Glacier Deep Archive.

> [!TIP]
> When a question asks for the most cost-effective storage class, check two facts before the price: how often the data is read, and how soon it is deleted.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "upload data from the internet to AWS" | No data transfer charge | A price per gigabyte for inbound data |
| "between instances in different Availability Zones" | Charged in both directions | "Free", which is true only inside one zone |
| "replicate to another Region" | The sending Region charges | "Free, because it stays inside AWS" |
| "private instances read from S3", "reduce NAT gateway costs" | Gateway endpoint for Amazon S3 | A second NAT gateway |
| "deliver content worldwide at lower data transfer cost" | Amazon CloudFront | Copies of the bucket in several Regions |
| "instances are stopped, but charges continue" | EBS volumes still exist | "Stopped instances are billed at a lower rate" |
| "pay only for the storage used" | Amazon S3 or Amazon EFS | Amazon EBS, billed by provisioned size |
| "read daily" or "deleted after a few days" | S3 Standard | A colder class, with its retrieval fee and minimum duration |

For a transfer question, draw the arrow in your head and look for the border it crosses.

```exam-question
{
  "task": "4.1",
  "stem": "A research team uploads 40 TB of images over the internet to an Amazon S3 bucket. Amazon EC2 instances in the same AWS Region read the images and write their results back to the bucket. A partner university then downloads 5 TB of results over the internet. Which of these steps causes a data transfer charge?",
  "cues": ["uploads 40 TB of images over the internet", "in the same AWS Region", "downloads 5 TB of results over the internet"],
  "options": [
    { "text": "The upload of the 40 TB to Amazon S3", "why": "It is by far the largest amount, but data coming in from the internet is free. The team pays for storing the images, not for sending them." },
    { "text": "The EC2 instances reading the images from Amazon S3", "why": "Bucket and instances are in the same Region, so this transfer is free, whichever Availability Zone the instances are in." },
    { "text": "The EC2 instances writing the results to Amazon S3", "why": "This is the same arrow in the other direction, and between EC2 and S3 in one Region both directions are free." },
    { "text": "The partner's download of the 5 TB of results", "correct": true, "why": "This data leaves AWS for the internet, the transfer that costs the most. Only the first 100 GB in a month are free." }
  ],
  "rule": "In from the internet: free. Between EC2 and S3 in one Region: free. Out to the internet: charged."
}
```

Storage questions often hide the answer in the word "provisioned".

```exam-question
{
  "task": "4.1",
  "stem": "A company creates a 1,000 GB General Purpose SSD (gp3) Amazon EBS volume for a new database. After the first month the database has filled 200 GB of it. What is the storage charge for the volume based on?",
  "cues": ["creates a 1,000 GB", "filled 200 GB of it"],
  "options": [
    { "text": "The 1,000 GB that the company provisioned", "correct": true, "why": "A gp3 volume is billed for its provisioned size from the moment it is created until it is deleted. The 800 GB of empty space are part of the bill." },
    { "text": "The 200 GB that the database has filled", "why": "This is how Amazon S3 or Amazon EFS would bill. On a gp3 volume the whole size is reserved, so all of it is charged." },
    { "text": "The number of hours in which the EC2 instance was running", "why": "Running hours decide the price of the instance. The volume is billed around the clock, even while the instance is stopped." },
    { "text": "The amount of data that the database read and wrote", "why": "Reads and writes inside the included speed cost nothing extra on gp3. The storage charge follows the size of the volume." }
  ],
  "rule": "EBS: pay for the size you provision. S3 and EFS: pay for the amount you store."
}
```

## Key takeaways

- Compute, storage and data transfer out are the three things that drive almost every AWS bill.
- Data from the internet into AWS is free, data out to the internet is charged, and data that crosses to another zone or Region costs a smaller amount.
- Traffic is free inside one Availability Zone over private addresses, between EC2 and S3 in the same Region, and from S3 or EC2 to CloudFront.
- A gateway endpoint reaches S3 from a private subnet without the fee per gigabyte that a NAT gateway charges.
- EBS bills the size you provision until you delete the volume, even if it is empty or its instance is stopped; S3 and EFS bill what is stored.
- A cold storage class can cost more than S3 Standard if the data is read often or deleted before the minimum storage duration has passed.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "4.1",
  "stem": "Amazon EC2 instances in a private subnet read several terabytes a day from an Amazon S3 bucket in the same AWS Region. The traffic goes through a NAT gateway, and the gateway's data processing charge has become the largest item on the bill. The company wants to remove this charge and keep the instances private. What should it do?",
  "cues": ["in the same AWS Region", "NAT gateway", "keep the instances private"],
  "options": [
    { "text": "Move the instances to a public subnet with an internet gateway", "why": "The NAT gateway charge would end, but the instances would then sit in a public subnet, and the company wants them to stay private." },
    { "text": "Create a gateway endpoint for Amazon S3 in the VPC", "correct": true, "why": "The S3 traffic then goes straight from the VPC to S3. A gateway endpoint has no hourly price and no price per gigabyte, and the subnet stays private." },
    { "text": "Add a second NAT gateway in another Availability Zone", "why": "The same terabytes would still be processed by NAT gateways at the same price per gigabyte, and there would be a second hourly charge." },
    { "text": "Copy the bucket to another AWS Region and read it from there", "why": "Reading from another Region adds a charge for data transfer between Regions, and the traffic would still pass through the NAT gateway." }
  ],
  "rule": "Private instances and S3 in the same Region: use a gateway endpoint, which is free, instead of a NAT gateway, which charges by the gigabyte."
}
```

```exam-question
{
  "task": "4.1",
  "stem": "A company exports its database to Amazon S3 every night. Each export must be available at once if it is needed, and is deleted after five days. The company wants the LOWEST total cost. Which storage class should it use?",
  "cues": ["available at once", "deleted after five days", "LOWEST total cost"],
  "options": [
    { "text": "S3 Glacier Instant Retrieval", "why": "Its price per gigabyte is much lower, but every export would be billed for at least 90 days. That is 18 times as long as it is kept, and it costs more in total." },
    { "text": "S3 Standard-IA", "why": "It has a minimum storage duration of 30 days, so an export that lives for five days would be billed for six times as long." },
    { "text": "S3 Standard", "correct": true, "why": "It has no minimum storage duration and no retrieval fee. The company pays for exactly the five days, which is cheaper than paying for 30 or 90 at a lower rate." },
    { "text": "S3 Glacier Deep Archive", "why": "It bills for at least 180 days, and a restore takes hours, so the export would not be available at once either." }
  ],
  "rule": "Data that is deleted after a few days belongs in S3 Standard, because the colder classes bill a minimum of 30, 90 or 180 days."
}
```

```exam-question
{
  "task": "4.1",
  "stem": "Two Amazon EC2 instances exchange large amounts of data all day. They are in the same AWS Region but in different Availability Zones. The finance team is surprised to find a data transfer charge for this traffic. What explains it?",
  "cues": ["same AWS Region but in different Availability Zones"],
  "options": [
    { "text": "All traffic inside a Region is charged, also within one Availability Zone.", "why": "Within one zone, traffic between instances over private addresses is free. Being in two different zones is what makes the difference here." },
    { "text": "The instances must be sending their data over the internet.", "why": "Nothing in the scenario says so, and it isn't needed to explain the charge. Traffic between zones is charged on AWS's own network too." },
    { "text": "AWS charges for all data that enters an EC2 instance, wherever it comes from.", "why": "Data that enters from the internet is free, for example. The charge comes from crossing between zones." },
    { "text": "Data that crosses between Availability Zones is charged, both when it leaves one zone and when it enters the other.", "correct": true, "why": "Each direction has a small price per gigabyte. With a lot of traffic between two zones, it adds up to a visible line on the bill." }
  ],
  "rule": "Between EC2 instances, traffic inside one zone is free over private addresses. Traffic between zones is charged in both directions."
}
```
