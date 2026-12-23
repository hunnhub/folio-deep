---
title: "Containers and serverless"
description: "What a container is, how Amazon ECS, EKS, ECR and AWS Fargate fit together, when AWS Lambda is the better answer, and how to pick between Batch, Lightsail, Elastic Beanstalk and Outposts."
section: "Compute"
order: 20
---

A travel company has a booking site made of twelve small programs. One searches flights, one takes payments, one sends confirmation emails. On a developer's laptop they all work. On the test server, three of them break, because that server has a different version of Python. The team fixes it, and the fix breaks the payment program, which needed the old version.

There is a thirteenth program too. It shrinks the holiday photos that customers upload. Some days that is four photos, some days four thousand, and an EC2 instance sits there around the clock, billed by the second, waiting for the next one.

The first problem is what containers are for. The second is what serverless is for. AWS has a family of services for each, and most exam questions about them come down to one thing: how much of the machinery do you want to look after yourself?

> [!IDEA]
> A container packs a program with everything it needs, so it runs the same everywhere. ECS and EKS decide where containers run, Fargate runs them without servers for you to manage, and Lambda runs your code only when something happens.

## Containers: the program and everything it needs

A **container** is a package that holds a program together with the exact versions of everything it depends on: libraries, settings, the right Python. It starts from an **image**, a read-only file that works like a recipe. Start the same image on a laptop, a test server or AWS, and you get the same result, because the program never uses what happens to be installed on the machine.

That sounds like a virtual server, and the difference matters. An EC2 instance brings a whole operating system. Containers share the operating system of the server they run on, so they are much smaller, start in seconds, and many fit on one server. The travel company can give each of its twelve programs its own container with its own Python version, all on the same machine, and none of them can upset another.

Two containers you can start by hand. Three hundred you can't. Something has to choose a server for each one, restart those that crash, and add more when the site is busy. That is called **orchestration**, and it is where the AWS services come in.

![Three steps from code to a running container. First, the container image is stored in Amazon ECR, the image registry. Second, an orchestrator, Amazon ECS or Amazon EKS, decides which containers run and where. Third, the containers run on compute: either EC2 instances that you manage, or AWS Fargate, where AWS manages the servers.](/learn/clf-c02/20-containers-on-aws.svg)

Read the picture from left to right, because each step is a separate choice:

- **Amazon Elastic Container Registry (Amazon ECR)** stores the images. It is the shelf, and it runs nothing.
- **Amazon Elastic Container Service (Amazon ECS)** is AWS's own orchestrator. It is the simpler of the two and has no extra charge: you pay for the compute the containers use.
- **Amazon Elastic Kubernetes Service (Amazon EKS)** is a managed **Kubernetes**, the open-source orchestrator that many companies already use elsewhere. AWS runs Kubernetes' control plane for you and charges an hourly fee for each cluster.
- **The compute underneath** is where the containers really run. It can be EC2 instances, which you choose and patch, or **AWS Fargate**, where you see no servers at all.

ECS or EKS is therefore one question, and EC2 or Fargate is another. "ECS on Fargate" is a normal answer, and so is "EKS on EC2".

> [!TIP]
> One word settles ECS against EKS on this exam: Kubernetes. If the scenario mentions it, or says the company already runs it on premises and wants to keep its tools, choose EKS. If it only says "containers" and wants the simplest way, choose ECS.

## Serverless: no servers for you to look after

**Serverless** doesn't mean there are no servers. It means they are not your concern: you never choose, patch or scale one, and you pay for what your work uses. AWS has two serverless compute services in the exam guide.

**AWS Fargate** is serverless for containers. You say how much processor and memory a container needs, and Fargate runs it. You pay for that processor and memory, by the second, while the container runs. Fargate isn't an orchestrator, so it always works with ECS or EKS.

**AWS Lambda** goes one step further. There isn't even a container to think about: you upload a piece of code, called a **function**, and tell AWS which **event** should run it. An event can be a file that arrives in Amazon S3, a request from a web address, a message in a queue, or a time on the clock. When it happens, Lambda runs the function. If a thousand events happen together, Lambda runs many copies side by side. When nothing happens, nothing runs and you pay nothing for compute.

That is the answer for the photo program. Each upload to S3 is an event, the function shrinks that one photo and stops, and four photos cost four short runs.

![Four ways to run code, compared by who looks after each layer. On Amazon EC2 you look after the code, the runtime, the operating system and the servers. With containers on EC2 you still look after the servers. With containers on AWS Fargate, AWS looks after the operating system and the servers and you look after the container. With AWS Lambda you look after only your code.](/learn/clf-c02/20-who-looks-after-what.svg)

From left to right in the picture, AWS takes over more and you control less. The payment follows the same path:

| | You bring | You pay for | Fits |
| --- | --- | --- | --- |
| **Amazon EC2** | A server you set up | Instances while they run, busy or idle | Full control of the operating system |
| **Containers on EC2** | Images, and servers to run them on | The instances under the containers | Many containers, with control of the servers |
| **AWS Fargate** | Images | Processor and memory while containers run | Containers without managing servers |
| **AWS Lambda** | Code | Each request, and how long it runs | Short jobs started by events, uneven traffic |

Lambda has a limit that the exam likes. One run of a function can't go on forever. For years the maximum was **15 minutes**. In November 2026 AWS raised it to 30 minutes, but questions and older material may still say 15. Either way the lesson is the same: a job that takes a few seconds or minutes fits Lambda, and a job that runs for hours doesn't. That one belongs on Fargate, AWS Batch or EC2.

> [!NOTE]
> "Least operational overhead" doesn't always mean Lambda. If the scenario already has container images or a program that runs all day, rewriting it as functions is a lot of work, and Fargate is the serverless answer that fits.

## Four more services, one sentence each

The exam guide lists four other compute services. You won't need their details, only which situation each one is for.

```concept-cards
{
  "title": "Which one would you pick?",
  "cards": [
    {
      "tag": "Many jobs in a queue",
      "name": "AWS Batch",
      "body": "Runs large numbers of batch jobs. You submit the jobs, and it starts the right amount of compute, works through the queue and shuts the compute down again.",
      "cues": ["thousands of batch jobs", "job queue", "overnight processing", "simulations"],
      "not": "AWS Lambda, when single jobs run for hours."
    },
    {
      "tag": "Simple and predictable",
      "name": "Amazon Lightsail",
      "body": "A virtual private server with storage and networking bundled for a low, predictable monthly price. Made for people who are new to AWS and for small projects.",
      "cues": ["simple website", "little cloud experience", "predictable monthly price"],
      "not": "Amazon EC2, which has more options and more to set up."
    },
    {
      "tag": "Bring only your code",
      "name": "AWS Elastic Beanstalk",
      "body": "Upload a web application's code, and it creates the servers, load balancer, scaling and monitoring for you. You can still see and change the resources it made.",
      "cues": ["upload code", "deploy a web application quickly", "without managing infrastructure"],
      "not": "AWS CloudFormation, which builds whatever a template describes."
    },
    {
      "tag": "AWS in your building",
      "name": "AWS Outposts",
      "body": "AWS hardware, installed in your own data center and managed by AWS, with the same services and tools as in the Region.",
      "cues": ["on premises", "data must stay on site", "very low latency to local systems"],
      "not": "Local Zones, which are AWS sites near large cities and not in your building."
    }
  ]
}
```

Elastic Beanstalk and Lambda both sound like "just upload your code", and options often put them side by side. The difference is what happens afterwards. Beanstalk builds a web application that keeps running, on servers in your account that you pay for. Lambda runs a function when an event arrives and then stops.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "Kubernetes" | Amazon EKS | Amazon ECS, which also runs containers but isn't Kubernetes |
| "run containers", "simplest", "AWS native" | Amazon ECS | Amazon EKS, which adds Kubernetes to learn |
| "store container images" | Amazon ECR | Amazon ECS, one letter away |
| "containers without managing servers" | AWS Fargate | Amazon EC2, or Lambda when the scenario has containers |
| "run code in response to events", "pay only when code runs" | AWS Lambda | Amazon EC2, billed while it waits |
| "runs for several hours" | Fargate, Batch or EC2 | AWS Lambda, which has a time limit |
| "upload code and let AWS handle deployment, scaling and load balancing" | AWS Elastic Beanstalk | AWS CloudFormation |
| "simple", "predictable monthly price", "small business website" | Amazon Lightsail | Amazon EC2 |
| "AWS services in our own data center" | AWS Outposts | Local Zones or AWS Direct Connect |

First ask whether the scenario has containers. Then ask who should look after the servers.

```exam-question
{
  "task": "3.3",
  "stem": "A company has packaged its order system as container images and wants to run it on AWS. The team does not want to choose, patch or scale any servers, and it has no experience with Kubernetes. Which combination fits BEST?",
  "cues": ["container images", "does not want to choose, patch or scale any servers", "no experience with Kubernetes"],
  "options": [
    { "text": "Amazon EKS on Amazon EC2 instances", "why": "Wrong on both counts. EKS is Kubernetes, which the team doesn't know, and EC2 instances are servers it would have to patch and scale." },
    { "text": "Amazon ECS on Amazon EC2 instances", "why": "ECS is the right orchestrator, but the team would still look after the EC2 instances under the containers." },
    { "text": "Amazon ECS on AWS Fargate", "correct": true, "why": "ECS runs containers without any Kubernetes knowledge, and Fargate supplies the compute with no servers for the team to manage." },
    { "text": "Amazon ECR on AWS Fargate", "why": "ECR only stores images. Something still has to decide which containers run, and that is the job of ECS or EKS." }
  ],
  "rule": "Two choices, not one: the orchestrator (ECS, or EKS for Kubernetes) and the compute (EC2, or Fargate for no servers)."
}
```

When nothing in the scenario runs all the time, look for the event.

```exam-question
{
  "task": "3.3",
  "stem": "An insurance company receives scanned claim forms in an Amazon S3 bucket at unpredictable times. Each new file must be checked by a small program that finishes in about 20 seconds. The company wants to pay nothing for compute while no files arrive. Which service should run the program?",
  "cues": ["Each new file", "about 20 seconds", "pay nothing for compute while no files arrive"],
  "options": [
    { "text": "AWS Lambda", "correct": true, "why": "A new file in S3 is an event that can start a Lambda function. It runs for 20 seconds, and with no files there are no runs and no compute charge." },
    { "text": "Amazon EC2", "why": "An instance would have to run all day to be ready for a file, and it is billed while it waits." },
    { "text": "AWS Elastic Beanstalk", "why": "Beanstalk sets up servers for an application that keeps running. Those servers cost money between files." },
    { "text": "Amazon Lightsail", "why": "Lightsail charges a fixed monthly price for a server, whether files arrive or not." }
  ],
  "rule": "Short work, started by an event, nothing to pay in between: AWS Lambda."
}
```

## Key takeaways

- A container packs a program with everything it needs, so it runs the same everywhere and is lighter than a virtual server.
- ECR stores container images, ECS is AWS's own orchestrator, and EKS is managed Kubernetes.
- Fargate is the serverless compute under ECS or EKS: you bring containers, and AWS looks after the servers.
- Lambda runs code when an event happens and bills for requests and running time. It suits short work, not jobs that run for hours.
- Batch is for many queued jobs, Lightsail for simple projects at a predictable price, Elastic Beanstalk for deploying a web application from its code, and Outposts for AWS inside your own data center.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.3",
  "stem": "A bank runs its applications on Kubernetes in its own data center. It wants to move them to AWS, keep its existing Kubernetes tools, and stop maintaining the Kubernetes control plane itself. Which AWS service should it use?",
  "cues": ["keep its existing Kubernetes tools", "stop maintaining the Kubernetes control plane"],
  "options": [
    { "text": "Amazon ECS", "why": "ECS also runs containers, but it is AWS's own orchestrator. The bank's Kubernetes tools wouldn't work with it." },
    { "text": "Amazon EKS", "correct": true, "why": "EKS is managed Kubernetes. Existing tools keep working, and AWS runs the control plane." },
    { "text": "Amazon ECR", "why": "ECR stores the container images. It doesn't run Kubernetes or any containers." },
    { "text": "Kubernetes installed on Amazon EC2 instances", "why": "The tools would keep working, but the bank would still maintain the control plane, which it wants to stop doing." }
  ],
  "rule": "Kubernetes in the scenario, managed by AWS: Amazon EKS."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A two-person company wants to deploy its Java web application on AWS. The founders want to upload the code and have servers, load balancing and scaling set up for them, but they also want to be able to look at and adjust those servers later. Which service should they use?",
  "cues": ["upload the code", "load balancing and scaling set up for them", "adjust those servers later"],
  "options": [
    { "text": "AWS Lambda", "why": "Lambda also starts from uploaded code, but it runs functions on servers you never see. There would be nothing to look at or adjust." },
    { "text": "AWS CloudFormation", "why": "CloudFormation creates resources from a template. The founders would first have to describe every server and load balancer themselves." },
    { "text": "Amazon ECR", "why": "ECR stores container images. It doesn't deploy a web application." },
    { "text": "AWS Elastic Beanstalk", "correct": true, "why": "Beanstalk takes the code and creates the servers, load balancer and scaling. The resources stay in the founders' account, where they can change them." }
  ],
  "rule": "Upload a web application and keep access to the servers it creates: AWS Elastic Beanstalk."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A research institute has a program that runs for about nine hours each night to process satellite data. It is packaged as a container, and the institute does not want to manage servers. Which statement describes the BEST choice?",
  "cues": ["about nine hours", "packaged as a container", "does not want to manage servers"],
  "options": [
    { "text": "AWS Fargate, because it runs containers for as long as needed without servers to manage", "correct": true, "why": "The program is already a container, and Fargate runs it for nine hours while AWS looks after the servers underneath." },
    { "text": "AWS Lambda, because it is serverless", "why": "Serverless is right, but a single run of a function has a time limit measured in minutes. Nine hours is far beyond it." },
    { "text": "Amazon EC2, because only EC2 can run for nine hours", "why": "EC2 could do it, but the institute would have to manage the instance. Containers on Fargate can run that long too." },
    { "text": "Amazon ECR, because it is made for containers", "why": "ECR stores container images. It has no compute to run them." }
  ],
  "rule": "Serverless and long-running: Fargate. Serverless, short and started by an event: Lambda."
}
```
