---
title: "Ways to use AWS: console, CLI, SDKs and code"
description: "The console, the AWS CLI, the SDKs and the API underneath them all, infrastructure as code with AWS CloudFormation, and how to tell a one-time task from one worth automating."
section: "How AWS Is Built"
order: 9
---

Remember the bakery chain from [lesson 02](/learn/clf-c02/02-service-and-deployment-models), with forty shops and two developers. Customers can now attach a photo of the cake they want, so the ordering site needs somewhere to keep the photos. On Monday one of the developers signs in to AWS in her browser, fills in a form and creates a storage bucket. It takes two minutes.

On Tuesday the upload feature goes live, and from then on the site's own code puts every customer's photo into that bucket, hundreds of times a day, with no person involved. In March the bakery wants a test copy of the whole ordering site, with a bucket set up exactly like the real one, and later a copy in a second Region. Nobody remembers which boxes were ticked on Monday.

Three jobs, three different tools, and the exam asks you to pick the right one for each. The trick is that underneath, all of them do the same thing.

> [!IDEA]
> Every tool for using AWS ends in the same API call. What differs is who makes the call (a person, a script, your application or a template) and how easily the work can be repeated.

## One API underneath everything

An **API** (application programming interface) is the list of operations a program can ask a service to perform. Every AWS service has one. Amazon S3's API has an operation called CreateBucket, Amazon EC2's has RunInstances, and every other service has its own list. A call is an HTTPS request to the service, signed with credentials that prove who is asking. AWS checks that the caller is allowed to do it, then does it.

Every way of using AWS is a different way of making those calls. Here is Monday's bucket, made four ways.

![One task done four ways: creating a bucket for the bakery's order photos. A person clicks Create bucket in the console, a person or a script runs aws s3 mb in the AWS CLI, the application calls create_bucket through an SDK, and a CloudFormation template declares a resource of type AWS::S3::Bucket. All four arrows meet at the same API call, CreateBucket, and every way produces the same bucket.](/learn/clf-c02/09-four-ways.svg)

Read the picture from left to right: four tools, four kinds of caller, and every arrow lands on the same operation. The bucket is the same whichever way it was made. AWS also treats every request the same way: it checks the caller's permissions (lesson 11 explains how) and records the call in AWS CloudTrail, which lesson 15 covers. CloudTrail's documentation lists actions from the console, the CLI, the SDKs and the APIs side by side, because to AWS they are all API calls.

For a developer, the frame is familiar: the console is a user interface over the API, the CLI is a command-line client for it, and an SDK is a client library for it.

One practical difference follows. The console signs you in through a login page in the browser. The CLI and the SDKs run without one, on a laptop, a server or inside an application, so they need credentials stored where they run. Lesson 12 covers access keys and where credentials belong.

## The console, the CLI and the SDKs

AWS gives you three tools for making API calls, plus the option of making them yourself. Each card says what the tool is for and the words that point at it on the exam.

```concept-cards
{
  "title": "Four ways to call AWS",
  "cards": [
    {
      "tag": "Point and click",
      "name": "AWS Management Console",
      "body": "A web application for managing AWS in a browser: search for a service, fill in forms, see resources and charts. Best for exploring, learning and one-off tasks. Each click is one act by one person, so the work is hard to repeat exactly.",
      "cues": ["visual interface", "web browser", "no programming", "occasional task"],
      "not": "The CLI, which does the same work through typed commands that can be saved and run again."
    },
    {
      "tag": "Commands",
      "name": "AWS Command Line Interface (AWS CLI)",
      "body": "An open source tool that runs AWS commands in a terminal on Windows, macOS or Linux. One command does one action, and commands saved in a script run again whenever needed, by a person or on a schedule.",
      "cues": ["command line", "terminal", "shell script", "automate with scripts"],
      "not": "An SDK, which makes the same calls from inside an application's code."
    },
    {
      "tag": "In your code",
      "name": "AWS SDKs",
      "body": "A software development kit (SDK) is a set of libraries for calling AWS from an application in its own language: Java, Python, JavaScript, .NET, Go and more. It signs each request, retries failures and handles errors, so the code just calls a method.",
      "cues": ["from application code", "in Java", "in Python", "programmatic access"],
      "not": "The CLI, which is for people and scripts in a terminal, outside the application."
    },
    {
      "tag": "By hand",
      "name": "The AWS APIs, called directly",
      "body": "Your code builds each HTTPS request itself, signs it, and handles errors and retries. Possible from anything that can send HTTPS, but rarely worth it, since an SDK does that work for you.",
      "cues": ["API calls", "HTTPS requests", "programmatic access"],
      "not": "An SDK, which makes the same calls with the signing and retries already written."
    }
  ]
}
```

The exam groups the last three as **programmatic access**: AWS used through code or commands rather than by a person clicking. Exam guide v1.3 gives APIs, SDKs and the CLI as its examples, and sets programmatic access against the console and infrastructure as code.

Here is Monday's bucket again, made with the CLI instead of the console:

```bash title="Terminal"
aws s3 mb s3://order-photos
aws s3 ls
```

Read the first line one word at a time:

- `aws` starts the AWS CLI.
- `s3` names the service: Amazon S3, the file storage service from [lesson 01](/learn/clf-c02/01-why-the-cloud-exists). A **bucket** is a named container for files in S3; lesson 21 covers buckets properly.
- `mb` is the action, short for "make bucket". The CLI turns it into the CreateBucket call from the picture.
- `s3://order-photos` is the name of the new bucket.

The second line, `aws s3 ls`, lists the buckets in the account, so you can see the new one. Nothing in either command says which Region or whose credentials to use: the CLI reads both from its configuration on the machine, set up once. Save these lines in a file and you have a script. It runs the same way tomorrow, every night, or on a server nobody is logged in to. That is the CLI's real advantage over the console.

> [!NOTE]
> The exam never asks for command or template syntax. The code here only shows what each tool feels like, so that the words in a question ("script", "template", "application code") call up the right picture.

Two more names you may meet. The **AWS Console Mobile Application**, for iOS and Android, shows a select set of resources, alarms, health and billing on a phone, for checking on things away from a desk. AWS CloudShell, a terminal inside the console with the CLI ready to use, is out of scope for the exam in 2026: you will not be tested on it.
