---
title: "Databases on AWS"
description: "When to run a database on EC2 and when to let AWS manage it, how Amazon RDS and Aurora stay available, which database fits which kind of data, and how DMS and SCT move one to AWS."
section: "Storage and Databases"
order: 23
---

A shop for concert tickets opens the sale for a famous band at ten in the morning. In the first minute, 200,000 people put tickets into a shopping cart. A few thousand of them pay, and each payment must mark exactly one seat as sold, never two. Everyone reloads the page that lists the free seats. In the background the shop suggests other concerts, "because fans of this band also went to see". And in the office somebody wants a report on five years of sales, today of all days.

For years the shop kept all of that in one database, and at 10:01 it stopped answering. That database isn't bad. It is being asked to do five different jobs at once, and each job would suit a different kind of database.

AWS offers a managed service for every one of them. The exam rarely asks how they work. It describes some data and asks where it belongs.

> [!IDEA]
> Choose the database by the shape of the data and how it is read: tables with relationships go to RDS or Aurora, simple lookups at huge scale to DynamoDB, connections to Neptune, and answers needed again and again to ElastiCache.

## First question: who runs it?

You can install any database on an EC2 instance. Then it is yours in every way: you patch the operating system and the database, take the backups, plan for failures and add capacity. [Lesson 18](/learn/clf-c02/18-ec2-fundamentals) gave the reasons to accept that work: you need access to the operating system, or a version or extension that no managed service supports.

In every other case a **managed database** is the better choice. AWS does the installing, patching, backing up and recovering, and you do the part that nobody else can: your data, how it is organized, and who may use it.

| | Your database on Amazon EC2 | A managed database |
| --- | --- | --- |
| Operating system and database patches | You | AWS |
| Backups | You set them up and check them | Built in; you choose how long to keep them |
| A standby in another Availability Zone | You build it | A setting, or built in |
| Access to the operating system | Yes | No |
| Choose it when | You need full control or something unusual | You want less work, which is nearly always |

## Relational databases: Amazon RDS and Aurora

A **relational database** keeps data in tables with rows and columns, and the tables refer to each other: this order belongs to that customer and contains these seats. You ask questions in the language SQL. It is strict, and that is its strength. A payment and the seat it buys are saved together or not at all, so no seat is sold twice.

**Amazon Relational Database Service (Amazon RDS)** runs the well-known ones for you: MySQL, PostgreSQL, MariaDB, Oracle, Microsoft SQL Server and IBM Db2. If a company uses one of these today, RDS is the same engine with the maintenance taken away.

**Amazon Aurora** is AWS's own relational database. It is built to be compatible with **MySQL and PostgreSQL**, so programs written for those can use it, and AWS measures several times their throughput on similar hardware. It keeps six copies of the data across three Availability Zones, and its storage grows by itself. Look for "MySQL or PostgreSQL compatible" together with "high performance".

RDS has two features that both create a second copy of the database. The exam likes to swap them.

![Two ways to add a second database in Amazon RDS. On the left, Multi-AZ: the application uses the primary database in zone A, every change is copied at once to a standby in zone B, and if the primary fails, RDS switches to the standby automatically. On the right, a read replica: writes go to the primary, changes are copied shortly afterwards to a replica, and reports and other reads use the replica.](/learn/clf-c02/23-multi-az-or-read-replica.svg)

- **Multi-AZ** is about **availability**. RDS keeps a standby in another Availability Zone and copies every change to it at the same moment. If the primary fails, RDS switches to the standby by itself. In the usual setup, the standby does nothing else.
- A **read replica** is about **speed**. It is a copy that answers read questions, so reports and busy pages stop slowing down the primary. It follows a little behind, and it can even be in another Region.

> [!TIP]
> Ask what the scenario is afraid of. If it is a failure, choose Multi-AZ. If it is too many readers, choose read replicas. A database that worries about both can have both.

## Databases made for one shape of data

Tables aren't the best shape for everything. A shopping cart is found by one customer number and needs no relationships at all. Databases that give up tables, and in return do one thing extremely well, are called **NoSQL**. AWS calls the whole collection purpose-built databases.

![Five shapes of data and the AWS database for each. Tables that refer to each other: Amazon RDS and Aurora. A key with its value: Amazon DynamoDB. A document with nested fields, like JSON: Amazon DocumentDB. Points joined by lines: Amazon Neptune. Hot data held in memory: Amazon ElastiCache.](/learn/clf-c02/23-shapes-of-data.svg)

**Amazon DynamoDB** is the one to know best. It is a **serverless** NoSQL database for key-value and document data: you give it a key, and it gives you the item. There are no servers to choose or patch, and it answers in single-digit milliseconds whether ten people use it or ten million. That is exactly what 200,000 shopping carts need at one minute past ten.

**Amazon ElastiCache** keeps data **in memory**, which is far faster than any disk. It usually sits in front of another database as a **cache**. The list of free seats is worked out once and then read from memory a million times, and the database behind it barely notices. It works with the engines Valkey, Redis OSS and Memcached. A cache is a fast copy and not the place for the only version of an order.

```concept-cards
{
  "title": "Which database for which job",
  "cards": [
    {
      "tag": "Tables, SQL",
      "name": "Amazon RDS",
      "body": "Managed relational databases with engines you already know: MySQL, PostgreSQL, MariaDB, Oracle, SQL Server and Db2.",
      "cues": ["relational", "SQL", "Oracle or SQL Server", "transactions"],
      "not": "DynamoDB, which has no tables that refer to each other."
    },
    {
      "tag": "Tables, faster",
      "name": "Amazon Aurora",
      "body": "AWS's own relational database, compatible with MySQL and PostgreSQL, with much higher throughput and six copies of the data in three zones.",
      "cues": ["MySQL compatible", "PostgreSQL compatible", "high performance relational"],
      "not": "Amazon RDS, when the engine must be Oracle or SQL Server."
    },
    {
      "tag": "Key and value",
      "name": "Amazon DynamoDB",
      "body": "Serverless NoSQL database that answers in single-digit milliseconds at any size. Carts, sessions, game scores, profiles.",
      "cues": ["NoSQL", "key-value", "serverless", "single-digit millisecond"],
      "not": "Amazon RDS, unless the data needs SQL and relationships."
    },
    {
      "tag": "Documents",
      "name": "Amazon DocumentDB",
      "body": "Managed database for JSON-like documents that works with programs and tools written for MongoDB.",
      "cues": ["MongoDB", "JSON documents", "content catalog"],
      "not": "DynamoDB, when MongoDB compatibility is required."
    },
    {
      "tag": "Connections",
      "name": "Amazon Neptune",
      "body": "Graph database for data where the links matter most: who knows whom, what is bought together, which accounts share a phone number.",
      "cues": ["graph", "relationships", "social network", "fraud rings"],
      "not": "Amazon RDS, although relational databases have relationships too."
    },
    {
      "tag": "In memory",
      "name": "Amazon ElastiCache",
      "body": "In-memory cache that takes repeated reads off a database and answers in microseconds.",
      "cues": ["in-memory", "cache", "Redis or Memcached", "reduce database load"],
      "not": "A read replica, which is still a disk-based database."
    },
    {
      "tag": "Years of history",
      "name": "Amazon Redshift",
      "body": "Data warehouse for large analysis over years of data from many sources. The exam guide files it under analytics.",
      "cues": ["data warehouse", "business intelligence", "petabytes", "complex reports"],
      "not": "Amazon RDS, which is for the daily work of an application."
    }
  ]
}
```

Now the ticket shop can split its work. Orders and seats stay in Aurora, carts go to DynamoDB, the page with free seats is served from ElastiCache, the suggestions come from Neptune, and the five-year report runs on Redshift without anyone in the queue feeling it.

## Moving a database to AWS

[Lesson 06](/learn/clf-c02/06-migration-and-caf) introduced the two tools for this. They do different halves of the job.

**AWS Database Migration Service (AWS DMS)** moves the **data**. The old database keeps working during the move, because DMS copies what is there and then keeps copying the changes until you switch over.

**AWS Schema Conversion Tool (AWS SCT)** converts the **schema**: the structure of the tables, and the code stored in the database. You need it only when the engine changes.

| The move | Example | What you need |
| --- | --- | --- |
| Same engine | MySQL to Amazon RDS for MySQL | AWS DMS |
| Different engine | Oracle to Amazon Aurora PostgreSQL | AWS SCT for the schema, then AWS DMS for the data |

> [!NOTE]
> DMS now has schema conversion built in, under the name DMS Schema Conversion. The exam guide still lists AWS SCT, so choose SCT whenever a question asks how to convert a schema.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "relational", "SQL", "Oracle", "SQL Server", "managed" | Amazon RDS | Amazon Aurora, which covers only MySQL and PostgreSQL |
| "MySQL or PostgreSQL compatible", "higher performance" | Amazon Aurora | Amazon RDS for MySQL |
| "NoSQL", "key-value", "serverless", "milliseconds at any scale" | Amazon DynamoDB | Amazon RDS |
| "MongoDB" | Amazon DocumentDB | Amazon DynamoDB |
| "graph", "highly connected data", "social network" | Amazon Neptune | Amazon RDS, because "relational" sounds right |
| "in-memory", "cache", "reduce load on the database" | Amazon ElastiCache | Amazon DynamoDB |
| "standby in another Availability Zone", "automatic failover" | RDS Multi-AZ | A read replica |
| "many read requests slow the database down" | RDS read replica | Multi-AZ |
| "convert the schema" | AWS SCT | AWS DMS, which moves the data |

"Relationships" is the sneaky word. A graph database is for data where the links themselves are the question.

```exam-question
{
  "task": "3.4",
  "stem": "A bank wants to find groups of accounts that are linked through shared phone numbers, addresses and devices, following those links across many steps. Which AWS database service is designed for this kind of data?",
  "cues": ["linked through", "following those links across many steps"],
  "options": [
    { "text": "Amazon RDS", "why": "Relational tables can store links, but following them over many steps means joining tables again and again, which gets slow." },
    { "text": "Amazon Neptune", "correct": true, "why": "Neptune is a graph database. It stores the links themselves and is made for following them, for example to uncover fraud." },
    { "text": "Amazon DynamoDB", "why": "DynamoDB finds an item by its key extremely fast. It isn't made for walking along connections between items." },
    { "text": "Amazon ElastiCache", "why": "ElastiCache keeps copies of often used data in memory. It doesn't analyze how accounts are connected." }
  ],
  "rule": "When the question is about the links between things, choose the graph database: Amazon Neptune."
}
```

The next one turns on a single fear: a failure, or too many readers.

```exam-question
{
  "task": "3.4",
  "stem": "A hotel chain runs its booking system on Amazon RDS. Every morning, managers run reports that slow the system down for guests who are booking. The chain wants to keep the reports and remove the slowdown. What should it do?",
  "cues": ["managers run reports that slow the system down"],
  "options": [
    { "text": "Add a read replica and run the reports on it", "correct": true, "why": "Reports only read data. On a replica they no longer compete with the guests who are booking on the primary database." },
    { "text": "Turn on Multi-AZ for the database", "why": "With one standby, Multi-AZ protects against a failure, but the standby doesn't answer any reads. The reports would still run on the primary." },
    { "text": "Move the database to an Amazon EC2 instance", "why": "The chain would take on patching and backups, and the reports would still compete with the bookings." },
    { "text": "Take a snapshot of the database every morning", "why": "A snapshot is a backup. Reports can't run on it until someone creates a new database from it." }
  ],
  "rule": "Too many reads: read replica. Fear of a failure: Multi-AZ."
}
```

## Key takeaways

- Run a database on EC2 only when you need control of the operating system or something no managed service supports; otherwise let AWS manage it.
- Amazon RDS runs six familiar relational engines, and Amazon Aurora is AWS's faster one, compatible with MySQL and PostgreSQL.
- Multi-AZ keeps a standby for failures; a read replica takes over reads.
- DynamoDB is the serverless key-value database, DocumentDB works with MongoDB programs, Neptune handles graphs, and ElastiCache holds hot data in memory.
- AWS DMS moves the data while the old database keeps running; AWS SCT converts the schema when the engine changes.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.4",
  "stem": "A mobile game stores each player's progress under a player ID. It expects anything from a thousand to several million players, needs answers within a few milliseconds, and the team doesn't want to manage any servers. Which database fits BEST?",
  "cues": ["under a player ID", "several million players", "doesn't want to manage any servers"],
  "options": [
    { "text": "Amazon Redshift", "why": "Redshift is a data warehouse for analyzing large amounts of history. It isn't made for looking up one player at a time." },
    { "text": "Amazon RDS for PostgreSQL", "why": "It would work for a small game, but someone has to choose and resize the database instance as millions of players arrive." },
    { "text": "Amazon Neptune", "why": "Neptune is for connected data. Here one key leads to one record, with no links to follow." },
    { "text": "Amazon DynamoDB", "correct": true, "why": "One key, one item, single-digit milliseconds at any size, and no servers. This is what DynamoDB is made for." }
  ],
  "rule": "Look up by key, any scale, serverless: Amazon DynamoDB."
}
```

```exam-question
{
  "task": "3.4",
  "stem": "A news website reads the same few headline lists from its Amazon RDS database thousands of times a second. The database is close to its limit, although the lists change only every few minutes. Which AWS service can answer these reads from memory and take the load off the database?",
  "cues": ["the same few headline lists", "from memory"],
  "options": [
    { "text": "Amazon ElastiCache", "correct": true, "why": "The lists are kept in memory and refreshed every few minutes, so thousands of reads a second never reach the database." },
    { "text": "AWS Database Migration Service", "why": "DMS moves databases. It doesn't serve a website." },
    { "text": "Amazon EBS", "why": "EBS provides disks for EC2 instances. A faster disk isn't an in-memory cache." },
    { "text": "Amazon DocumentDB", "why": "This is a document database for programs written for MongoDB, not a cache in front of another database." }
  ],
  "rule": "The same reads again and again, answered from memory: Amazon ElastiCache."
}
```

```exam-question
{
  "task": "3.4",
  "stem": "An airline keeps its bookings in Amazon RDS. The database must switch over to a copy in another Availability Zone automatically if its own zone fails. Which feature should the airline use?",
  "cues": ["switch over", "automatically"],
  "options": [
    { "text": "A read replica in the same Region", "why": "A replica is there to answer reads. It runs slightly behind, and RDS doesn't automatically switch a primary over to it." },
    { "text": "Daily snapshots", "why": "Restoring a snapshot takes time and human action, and bookings made since the snapshot would be missing." },
    { "text": "A Multi-AZ deployment", "correct": true, "why": "RDS keeps an up-to-date standby in a second Availability Zone and fails over to it by itself." },
    { "text": "A larger database instance", "why": "A bigger instance in the same zone fails together with that zone." }
  ],
  "rule": "Automatic failover to another Availability Zone: RDS Multi-AZ."
}
```
