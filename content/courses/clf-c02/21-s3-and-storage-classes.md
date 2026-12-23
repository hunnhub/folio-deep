---
title: "Amazon S3 and its storage classes"
description: "How Amazon S3 stores objects in buckets, why durability and availability are different promises, how to pick a storage class from how often data is read, and how lifecycle rules and versioning work."
section: "Storage and Databases"
order: 21
---

A wedding photographer comes home every weekend with 200 GB of new pictures. For a month they are opened every day: sorted, edited, sent to the couple. Over the next year somebody asks for them now and then, when a grandmother wants a print. After that nearly nobody does. But once, six years later, a client's house burned down, and those old files were the only copies left.

So nothing may ever be deleted, and nothing may ever be lost. Yet it makes little sense to pay the same for a picture that is opened daily and one that is opened once in ten years. The external disks on the shelf are full, and two of them have started to click.

Amazon S3 solves both halves of this. It keeps files with almost no chance of losing one, and it sells the same storage at very different prices, depending on how often you need the file and how long you can wait for it. Those price levels are called storage classes, and they are among the most reliable points on this exam.

> [!IDEA]
> S3 keeps files as objects in buckets, and every object has a storage class. To pick the class, ask how often the object will be read, how fast you need it back, and whether you could make it again.

## Objects in buckets

**Amazon Simple Storage Service (Amazon S3)** is **object storage**. You hand it a whole file, it gives the file back when you ask, and there is no disk to size or format. [Lesson 09](/learn/clf-c02/09-ways-to-use-aws) already created a bucket with one command. Here is what is inside.

![An S3 bucket named wedding-photos in one AWS Region. It holds objects. One object is opened up to show its three parts: the key 2026/miller/0412.jpg, which is its full name, the data, which is the picture itself, and the metadata, such as its type and date. Below, S3 keeps the object in at least three Availability Zones.](/learn/clf-c02/21-buckets-and-objects.svg)

- A **bucket** is a container for objects. You create it in one Region, and the data stays in that Region unless you copy or move it.
- An **object** is one file together with **metadata**, a few facts about it such as its type. A bucket holds as many objects as you like, and one object can be up to 50 TB. (It was 5 TB for years, and older material still says so.)
- The **key** is the object's full name, such as `2026/miller/0412.jpg`. It looks like folders, but it is one long name.

A new bucket is private: nobody outside your account can read it until you allow it. The public buckets in the news, like the one in [lesson 10](/learn/clf-c02/10-shared-responsibility), were opened by the people who owned them.

Object storage suits data that is written once and read many times: photos and videos, backups, logs, documents, and the **data lakes** that companies collect for analysis. It can also host a **static website**, one whose pages are the same for every visitor. A website that calculates something on a server for each visitor needs compute as well. And S3 isn't a disk for an operating system or a database, because those change small pieces of data all the time. Block storage does that, in lesson 22.

## Durable is not the same as available

S3 makes two promises that sound alike, and the exam likes to swap them.

**Durability** asks: will my file still exist? S3 is designed for 99.999999999%, called **eleven nines**, in a year. Work it out for ten million objects, and you would expect to lose one about every 10,000 years. S3 reaches this by keeping each object on several devices in at least three Availability Zones, and by checking and repairing the copies all the time.

**Availability** asks: can I get my file right now? S3 Standard is designed for 99.99%, which allows for a little under an hour in a year when a request might fail. The file isn't lost in that hour. You just have to ask again.

| | Durability | Availability |
| --- | --- | --- |
| The question | Will it still be there? | Can I reach it now? |
| When it fails | The data is gone for good | You wait and try again |
| S3 Standard | 99.999999999% | 99.99% |
| Across the storage classes | The same eleven nines | Differs, from 99.5% to 99.99% |

> [!WARNING]
> Eleven nines protects you from failing disks. It doesn't protect you from yourself: if you delete a file, S3 deletes it very reliably. That is what versioning is for, further down.

## Choosing a storage class

The photographer's pictures get colder with age: read daily, then rarely, then almost never. S3 has a class for each temperature, and one rule explains them all. **The less you pay to keep an object, the more it costs, or the longer it takes, to get it back.**

![Six S3 storage classes with the monthly price for one terabyte and the time to get an object back. S3 Standard 23 dollars, milliseconds. Standard-IA 12 dollars 50, milliseconds. One Zone-IA 10 dollars, milliseconds. Glacier Instant Retrieval 4 dollars, milliseconds. Glacier Flexible Retrieval 3 dollars 60, minutes to hours. Glacier Deep Archive about 1 dollar, 12 to 48 hours.](/learn/clf-c02/21-storage-class-prices.svg)

Those are the storage prices for one terabyte in the US East (N. Virginia) Region in December 2026. Never learn the numbers. Learn the order, and look at where "milliseconds" stops.

The colder classes also charge for each gigabyte you read back, and they bill for a minimum time: 30 days for the two IA classes, 90 days for Glacier Instant and Flexible Retrieval, and 180 days for Deep Archive. That is why Standard is the cheapest choice for files you open every day, although its storage price is the highest.

```concept-cards
{
  "title": "Which class, and when it wins",
  "cards": [
    {
      "tag": "Read often",
      "name": "S3 Standard",
      "body": "For data you read more than about once a month. No retrieval fee and no minimum time. New objects go here unless you say otherwise.",
      "cues": ["frequently accessed", "active website images", "content being worked on"],
      "not": "Intelligent-Tiering, when you already know the data stays busy."
    },
    {
      "tag": "Pattern unknown",
      "name": "S3 Intelligent-Tiering",
      "body": "Watches each object and moves it to a cheaper tier when nobody reads it, and back when somebody does. No retrieval fees, only a small monitoring fee per object.",
      "cues": ["unknown access pattern", "changing access pattern", "unpredictable"],
      "not": "A lifecycle rule, which needs a pattern that you know."
    },
    {
      "tag": "Rare but instant",
      "name": "S3 Standard-IA",
      "body": "IA means infrequent access. For data read about once a month that must be there in milliseconds. Kept in at least three Availability Zones.",
      "cues": ["infrequently accessed", "immediately when needed", "backups", "disaster recovery"],
      "not": "One Zone-IA, if this is the only copy."
    },
    {
      "tag": "Rare and replaceable",
      "name": "S3 One Zone-IA",
      "body": "Like Standard-IA, but in a single Availability Zone, so it is cheaper. If that zone is destroyed, the data is lost.",
      "cues": ["can be re-created", "secondary backup copy", "thumbnails", "infrequently accessed"],
      "not": "Standard-IA, unless the data can't be made again."
    },
    {
      "tag": "Archive, at once",
      "name": "S3 Glacier Instant Retrieval",
      "body": "For archives read about once a quarter that still have to open in milliseconds, such as medical images or news footage.",
      "cues": ["archive", "accessed once a quarter", "milliseconds"],
      "not": "Glacier Flexible Retrieval, which makes you wait."
    },
    {
      "tag": "Archive, can wait",
      "name": "S3 Glacier Flexible Retrieval",
      "body": "For archives read once or twice a year. You first restore the object, which takes from minutes to 12 hours.",
      "cues": ["archive", "minutes to hours", "once or twice a year"],
      "not": "Glacier Deep Archive, if half a day is too long."
    },
    {
      "tag": "Cheapest, slowest",
      "name": "S3 Glacier Deep Archive",
      "body": "The lowest price in S3, for records kept for years and hardly ever read. A restore takes up to 12 hours, or up to 48 at the cheapest setting.",
      "cues": ["lowest cost", "retain for 7 to 10 years", "regulatory archive", "retrieval within 12 hours"],
      "not": "Any other class, unless the scenario needs the data sooner."
    }
  ]
}
```

You can find any of them with three questions, in this order:

1. **Do you know how often it will be read?** If not, choose Intelligent-Tiering and stop here.
2. **Do you need it in milliseconds?** If you can wait, choose Flexible Retrieval for minutes to hours, or Deep Archive for the lowest price. If you can't, go by how often it is read: Standard, Standard-IA, then Glacier Instant Retrieval.
3. **Could you make it again?** Only a yes allows One Zone-IA.

For the photographer, that means this month's weddings in Standard, last year's in Standard-IA, and the old ones in Deep Archive, because a client whose house burned down can wait until tomorrow. The small preview pictures can be made again from the originals at any time, so they can go to One Zone-IA.

> [!NOTE]
> There is one more class, S3 Express One Zone. It keeps data in one Availability Zone for programs that need single-digit millisecond access, and it is faster than Standard rather than cheaper.

## Let S3 do the moving

The photographer won't move thousands of files by hand every month. A **lifecycle policy** is a set of rules on the bucket that does it. A rule can do two things: **transition** objects to a cheaper class after some days, and **expire** them, which means delete them. The wedding photos never expire, but the photographer's old invoices may, once the tax office no longer asks for them:

![A lifecycle rule as a timeline. On day 0 an invoice arrives in S3 Standard. After 30 days the rule moves it to S3 Standard-IA. After 365 days the rule moves it to S3 Glacier Deep Archive. After ten years a second kind of action, expiration, deletes it.](/learn/clf-c02/21-lifecycle-rule.svg)

Lifecycle rules work by age, so they fit data whose pattern you know, such as logs that nobody reads after a month. They also apply to the objects already in the bucket. They move objects only downwards, to colder classes. If you can't say when data cools, that is Intelligent-Tiering again.

**Versioning** is the other setting to know. It is off by default. Once it is on, S3 keeps every version of an object: overwrite a picture, and the old one is still there. Delete it, and S3 only puts a **delete marker** on top, which you can remove to get the picture back. It is the answer to "protect against accidental deletion or overwriting". Every version is stored in full and billed in full, so versioning often comes with a lifecycle rule that deletes old versions after a while.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "unknown or changing access patterns" | S3 Intelligent-Tiering | A lifecycle policy, which needs a known pattern |
| "infrequently accessed", "available immediately" | S3 Standard-IA | A Glacier class with a waiting time |
| "infrequently accessed", "can be re-created" | S3 One Zone-IA | S3 Standard-IA, which costs more |
| "archive", "milliseconds" | S3 Glacier Instant Retrieval | Glacier Flexible Retrieval, by habit |
| "lowest cost", "keep for years", "12 hours is acceptable" | S3 Glacier Deep Archive | Glacier Flexible Retrieval |
| "automatically move or delete objects after a number of days" | S3 Lifecycle policy | Versioning |
| "recover from accidental deletion or overwriting" | S3 Versioning | Durability, which only covers hardware failures |
| "static website" with no servers | Amazon S3 | Amazon EC2 |

Read storage questions for three facts: how often, how fast, how replaceable.

```exam-question
{
  "task": "3.6",
  "stem": "A hospital must keep patient scans for ten years. Scans older than a year are opened only a few times a year, but when a doctor does open one, it must appear immediately. Which S3 storage class meets these requirements at the LOWEST storage cost?",
  "cues": ["only a few times a year", "must appear immediately", "LOWEST storage cost"],
  "options": [
    { "text": "S3 Standard-IA", "why": "It would work, and scans would open at once. But for data read only a few times a year, Glacier Instant Retrieval stores it for about a third of the price." },
    { "text": "S3 Glacier Flexible Retrieval", "why": "The storage is cheap, but every scan would first have to be restored, which takes minutes to hours. The doctor can't wait." },
    { "text": "S3 Glacier Instant Retrieval", "correct": true, "why": "It is made for archives read about once a quarter that still need access in milliseconds, at a much lower storage price than Standard-IA." },
    { "text": "S3 Glacier Deep Archive", "why": "The cheapest of all, but a restore takes up to 12 hours or longer." }
  ],
  "rule": "Glacier doesn't always mean waiting: Glacier Instant Retrieval is an archive that opens in milliseconds."
}
```

The second question looks similar. One word in it changes the answer.

```exam-question
{
  "task": "3.6",
  "stem": "A startup stores files that its users upload. Some files are opened daily for months, others are never opened again, and the startup cannot predict which. It wants to reduce storage cost without retrieval fees and without analyzing usage itself. What should it use?",
  "cues": ["cannot predict which", "without retrieval fees"],
  "options": [
    { "text": "S3 Intelligent-Tiering", "correct": true, "why": "It watches each file and moves it between tiers as its use changes. It charges no retrieval fees, only a small monitoring fee per object." },
    { "text": "An S3 Lifecycle policy that moves files to S3 Standard-IA after 30 days", "why": "The rule goes by age alone, so it would also move files that are still opened daily, and each reading would then cost a retrieval fee." },
    { "text": "S3 One Zone-IA", "why": "These are users' own files, which can't be made again, and this class loses them if its Availability Zone is destroyed." },
    { "text": "S3 Standard for all files", "why": "Simple, but the startup would pay the full price for files that are never opened again." }
  ],
  "rule": "Pattern known: lifecycle policy. Pattern unknown or changing: Intelligent-Tiering."
}
```

## Key takeaways

- S3 stores objects (a file, its key and its metadata) in buckets; a bucket is created in one Region and is private until you open it.
- Durability means the data still exists, and S3 is designed for eleven nines. Availability means you can reach it now, and it differs between storage classes.
- The colder the class, the less you pay for storage and the more you pay, or wait, to read.
- Known access patterns call for a lifecycle policy, unknown or changing ones for S3 Intelligent-Tiering, and only data you can re-create belongs in One Zone-IA.
- Glacier Instant Retrieval opens in milliseconds, Flexible Retrieval in minutes to 12 hours, and Deep Archive has the lowest price and the longest wait.
- Versioning protects against accidental deletion and overwriting; lifecycle rules can remove old versions so that they don't pile up on the bill.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.6",
  "stem": "A bank must keep transaction records for ten years to satisfy a regulator. The records are almost never read, and the regulator accepts a delay of a full day if it asks for one. Which S3 storage class is the MOST cost-effective?",
  "cues": ["almost never read", "accepts a delay of a full day"],
  "options": [
    { "text": "S3 Standard-IA", "why": "It returns data in milliseconds, which nobody needs here, and its storage costs more than ten times as much as Deep Archive." },
    { "text": "S3 Glacier Flexible Retrieval", "why": "A good archive class, but it charges more than Deep Archive for faster restores that the bank doesn't need." },
    { "text": "S3 One Zone-IA", "why": "One Availability Zone is a risk for records that can't be re-created, and it also costs far more than an archive class." },
    { "text": "S3 Glacier Deep Archive", "correct": true, "why": "It has the lowest storage price in S3 and restores objects within 12 hours, well inside the day the regulator allows." }
  ],
  "rule": "Kept for years, hardly ever read, and half a day is acceptable: Glacier Deep Archive."
}
```

```exam-question
{
  "task": "3.6",
  "stem": "An employee overwrote an important contract in an Amazon S3 bucket with an empty file, and the original could not be recovered. Which S3 feature should the company turn on so that it can undo such a mistake in the future?",
  "cues": ["overwrote", "undo such a mistake"],
  "options": [
    { "text": "S3 Lifecycle policies", "why": "Lifecycle rules move or delete objects as they age. They don't keep the earlier contents of a file." },
    { "text": "S3 Versioning", "correct": true, "why": "With versioning on, overwriting creates a new version and keeps the old one, so the original contract can be restored." },
    { "text": "S3 Intelligent-Tiering", "why": "This is a storage class that saves money when access patterns change. It doesn't keep old contents." },
    { "text": "Nothing, because S3 is designed for eleven nines of durability", "why": "Durability protects against failing hardware. S3 did exactly what the employee asked: it stored the empty file." }
  ],
  "rule": "Accidental overwriting or deletion: S3 Versioning. Durability covers failing hardware, not mistakes."
}
```

```exam-question
{
  "task": "3.6",
  "stem": "A company writes application logs to an Amazon S3 bucket. Engineers read them often for 30 days. After that they are only kept for audits, and after one year they must be deleted. The company wants this to happen without anyone doing it by hand. What should it set up?",
  "cues": ["for 30 days", "after one year they must be deleted"],
  "options": [
    { "text": "An S3 Lifecycle policy with a transition action and an expiration action", "correct": true, "why": "The pattern is known. One action moves the logs to a cheaper class after 30 days, and the other deletes them after a year." },
    { "text": "S3 Versioning on the bucket", "why": "Versioning keeps more copies of the logs. It neither moves them to a cheaper class nor deletes them after a year." },
    { "text": "S3 Intelligent-Tiering as the only setting", "why": "It could lower the cost of logs nobody reads, but it never deletes anything, and the company already knows the pattern." },
    { "text": "A second bucket in S3 One Zone-IA", "why": "Someone would still have to copy the logs across and delete them later." }
  ],
  "rule": "Move after some days, delete after some more: that is an S3 Lifecycle policy."
}
```
