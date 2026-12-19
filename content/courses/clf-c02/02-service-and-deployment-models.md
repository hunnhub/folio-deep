---
title: "IaaS, PaaS, SaaS, and where the cloud runs"
description: "How much you still manage under IaaS, PaaS and SaaS, the three deployment models the exam names (cloud, hybrid, on premises), and where Outposts, Direct Connect and VPN fit."
section: "Cloud Concepts"
order: 2
---

Picture a bakery chain with forty shops. It needs email for its staff, an online ordering site that its two developers wrote, and tills in every shop. All three can use the cloud, but not in the same way.

Nobody at the bakery wants to run a mail server, so it signs up for web-based email and simply uses it. The ordering site is the bakery's own code, so it needs somewhere to run: the developers can rent a bare virtual server and set up everything on it, or hand their code to a service that runs it for them. And the tills must keep taking payments when a shop's internet connection drops, so part of that system stays in the shops and syncs with the cloud when it can.

Every cloud setup answers the same two questions, and the exam asks both. How much of the work do you still do yourself? And where does it run?

> [!IDEA]
> The service model (IaaS, PaaS or SaaS) says how much you still manage; the deployment model (cloud, hybrid or on premises) says where it runs.

## How much do you still manage?

Every application sits on a stack of layers. At the bottom is a building with power and cooling. On top of it come the network, the physical servers and disks, and **virtualization**, the software that splits one physical server into several virtual ones. Then the operating system, the **runtime** your code needs (such as Java or Node.js), your application, and at the very top your data and the people allowed to reach it. Someone manages every layer. The only question is who.

![Four stacks of eight layers, from data and access at the top down to the building at the bottom. On premises you manage all eight. With IaaS, such as Amazon EC2, you manage everything from the operating system up. With PaaS, such as AWS Elastic Beanstalk, you manage your application and data. With SaaS, such as web-based email, you manage only your data and who can access it. A terracotta line marks the boundary and climbs from left to right.](/learn/clf-c02/02-responsibility-stack.svg)

Read the picture from left to right and watch the terracotta line climb. Each step hands more layers to the provider.

On premises, the world of lesson 01, you manage all eight layers, down to the electricity bill.

**Infrastructure as a service (IaaS)** is what AWS calls the basic building blocks of cloud IT: computers, storage and networking that you rent. Amazon EC2, which rents out virtual servers, is the standard example. AWS runs the building, the hardware and the virtualization. From the operating system up, the server is yours: you pick the image it starts from, patch the operating system, install the runtime and deploy your code. IaaS gives you the most control and the most work, and it is the closest thing to running your own servers.

**Platform as a service (PaaS)** takes the underlying infrastructure, usually the hardware and the operating systems, off your hands, so you can focus on deploying and running your application. AWS Elastic Beanstalk is AWS's example: you upload your code, and Beanstalk creates the servers, sets up load balancing and scaling, watches their health and keeps the platform updated. You still own the code and the data.

**Software as a service (SaaS)** is a complete product, run and managed by the provider. You don't think about servers or code at all, only about how you use the software. AWS's own example is web-based email. Inside AWS, Quick Sight, the dashboards part of Amazon Quick (lesson 26), works this way: you sign in, connect your data and build charts. AWS Marketplace also sells SaaS products from other companies.

Notice that the top layer never changes hands. Even with SaaS, your data and who can reach it stay yours: the email provider runs the mail servers, but you decide who gets an account and what gets stored. The exam asks how responsibilities shift between services such as Amazon EC2, Amazon RDS and AWS Lambda, and lesson 10 answers it by turning this same stack into the shared responsibility model for security.

> [!NOTE]
> On EC2 the operating system comes ready-installed in the image you launch, so it can look like AWS's job. It isn't. Once the server runs, updating and patching that operating system is yours, and the exam likes to test it.

## Choosing a service model

Moving right on the stack trades control for convenience. Every layer the provider takes is one fewer for you to patch, scale and keep running at 3 a.m., and also one fewer you can tune. Neither end is better. The right model depends on what you need to control.

```concept-cards
{
  "title": "The cloud service models",
  "cards": [
    {
      "tag": "Most control",
      "name": "Infrastructure as a service (IaaS)",
      "body": "You rent servers, storage and networking. AWS runs the hardware and the virtualization; you manage the operating system and everything above it. Example: Amazon EC2.",
      "cues": ["control of the operating system", "install custom software", "virtual servers"],
      "not": "PaaS, where AWS also runs the operating system and you bring only your code."
    },
    {
      "tag": "Bring your code",
      "name": "Platform as a service (PaaS)",
      "body": "AWS runs the servers, the operating system and the runtime, including scaling and updates. You deploy your code and manage your data. Example: AWS Elastic Beanstalk.",
      "cues": ["upload the code", "without managing servers", "focus on the application"],
      "not": "SaaS, where the application itself belongs to the provider, not to you."
    },
    {
      "tag": "Just use it",
      "name": "Software as a service (SaaS)",
      "body": "A finished application, run and managed by the provider. You manage only your data and who can use it. Examples: web-based email, Quick Sight dashboards.",
      "cues": ["ready-to-use application", "no code to write", "pay per user"],
      "not": "PaaS, which still runs code that you wrote."
    }
  ]
}
```

The exam rarely asks you to name a model outright. More often it asks which option has the **least operational overhead**: the least ongoing work to run, patch and scale. The answer is usually the option highest up the stack that still meets the requirement. The reverse holds too: if a requirement says the company must control the operating system, or install its own software on the server, only IaaS will do.

Many AWS services sit high on the stack without carrying a label. Amazon RDS runs a database for you, including installing and patching the database software. AWS Lambda runs your code with no servers for you to manage. Lessons 20 and 23 cover them; for now, notice that they win "least operational overhead" questions for the same reason PaaS does.

> [!NOTE]
> Exam guide v1.3 lists deployment models as a skill, but it never names IaaS, PaaS or SaaS. Learn the stack for what it explains: every "least operational overhead" question, and the shared responsibility model in lesson 10.

## Where it runs: cloud, hybrid, on premises

The second question is location. Exam guide v1.3 names three deployment models, and AWS defines each one in a few lines.

![Three panels. Cloud: the web, app and data parts all run in AWS, and the company's building runs no servers. Hybrid: web and app run in AWS, the data stays in the company's building, and a VPN or Direct Connect link joins the two. On premises: everything runs on virtualization in the company's own building, sometimes called a private cloud, and AWS is not used.](/learn/clf-c02/02-deployment-models.svg)

A **cloud** deployment runs every part of the application in the cloud. It was either built there from the start or moved there from older infrastructure. Other material calls this public cloud. It is the model that gets every advantage from lesson 01.

A **hybrid** deployment connects resources in the cloud with resources that are not in the cloud, most often a company's own data center. Companies choose it for practical reasons: some data must stay on site by law or contract, equipment on site needs answers within milliseconds, or a migration is happening in stages, so for a year half the systems live in each place. The bakery's tills, working in the shops and syncing with the cloud, are hybrid.

An **on-premises** deployment runs everything in the company's own data center. When the company uses virtualization and resource management tools to hand out virtual machines on request, AWS says this "is sometimes called the private cloud". It gives the company dedicated resources, but few of the cloud's benefits: it still buys hardware up front, guesses capacity and runs every layer itself. In most cases, AWS notes, it is the old way of running IT with virtualization added to use the hardware better.

> [!WARNING]
> Amazon VPC, the Virtual Private Cloud, has "private cloud" in its name, but it is your own private network inside AWS (lesson 24). An application in a VPC is a cloud deployment. A private cloud in the deployment-model sense is always in your own data center.

## Building a hybrid: VPN, Direct Connect and Outposts

A hybrid needs a way for your building and AWS to talk, and sometimes a piece of AWS inside your building. Three services cover this, and the exam uses all three, both as answers and as distractors.

![Your data center on the left and an AWS Region on the right. At the top, AWS Site-to-Site VPN, a dashed link that is encrypted, runs over the internet and is quick to set up. In the middle, AWS Direct Connect, a solid private line that avoids the internet and gives consistent speed. At the bottom, an AWS Outposts rack inside your data center: AWS hardware, run by AWS, linked back to its Region.](/learn/clf-c02/02-hybrid-options.svg)

A **VPN** (virtual private network) is an encrypted tunnel through a public network. **AWS Site-to-Site VPN** builds one between your network and your resources in AWS, over the internet. Because it reuses the internet connection you already have, it can be running quickly and at low cost. The catch is that its speed and reliability depend on the internet on any given day. Its sibling, AWS Client VPN, connects individual remote workers' devices instead of a whole office.

**AWS Direct Connect** is a dedicated network connection from your premises to AWS over private lines, so the traffic never touches the public internet. That gives more predictable network performance, and for large volumes it can lower data transfer costs. The catch is time: a physical circuit may have to be ordered through a telecom partner, so it takes longer to set up than a VPN. Many companies run both, with the VPN as a backup for Direct Connect.

**AWS Outposts** puts AWS's own racks or servers in your building. AWS describes it as a fully managed service that extends its infrastructure, services, APIs and tools to your site. AWS owns the hardware and operates, monitors and manages it as part of an AWS Region; you provide the space, power and network. You launch EC2 instances on it with the same console and APIs as in the cloud. Choose it when something must run on site, for very low latency to local equipment, for local data processing, or for data that must stay in the building, and you still want it to work like AWS.

An Outpost sits in your building, but the deployment is hybrid, not on premises: the hardware is AWS's, run by AWS, and connected back to its Region. Lesson 08 places Outposts among AWS's other infrastructure, and lesson 25 covers the network options in more depth.

## How the exam asks it

Questions on this lesson describe a requirement and ask for a service model, a deployment model or a hybrid service. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "control of the operating system", "install custom software on the server" | IaaS, such as Amazon EC2 | PaaS sounds easier, but it hides the operating system |
| "just deploy the code", "without managing servers or scaling" | PaaS, such as AWS Elastic Beanstalk | EC2 leaves the operating system and scaling to you |
| "ready-to-use application", "no code or infrastructure to manage" | SaaS | PaaS still needs your own code |
| "least operational overhead" | The option highest up the stack that still fits | Picking the option with the most control |
| "all parts run in AWS", "no data center of its own" | Cloud deployment | Calling a VPC a private cloud |
| "connect the data center to AWS", "some systems stay on site" | Hybrid deployment | Calling it on premises because part stays local |
| "virtualization in its own data center", "dedicated resources" | On premises (private cloud) | Amazon VPC, which runs in AWS |
| "AWS services in its own building", "very low latency on site" | AWS Outposts | Direct Connect, which connects but runs nothing on site |
| "dedicated private connection", "not over the public internet", "consistent performance" | AWS Direct Connect | Site-to-Site VPN, which uses the internet |
| "encrypted connection over the internet", "set up quickly" | AWS Site-to-Site VPN | Direct Connect, which takes longer to set up |

Here is the classic deployment-model question. Two answers each describe half of the scenario; find the one that describes all of it.

```exam-question
{
  "task": "3.1",
  "stem": "A hospital must keep patient records in its own data center to meet local rules. It wants to run its new appointment website on AWS, and the website must read patient records from the data center over a private connection. Which deployment model does this describe?",
  "cues": ["in its own data center", "run its new appointment website on AWS"],
  "options": [
    { "text": "Cloud deployment, because the website runs on AWS", "why": "A cloud deployment runs every part of the application in the cloud. Here the patient records stay in the hospital's data center." },
    { "text": "On-premises deployment, because the records stay in the data center", "why": "On premises would mean nothing runs in the cloud, but the website runs on AWS." },
    { "text": "Hybrid deployment", "correct": true, "why": "Cloud resources (the website) are connected to resources outside the cloud (the records in the data center). That connection is what makes it hybrid." },
    { "text": "Private cloud, because the website runs in an Amazon VPC", "why": "A VPC is a private network inside AWS, so a website there is in the cloud. Private cloud as a deployment model means your own data center." }
  ],
  "rule": "Part in AWS, part in your own data center, connected: that is hybrid, whichever part is bigger."
}
```

Service-model questions usually hide behind a requirement word. Find the word, then the highest option on the stack that still fits.

```exam-question
{
  "task": "1.1",
  "stem": "A startup's two developers have written a web application. They want to run it on AWS with the LEAST operational overhead: no operating systems to patch and no scaling to set up. They will keep writing and updating the code themselves. Which option meets these requirements?",
  "cues": ["LEAST operational overhead", "no operating systems to patch", "keep writing and updating the code"],
  "options": [
    { "text": "Launch Amazon EC2 instances and install the application on them", "why": "EC2 is IaaS: the developers would patch each instance's operating system and set up scaling themselves. That is more overhead, not less." },
    { "text": "Deploy the application with AWS Elastic Beanstalk", "correct": true, "why": "Beanstalk is PaaS: they upload the code, and AWS runs the servers and operating systems, the scaling and the platform updates. They keep only the code and the data." },
    { "text": "Buy servers and run them in rented data center space", "why": "That is on premises: every layer, from the hardware to the operating system, stays with the startup. It is the most overhead of all." },
    { "text": "Replace the application with a SaaS product from AWS Marketplace", "why": "SaaS has the least overhead in general, but the developers want to keep their own application. A SaaS product would be someone else's software." }
  ],
  "rule": "Least operational overhead means the highest option on the stack that still meets the requirement. Keeping your own code rules out SaaS, so the answer is PaaS."
}
```

## Key takeaways

- IaaS, PaaS and SaaS differ in how much of the stack you still manage: everything from the operating system up with IaaS, your code and data with PaaS, and only your data and access with SaaS.
- Amazon EC2 is the standard IaaS example and AWS Elastic Beanstalk the PaaS example; on EC2, patching the operating system is always the customer's job.
- "Least operational overhead" points to the option highest up the stack that still meets the requirement.
- Exam guide v1.3 names three deployment models: cloud (everything in AWS), hybrid (cloud connected to resources outside it, usually your data center) and on premises (your own data center, sometimes called a private cloud).
- Site-to-Site VPN is an encrypted link over the internet that is quick to set up, Direct Connect is a dedicated private line with consistent performance, and Outposts runs AWS hardware, managed by AWS, inside your building.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "1.1",
  "stem": "A company is moving an application to AWS. Its security team must install a monitoring agent inside the operating system of every server and decide exactly when operating system patches are applied. Which cloud service model gives the company this control?",
  "cues": ["inside the operating system", "decide exactly when operating system patches are applied"],
  "options": [
    { "text": "Software as a service (SaaS)", "why": "With SaaS the provider runs the whole application and everything below it. The company never sees an operating system." },
    { "text": "Platform as a service (PaaS)", "why": "Taking the operating system off your hands is the point of PaaS. The provider keeps the platform patched, so there is no operating system for the team to manage." },
    { "text": "Serverless functions, such as AWS Lambda", "why": "Lambda runs your code with no server or operating system for you to manage, so there is nowhere to install the agent." },
    { "text": "Infrastructure as a service (IaaS)", "correct": true, "why": "With IaaS, such as Amazon EC2, the operating system is the customer's to manage, so the company can install agents and schedule patches itself." }
  ],
  "rule": "Any requirement to control or change the operating system points to IaaS, which on AWS means Amazon EC2."
}
```

```exam-question
{
  "task": "3.1",
  "stem": "A manufacturer's robots need responses from an application within a few milliseconds, and the factory's production data must not leave the building. The company wants to run the application with the same AWS services, APIs and tools it already uses in an AWS Region. Which AWS service meets these requirements?",
  "cues": ["within a few milliseconds", "must not leave the building", "same AWS services, APIs and tools"],
  "options": [
    { "text": "AWS Outposts", "correct": true, "why": "Outposts puts AWS-managed hardware in the factory, so the application runs on site with low latency, the data stays local, and it works like AWS." },
    { "text": "AWS Direct Connect", "why": "Direct Connect is a private line to AWS. The application would still run in a Region, so the data would leave the building." },
    { "text": "AWS Site-to-Site VPN", "why": "A VPN connects the factory to AWS over the internet. Nothing runs on site, and the data would travel to the Region." },
    { "text": "Amazon EC2 instances in the nearest AWS Region", "why": "Even a nearby Region is outside the building, so the data leaves it and every response makes a round trip." }
  ],
  "rule": "AWS services running inside your own building means Outposts. Direct Connect and VPN only connect you to AWS; they run nothing on site."
}
```

```exam-question
{
  "task": "3.1",
  "stem": "A consultant is explaining deployment models to a company that runs everything in its own data center today. Which statements are correct?",
  "options": [
    { "text": "A hybrid deployment connects cloud resources with resources outside the cloud, most often an on-premises data center.", "correct": true, "why": "This is AWS's definition of hybrid. The most common case links the cloud with a company's existing data center." },
    { "text": "Running the company's applications in an Amazon VPC would make it a private cloud deployment.", "why": "A VPC is a private network inside AWS, so applications there are a cloud deployment. The name is a trap." },
    { "text": "Virtualization software in the company's own data center can be described as a private cloud.", "correct": true, "why": "AWS says an on-premises deployment that uses virtualization and resource management tools is sometimes called the private cloud." },
    { "text": "A cloud deployment requires keeping a copy of every application on premises.", "why": "A cloud deployment runs every part of the application in the cloud. Nothing has to stay on premises." },
    { "text": "Installing AWS Outposts would make the deployment fully on premises, with no link to AWS.", "why": "An Outpost is AWS hardware, managed by AWS as part of a Region and connected back to it. That makes the deployment hybrid." }
  ],
  "rule": "Private cloud means your own data center. Anything running in AWS, VPC included, is cloud; the two connected together is hybrid."
}
```
