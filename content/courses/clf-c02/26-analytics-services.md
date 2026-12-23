---
title: "Analytics: from raw data to an answer"
description: "How data travels from its source to a chart on AWS, and what Kinesis, Glue, Athena, Redshift, EMR, OpenSearch Service and Amazon Quick each do on the way."
section: "Data, AI and More Services"
order: 26
---

A bike-sharing company has 8,000 bikes in twelve cities. Every bike reports where it is, every ten seconds, day and night. The ticket system adds a line for each ride, and the weather service sends a file every morning. After a year the company owns an enormous pile of data and one simple question: where should the bikes stand at eight tomorrow morning?

Nobody can answer it by looking at the pile. The reports have to be caught as they arrive, or they are lost. Three sources spell the same street in three ways, so somebody has to clean that up. Then the question must be asked in a form a computer understands. And at the end, the person who drives the truck with the bikes wants a map, not a table with four million rows.

Those are the steps of every analytics project, and AWS has a service for each. Learn the steps, and the seven names on the exam fall into place.

> [!IDEA]
> Follow the data: Kinesis catches it while it streams, S3 stores it, Glue cleans it, Athena, Redshift, EMR or OpenSearch Service answers questions about it, and Amazon Quick shows the answer as a chart.

## The road from data to answer

Here is the whole trip in one picture. Each box is a job, with the service that does it.

![The road from raw data to an answer in five steps. Collect: Amazon Kinesis catches streaming data. Store: Amazon S3 holds it as a data lake. Prepare: AWS Glue cleans and combines it. Ask: Amazon Athena, Amazon Redshift, Amazon EMR and Amazon OpenSearch Service answer different kinds of questions. Show: Amazon Quick turns the answers into dashboards.](/learn/clf-c02/26-data-to-answer.svg)

**Amazon Kinesis** collects and processes **streaming data in real time**. Streaming data never ends: positions, clicks, sensor readings, video. Kinesis takes it in as it is produced, so that programs can react within seconds, for example when a bike leaves the city. Its companion, Amazon Data Firehose, delivers a stream to a place such as Amazon S3 without any code.

**Amazon S3** is where the data usually rests. A store that holds raw data of all kinds, until somebody needs it, is called a **data lake**, and [lesson 21](/learn/clf-c02/21-s3-and-storage-classes) named it as a typical use of S3.

**AWS Glue** gets data ready. This work is known as **ETL**: extract it from its sources, transform it into one clean form, and load it where it is needed. Glue is serverless, and it also keeps a **data catalog**, a list of which data you have and what its columns mean. In the bike company, Glue is what turns "Bahnhofstr.", "Bahnhofstrasse" and "BAHNHOF ST" into one street.

## Four ways to ask a question

The middle of the picture has four services, and here the exam gets picky. They all answer questions about data. What differs is the kind of question, and how much you have to set up first.

| Service | The kind of question | What you set up | Example |
| --- | --- | --- | --- |
| **Amazon Athena** | Now and then, in SQL, on files that lie in S3 | Nothing, it is serverless; you pay per query | "How many rides started in the rain last month?" |
| **Amazon Redshift** | Big reports, again and again, over years of data | A data warehouse; there is also a serverless option | "Revenue per city and quarter since 2019" |
| **Amazon EMR** | Your own big data programs, with Apache Spark or Hadoop | A cluster of servers that AWS helps you run | "Simulate every possible placement of 8,000 bikes" |
| **Amazon OpenSearch Service** | Search in text and logs, almost as they arrive | A search cluster managed by AWS | "Show all error messages from bike 4711" |

Athena and Redshift are the pair to keep apart, because both speak SQL. Athena goes to the data: it reads the files where they are, in S3, and leaves nothing behind. Redshift brings the data to itself: you load it into a **data warehouse**, a database built for analysis, and after that even heavy reports run fast.

A single question on a Tuesday is a job for Athena. Two hundred people who open the same reports every morning are a job for Redshift.

> [!TIP]
> Listen for the name of the tool. "Hadoop" or "Spark" means EMR, "standard SQL on data in S3" means Athena, and "data warehouse" means Redshift. Those three phrases answer most analytics questions.

## Showing the answer

**Amazon Quick** is the last step. It is a business intelligence service: it connects to Athena, Redshift and many other sources and turns the results into **dashboards** with charts, which people open in a browser. Nobody has to write SQL to use one. The truck driver gets a map, and the manager gets a line that goes up.

> [!NOTE]
> This service was called **Amazon QuickSight** until AWS made it part of a larger product with AI assistants. The exam guide says Amazon Quick, AWS's newest pages say AWS Quick, and older material says QuickSight. For the exam, all three mean dashboards.

```concept-cards
{
  "title": "Seven names, seven jobs",
  "cards": [
    {
      "tag": "Collect",
      "name": "Amazon Kinesis",
      "body": "Takes in streaming data such as clicks, positions, sensor readings and video, and lets programs process it in real time.",
      "cues": ["real time", "streaming data", "clickstream", "sensor data"],
      "not": "Amazon SQS, which passes single messages between programs."
    },
    {
      "tag": "Prepare",
      "name": "AWS Glue",
      "body": "Serverless ETL: finds, cleans, combines and moves data, and keeps a catalog of what you have.",
      "cues": ["ETL", "prepare data for analytics", "data catalog", "serverless data integration"],
      "not": "Amazon Athena, which asks questions but doesn't clean anything."
    },
    {
      "tag": "Ask, now and then",
      "name": "Amazon Athena",
      "body": "Runs SQL queries directly on files in Amazon S3. No servers and no loading; you pay for each query.",
      "cues": ["SQL", "data in Amazon S3", "ad hoc", "serverless"],
      "not": "Amazon Redshift, where the data is loaded into a warehouse first."
    },
    {
      "tag": "Ask, all the time",
      "name": "Amazon Redshift",
      "body": "A data warehouse for complex reports over very large amounts of structured data.",
      "cues": ["data warehouse", "petabyte scale", "business reports"],
      "not": "Amazon RDS, which runs the daily work of an application."
    },
    {
      "tag": "Your own big programs",
      "name": "Amazon EMR",
      "body": "Runs big data frameworks such as Apache Spark and Apache Hadoop on managed clusters.",
      "cues": ["Hadoop", "Spark", "big data framework"],
      "not": "AWS Glue, when no framework is named and the job is ETL."
    },
    {
      "tag": "Search",
      "name": "Amazon OpenSearch Service",
      "body": "Search and analysis of text and logs, such as a search box on a website or a view of all error messages.",
      "cues": ["full-text search", "log analytics", "application monitoring"],
      "not": "CloudWatch, which collects logs and metrics from AWS services."
    },
    {
      "tag": "Show",
      "name": "Amazon Quick",
      "body": "Business intelligence: interactive dashboards and charts that people open without knowing SQL.",
      "cues": ["dashboards", "visualize", "business intelligence"],
      "not": "Amazon Athena, which returns rows and not charts."
    }
  ]
}
```

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "query data in Amazon S3 with standard SQL", "serverless" | Amazon Athena | Amazon Redshift |
| "data warehouse", "complex queries over petabytes" | Amazon Redshift | Amazon RDS |
| "real-time streaming data" | Amazon Kinesis | AWS Glue, which prepares data |
| "extract, transform, and load (ETL)" | AWS Glue | Amazon EMR |
| "Apache Spark", "Apache Hadoop" | Amazon EMR | AWS Glue |
| "search", "log analytics" | Amazon OpenSearch Service | Amazon Athena |
| "dashboards", "visualizations", "business users" | Amazon Quick | Amazon CloudWatch, whose dashboards show the health of AWS resources |

One scenario may contain several steps. Answer only the step the question asks about.

```exam-question
{
  "task": "3.7",
  "stem": "A company keeps three years of web server logs as files in Amazon S3. About twice a month an analyst needs to ask a question about them in SQL. The company does not want to set up servers or load the data anywhere. Which AWS service should the analyst use?",
  "cues": ["files in Amazon S3", "About twice a month", "does not want to set up servers or load the data"],
  "options": [
    { "text": "Amazon Redshift", "why": "It speaks SQL as well, but the logs would first have to be loaded into a data warehouse, which is a lot of effort for two questions a month." },
    { "text": "Amazon Athena", "correct": true, "why": "Athena runs SQL directly on files in S3. There is nothing to set up, and the company pays only for the queries." },
    { "text": "Amazon EMR", "why": "EMR runs frameworks such as Spark on clusters. That is powerful, and far too much work for occasional SQL questions." },
    { "text": "Amazon Kinesis", "why": "Kinesis takes in data while it is being produced. These logs have been lying in S3 for years." }
  ],
  "rule": "SQL on files in S3, with nothing to set up: Amazon Athena."
}
```

The next one names the start of the road, not the end.

```exam-question
{
  "task": "3.7",
  "stem": "A power company receives readings from 200,000 electricity meters every few seconds. It must process them as they arrive so that it can react to problems within seconds. Which AWS service should take in this data?",
  "cues": ["every few seconds", "process them as they arrive"],
  "options": [
    { "text": "Amazon Quick", "why": "Quick shows results as dashboards. It isn't made for taking in a stream of raw readings." },
    { "text": "AWS Glue", "why": "Glue prepares and combines data for later analysis. The first need here is to catch a fast stream." },
    { "text": "Amazon Redshift", "why": "A data warehouse answers questions about stored data. It could be a later stop for these readings, not their entrance." },
    { "text": "Amazon Kinesis", "correct": true, "why": "Kinesis collects streaming data from many sources and lets programs process it in real time." }
  ],
  "rule": "Data that never stops coming and must be handled at once: Amazon Kinesis."
}
```

## Key takeaways

- Kinesis takes in streaming data in real time, and S3 is the usual data lake where data rests.
- Glue is serverless ETL: it cleans, combines and catalogs data.
- Athena asks SQL questions about files in S3 without any setup; Redshift is a data warehouse for heavy, regular reports.
- EMR runs Spark and Hadoop, and OpenSearch Service searches text and logs.
- Amazon Quick, formerly QuickSight, turns results into dashboards.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.7",
  "stem": "A sales director wants interactive charts of last quarter's numbers, which the regional managers can open in a browser without writing any queries. Which AWS service is made for this?",
  "cues": ["interactive charts", "without writing any queries"],
  "options": [
    { "text": "Amazon Quick", "correct": true, "why": "Quick is AWS's business intelligence service. It turns data into dashboards that people use in a browser." },
    { "text": "Amazon Athena", "why": "Athena answers SQL queries with rows of data. The managers would have to write queries and would get no charts." },
    { "text": "Amazon EMR", "why": "EMR runs big data programs on clusters. It is a tool for engineers." },
    { "text": "Amazon CloudWatch", "why": "CloudWatch has dashboards too, but they show how AWS resources are doing, not sales figures." }
  ],
  "rule": "Charts and dashboards for business users: Amazon Quick."
}
```

```exam-question
{
  "task": "3.7",
  "stem": "A company stores customer data from four systems in different formats. Before anyone can analyze it, the data must be extracted, cleaned, converted into one format and loaded into a data lake. The company wants a serverless service for this. Which one fits BEST?",
  "cues": ["extracted, cleaned, converted into one format and loaded", "serverless"],
  "options": [
    { "text": "Amazon Redshift", "why": "Redshift is where prepared data may end up. It isn't the service that cleans and combines four sources." },
    { "text": "Amazon OpenSearch Service", "why": "It searches text and logs. It doesn't prepare data from several systems." },
    { "text": "AWS Glue", "correct": true, "why": "The scenario describes ETL word for word, and Glue is the serverless ETL service." },
    { "text": "Amazon Quick", "why": "Quick shows finished results. It comes after this step." }
  ],
  "rule": "Extract, transform, load without servers: AWS Glue."
}
```

```exam-question
{
  "task": "3.7",
  "stem": "A data team has written its processing programs for Apache Spark and runs them on its own servers. It wants to move them to AWS and let AWS handle setting up and scaling the clusters. Which AWS service should it use?",
  "cues": ["Apache Spark", "setting up and scaling the clusters"],
  "options": [
    { "text": "Amazon RDS", "why": "RDS runs relational databases. Spark programs don't run on it." },
    { "text": "Amazon EMR", "correct": true, "why": "EMR is the managed platform for big data frameworks such as Spark and Hadoop, so the programs can move without being rewritten." },
    { "text": "Amazon Kinesis", "why": "Kinesis takes in streaming data. It doesn't manage Spark clusters for existing programs." },
    { "text": "Amazon Quick", "why": "Quick builds dashboards. It has no place for the team's programs." }
  ],
  "rule": "Spark or Hadoop in the scenario: Amazon EMR."
}
```
