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

## Infrastructure as code with AWS CloudFormation

Now March, and the test copy. In the console, someone repeats every click from memory and hopes nothing was missed. A CLI script does better, but a script is a list of steps: it says what to do, not what should exist, and running it a second time may fail halfway or create duplicates.

**Infrastructure as code** (IaC) means describing your infrastructure in text files and letting a service build it from them. On AWS that service is **AWS CloudFormation**. You write a **template**, a YAML or JSON text file listing the resources you want and their settings. CloudFormation builds a **stack** from it: the set of resources created from one template, managed as a single unit. It works out the order, makes the API calls (the same ones as every other tool), and reports when the stack is ready. If something fails partway, it rolls back what it created.

Here is the bucket as a template:

```yaml title="order-photos.yaml"
AWSTemplateFormatVersion: "2010-09-09"
Description: Order photo storage for the bakery
Resources:
  OrderPhotos:
    Type: AWS::S3::Bucket
    Properties:
      VersioningConfiguration:
        Status: Enabled
```

Line by line:

- `AWSTemplateFormatVersion` names the template format. `2010-09-09` is the only valid value, so templates start the same way.
- `Description` is a note for the people who read the template.
- `Resources` lists what to build. It is the one section every template must have.
- `OrderPhotos` is a name you choose, used to refer to this resource inside the template.
- `Type: AWS::S3::Bucket` says what to build. Every kind of AWS resource has a type name like this.
- `Properties` holds its settings. Here versioning is on, so S3 keeps earlier versions of every photo (lesson 21).

The template gives the bucket no name, so CloudFormation generates a unique one. That small choice lets the same file build a second copy, and a third, without the names clashing.

Compare the two ways of building the bakery's environment:

| | Built by hand in the console | Built from a CloudFormation template |
| --- | --- | --- |
| A second copy, for test or another Region | Repeat every click from memory or notes | Create another stack from the same file |
| What exists, and how it is set up | Found by looking around the console | Written down in the template |
| A change | Made directly, seen by nobody first | Edited in the file, reviewed, previewed before it runs |
| Who changed what, and when | Pieced together from logs | The template's version history |
| Mistakes | Easy to miss one step out of forty | The same steps every time |
| Removing it all | Find and delete each resource | Delete the stack and its resources go with it |

Read down the right-hand column and you have the operational case for infrastructure as code:

- Consistency: test, staging and production come from one file, so they match. The bug that appears only in production because of one forgotten setting stops happening.
- Speed: a whole environment (network, servers and database) is one operation instead of days of clicking, in any Region, by anyone allowed to create the stack.
- Fewer human errors: a template does not get tired on step 37.
- Review and history: a template is a text file, so it lives in version control next to the application code. Changes go through the same review, CloudFormation can show a preview of what an update will change (a change set), and going back means deploying the previous version.

[Lesson 04](/learn/clf-c02/04-cloud-economics) showed the money side of the same idea: environments deleted when nobody needs them, nothing forgotten and still billing. The exam asks about both sides. CloudFormation itself adds no charge for AWS resources; you pay only for the resources it creates.

> [!WARNING]
> One habit undoes all of this: changing a stack's resources by hand in the console. The template stops describing what really exists. CloudFormation calls this drift and can detect it, but the cure is discipline: change the template, never the resource.

If you would rather write infrastructure in TypeScript or Python than in YAML, the AWS Cloud Development Kit (CDK) turns code into CloudFormation templates. It appears in neither of the exam's service lists, so on the exam infrastructure as code means CloudFormation. Lesson 30 returns to CloudFormation among the tools for managing AWS.

## One-time or repeatable: choosing the tool

The exam guide's second skill for this task is deciding between one-time operations and repeatable processes. The useful question is not which tool is best, but whether the task will happen again and must come out the same.

![A decision path for choosing a tool, asked in order. A one-off task, such as exploring, checking or one change: the console. Something the application does while it runs: an SDK. Infrastructure that must come out the same every time: a CloudFormation template, built as a stack. Anything else that repeats, such as reports and routine checks: an AWS CLI script. A note at the bottom: if you only need a web app running, AWS Elastic Beanstalk runs your code with the servers handled for you.](/learn/clf-c02/09-one-time-or-repeatable.svg)

Walk the bakery's three jobs through it. Monday's bucket was a one-off, so the console was right: quick, visual, nothing to write, and it shows options you didn't know existed. Writing a template for something you will do once is effort with no payoff. The exception is a resource that belongs to a stack: change its template instead.

Tuesday's uploads are work the application does while it runs, for its customers, so they belong in its code through an SDK.

March's test copy is infrastructure that must match the original, so it belongs in a CloudFormation template. The same holds for a copy in another Region, for anything that must be reviewed before it changes, and for anything that must be rebuilt quickly after a disaster.

Everything else that repeats, such as a weekly report of what is running or a routine check, fits a CLI script that a person or a schedule can rerun.

So a task should be automated when it will happen again (on a schedule, or for each new customer, team or environment), when it must come out identical, when it must be reviewed or audited, or when it must be rebuilt fast. When none of these holds, the console is the right tool, and automating would cost more effort than it saves.

The note at the bottom of the picture is a different kind of answer. AWS Elastic Beanstalk, the platform as a service example from [lesson 02](/learn/clf-c02/02-service-and-deployment-models), deploys an application rather than describing infrastructure. You upload your code, and Beanstalk provisions the servers, configures load balancing, sets up health monitoring and scales the environment. There is no template to write and no infrastructure to design. Like CloudFormation, it adds no charge of its own: you pay for the resources it runs.

Beanstalk and CloudFormation both build resources for you, which is why the exam pairs them. Tell them apart by what the company hands over. If it hands over application code and wants it running, that is Beanstalk. If it writes down exactly which resources should exist and wants them built the same way every time, that is CloudFormation. Lesson 20 places Beanstalk among the other ways to run code.

## How the exam asks it

Questions on this lesson describe a task and ask which way of using AWS fits it. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "repeatable", "consistent environments", "version control", "template", "infrastructure as code" | AWS CloudFormation | The console, where a person repeats every click |
| "from application code", "its Java application calls AWS" | An AWS SDK | The CLI, which runs in a terminal outside the application |
| "script", "command line", "terminal", "shell" | The AWS CLI | An SDK, which lives inside application code |
| "visual", "web browser", "occasional", "no programming experience" | The AWS Management Console | CloudFormation, which means writing a template first |
| "programmatic access" | APIs, SDKs or the CLI | The console, which is a person clicking |
| "deploy an application without managing servers", "upload the code" | AWS Elastic Beanstalk | CloudFormation, which builds what you describe but leaves the describing to you |
| "one time", "a single change", "try a service" | The console, no automation | A template for work that will never repeat |

Here is the infrastructure as code question in its usual form. Two of the wrong options are tools that could build the environment, just not the way the requirements demand.

```exam-question
{
  "task": "3.1",
  "stem": "A company is expanding into three AWS Regions. Each Region needs the same network, servers and database, configured identically. The security team requires every infrastructure change to be reviewed in the company's version control system before it is applied. Which approach meets these requirements?",
  "cues": ["configured identically", "version control system"],
  "options": [
    { "text": "Build each Region in the AWS Management Console, following a written checklist", "why": "A checklist still relies on a person repeating every click, three times over, and changes made in the console never pass through version control." },
    { "text": "Have an administrator type the AWS CLI commands for each Region", "why": "Commands typed by hand are as hard to repeat exactly as clicks, and nothing about them is reviewed in version control before they run." },
    { "text": "Describe the environment in an AWS CloudFormation template and create a stack in each Region", "correct": true, "why": "One template builds identical stacks in all three Regions, and because it is a text file it lives in version control, where every change is reviewed before it is applied." },
    { "text": "Deploy the application with AWS Elastic Beanstalk in each Region", "why": "Beanstalk deploys application code without you managing the infrastructure. Describing and reviewing the network, servers and database themselves as code is CloudFormation's job." }
  ],
  "rule": "Identical environments plus version control or review means infrastructure as code: AWS CloudFormation."
}
```

The Beanstalk question turns the same pair around. This time the company wants to describe nothing.

```exam-question
{
  "task": "3.1",
  "stem": "A small team has written a web application in Node.js. They want to upload the code and have AWS handle capacity provisioning, load balancing, scaling and health monitoring. Nobody on the team wants to design or describe the infrastructure. Which AWS service should they use?",
  "cues": ["upload the code", "Nobody on the team wants to design or describe the infrastructure"],
  "options": [
    { "text": "AWS Elastic Beanstalk", "correct": true, "why": "Beanstalk takes the code and builds and runs what it needs: servers, load balancing, scaling and health monitoring. There is no infrastructure for the team to design." },
    { "text": "AWS CloudFormation", "why": "CloudFormation builds exactly what a template describes, so the team would first have to design the servers, load balancer and scaling and write them down." },
    { "text": "The AWS CLI", "why": "The CLI makes individual API calls from a terminal. The team would still decide on and create every resource itself, command by command." },
    { "text": "An AWS SDK", "why": "SDKs let application code call AWS services. They do not deploy or run the application." }
  ],
  "rule": "Hand over code and want it running: Elastic Beanstalk. Write down exactly which resources should exist: CloudFormation."
}
```

## Key takeaways

- Every way of using AWS ends in a call to the same API, so the console, the CLI, the SDKs and CloudFormation produce the same resources; they differ in who makes the call and how repeatable it is.
- The console is for people working visually: exploring, learning and one-off tasks with no code.
- The CLI runs commands in a terminal and turns repeated operational work into scripts; the SDKs let application code call AWS in its own language; both are programmatic access and need credentials.
- AWS CloudFormation is infrastructure as code: a template in a text file builds a stack the same way every time, can be reviewed and versioned like code, and removes everything when the stack is deleted.
- Automate a task when it will happen again, must come out identical, must be reviewed, or must be rebuilt fast; otherwise the console is the right tool.
- AWS Elastic Beanstalk deploys application code without managing the infrastructure, while CloudFormation builds exactly the infrastructure you describe.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.1",
  "stem": "A company's billing service, written in Java, creates a PDF invoice for each order. The service must store every invoice in Amazon S3 the moment it is created. Which way of accessing AWS should the developers use?",
  "cues": ["written in Java", "the moment it is created"],
  "options": [
    { "text": "The AWS Management Console", "why": "The console needs a person to click. Every invoice, the moment it is created, would need someone to upload it by hand." },
    { "text": "AWS CloudFormation", "why": "CloudFormation creates infrastructure, such as the bucket itself. It does not put each new file into the bucket while the application runs." },
    { "text": "The AWS CLI, run by an administrator each evening", "why": "An evening run would store invoices hours late, and the work belongs inside the application that creates them, not in a separate terminal session." },
    { "text": "The AWS SDK for Java, called from the billing service's code", "correct": true, "why": "The SDK lets the application call S3 in its own language as part of its normal work, with request signing and retries handled for it." }
  ],
  "rule": "AWS called from inside an application's own code means an SDK."
}
```

```exam-question
{
  "task": "3.1",
  "stem": "An operations engineer spends most of her day in a terminal. Every Monday she runs the same six commands to list the resources in five AWS Regions and save the results to a file. She wants a scheduled job to run them for her. Which tool should the job use?",
  "cues": ["in a terminal", "the same six commands", "scheduled job"],
  "options": [
    { "text": "The AWS Management Console", "why": "The console is clicked by a person in a browser. A scheduled job cannot click through it." },
    { "text": "The AWS CLI, with the commands saved in a script", "correct": true, "why": "The CLI runs AWS commands from a terminal, and a script of them runs the same way every time, on a schedule, with nobody watching." },
    { "text": "AWS CloudFormation", "why": "CloudFormation creates and updates resources from a template. Listing what exists and saving a report is not building infrastructure." },
    { "text": "AWS Elastic Beanstalk", "why": "Beanstalk deploys and runs web applications. It has nothing to do with a weekly list of resources." }
  ],
  "rule": "Commands, a terminal or a script point to the AWS CLI."
}
```

```exam-question
{
  "task": "3.1",
  "stem": "A company is deciding which of its AWS tasks to automate. Which tasks call for a repeatable process rather than a one-time operation in the console?",
  "options": [
    { "text": "Creating the same network and servers for each new development team, about twice a month", "correct": true, "why": "The same build, again and again, must come out the same each time. A template does that; clicking from memory does not." },
    { "text": "Looking once at the settings of one Amazon S3 bucket to answer an auditor's question", "why": "A single look changes nothing and will not be repeated. The console is the quickest way to do it." },
    { "text": "Trying a new AWS service for an afternoon to see whether it fits a project", "why": "Exploring is what the console is for. Automating an experiment that may be thrown away is effort with no payoff." },
    { "text": "Checking every night which servers are missing the company's required tags, and listing them in a report", "correct": true, "why": "A nightly check is the same work every time, which is what a script run on a schedule is for. Doing it by hand every night invites missed nights and mistakes." },
    { "text": "Renaming one tag on a test server that will be deleted next week", "why": "One small change on a short-lived server is a one-time operation. Automating it would cost more effort than doing it." }
  ],
  "rule": "Automate what happens again, must come out identical, or must be rebuilt fast. One-off looks, experiments and single changes stay in the console."
}
```
