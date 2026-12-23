---
title: "EC2 fundamentals"
description: "What an Amazon EC2 instance is, what you choose when you launch one, the five instance families and how to match a workload to one, and when a managed service is the better answer."
section: "Compute"
order: 18
---

A small animation studio has four jobs for a computer. Its website shows trailers to a few thousand visitors a day. Every night it converts the finished films into a dozen formats for phones, televisions and cinemas, which keeps the processors busy until morning. Its asset library is a database that has to sit entirely in memory, or a search takes minutes. And two of its artists are training an image model on their own drawings.

In the office, that would be four machines, four invoices and a cupboard that gets very warm. On AWS it is four choices from a menu. Each job gets a virtual server shaped for it, running within minutes and billed by the second. The menu is called Amazon EC2, and the exam checks whether you can order from it.

> [!IDEA]
> An EC2 instance is a rented virtual server. The image you start it from decides its software, the instance type decides its hardware, and everything from the operating system up is yours to look after.

## What you choose when you launch a server

**Amazon Elastic Compute Cloud (Amazon EC2)** rents out virtual servers, and each one is called an **instance**. In the data center, AWS divides a physical server into several instances with software, the virtualization layer that [lesson 10](/learn/clf-c02/10-shared-responsibility) put on AWS's side of the line. Each instance behaves like a computer of its own, with its own operating system, and you can log in to it.

Launching one means answering six questions.

![Six choices lead to one running EC2 instance. The two that matter most are the AMI, which decides the software it starts with, and the instance type, which decides the hardware. The other four are the network and Availability Zone, the security group that acts as its firewall, the key pair used to log in, and the storage attached to it.](/learn/clf-c02/18-launching-an-instance.svg)

The two at the top decide almost everything, and they are the two the exam asks about.

An **Amazon Machine Image (AMI)** is the template an instance starts from: the operating system, plus any software installed on top of it. You can pick one that AWS provides, a public one, one that somebody shared with you, or a ready-made product from AWS Marketplace, such as a firewall with everything preinstalled. You can also make your own. Set up one instance exactly as you like it, create an AMI from it, and that AMI starts one identical copy or a hundred. An AMI belongs to one Region, so to launch the same server in a second Region you copy the AMI there first.

The **instance type** is the hardware: how much processor, memory, storage and network the instance gets. It has a section of its own below.

The other four are quicker to answer:

- **Where it runs.** You place the instance in your network and so in one Availability Zone. It fails with that zone, which is why [lesson 08](/learn/clf-c02/08-global-infrastructure) wanted instances in at least two.
- **Who may connect.** The security group is the instance's firewall: which addresses and ports can reach it.
- **How you log in.** A **key pair** proves who you are. AWS keeps the public key on the instance, and you keep the private key somewhere safe.
- **Where data lives.** An Amazon EBS volume is a disk that keeps its data when the instance stops. An instance store is a temporary disk that loses its data then. Lesson 22 compares them.

Once it runs, an instance is in one of three states you need to know, because each is billed differently.

| State | What it means | Billed for the instance? |
| --- | --- | --- |
| Running | On and ready, whether busy or idle | Yes, by the second with a one-minute minimum |
| Stopped | Shut down, but you can start it again | No, though its EBS volumes are still billed for storage |
| Terminated | Deleted for good | No |

Look at the first row again: AWS bills a running instance even if nobody connects to it. A test server left on over a long weekend costs as much as a busy one. That is the server version of leaving the lights on, and it is why [lesson 04](/learn/clf-c02/04-cloud-economics) turned office-hours servers off at night.

> [!TIP]
> Stop and terminate sound alike and are not. Stop is switching a computer off: you can start it tomorrow, or change its instance type while it is off. Terminate is giving the computer back.

## Five families, five bottlenecks

AWS offers hundreds of instance types. You never compare hundreds, because they come in families, and one question picks the family: **what would this job run out of first?** The part that runs out first is the bottleneck, and each family has more of one part.

![Five instance types drawn to scale by what they contain. A compute optimized c7g.large has 2 vCPUs and 4 GiB of memory. A general purpose m7g.large has 2 vCPUs and 8 GiB. A memory optimized r7g.large has 2 vCPUs and 16 GiB. A storage optimized i7i.large has 2 vCPUs, 16 GiB and its own fast local disk. An accelerated computing g6.xlarge has 4 vCPUs, 16 GiB and a GPU.](/learn/clf-c02/18-instance-families.svg)

Compare the first three rows. All three have two **vCPUs** (virtual CPUs, the unit EC2 counts processors in) of the same processor. What changes is the memory next to them: 4, 8 or 16 GiB. The compute optimized one is for work that needs processing power and little memory. The memory optimized one is the reverse. General purpose sits between them. The last two rows add a part the others lack: fast disks inside the server, or a graphics processor.

Here is each family with AWS's own examples, which are also the exam's.

```concept-cards
{
  "title": "The five instance families",
  "cards": [
    {
      "tag": "A bit of everything",
      "name": "General purpose",
      "body": "A balance of compute, memory and networking. The starting point when no single part stands out: web servers, code repositories, small and medium databases.",
      "cues": ["balance of resources", "web servers", "small databases", "varied workloads"],
      "not": "Compute optimized, unless the scenario says the processor is the limit."
    },
    {
      "tag": "Processor",
      "name": "Compute optimized",
      "body": "High-performance processors for work limited by computing power: batch processing, media transcoding, dedicated game servers, scientific models.",
      "cues": ["CPU-intensive", "compute-bound", "batch processing", "media transcoding"],
      "not": "Accelerated computing, which adds GPUs or other special chips."
    },
    {
      "tag": "Memory",
      "name": "Memory optimized",
      "body": "Lots of memory for each processor, for work that keeps large data sets in memory: in-memory databases, caches, real-time analytics of big data.",
      "cues": ["large data sets in memory", "in-memory database", "real-time processing"],
      "not": "Storage optimized, where the data sits on fast local disks instead."
    },
    {
      "tag": "Local disks",
      "name": "Storage optimized",
      "body": "Fast disks inside the server for heavy reading and writing of very large data sets: high-throughput databases, data processing, data streaming.",
      "cues": ["high sequential read and write", "local storage", "low-latency random I/O"],
      "not": "Memory optimized. Listen for reading and writing to disk, not holding data in memory."
    },
    {
      "tag": "Special chips",
      "name": "Accelerated computing",
      "body": "Hardware accelerators, such as GPUs, that do certain calculations far faster than a processor: machine learning, graphics, matching patterns in data.",
      "cues": ["GPU", "machine learning training", "graphics processing", "hardware accelerator"],
      "not": "Compute optimized, which is ordinary processors, only faster ones."
    }
  ]
}
```

Now the studio can order. The website is an ordinary web server: general purpose. Converting films is media transcoding, limited by the processor: compute optimized. The asset library must fit in memory: memory optimized. Training the image model needs a GPU: accelerated computing. If the studio later searched years of raw footage straight from disk, that would be storage optimized.

The family comes first and the size second. Within a family you pick the smallest size that does the job, and since resizing takes minutes, you can start small and measure. That is rightsizing, from lesson 04.

> [!NOTE]
> An instance type's name can be read. In `m7g.large`, `m` is the family (general purpose), `7` the generation, `g` an option (here AWS's own Graviton processor) and `large` the size. AWS also lists a sixth family, HPC optimized, for very large simulations. The exam asks you to match workloads to families, never to decode a name.

## EC2 or a managed service

EC2 gives you the most control of any AWS compute service, and the most work. You patch the operating system, install and update the software, plan for failures and decide how many instances to run. For many jobs AWS has a service that takes most of that over. A large share of compute questions ask, one way or another, which of the two a company should use.

| The job | On EC2 you would | The managed way | What AWS takes over |
| --- | --- | --- | --- |
| A relational database | Install, patch and back up the database yourself | Amazon RDS (lesson 23) | Operating system and database patching, backups |
| A web application | Set up servers, scaling and load balancing | AWS Elastic Beanstalk | Creating and connecting those parts from your code |
| Code that runs when something happens | Keep a server waiting for work | AWS Lambda (lesson 20) | The servers, their scaling and their patching |
| Containers | Run and patch the servers under them | AWS Fargate (lesson 20) | The servers under the containers |

EC2 is the right answer when the scenario needs something only a server of your own can give:

- **Control of the operating system**, such as a certain version, a kernel setting or a security agent.
- **Software a managed service doesn't support**, such as a packaged business application or an unusual database extension.
- **An existing application moved as it is**, the rehost strategy from [lesson 06](/learn/clf-c02/06-migration-and-caf).

If none of those appears and the question says "least operational overhead" or "without managing servers", the managed service wins, even though EC2 could do the job. "Could do it" is what makes EC2 such a good wrong answer.

EC2 also has several ways to pay, from On-Demand to Spot, which can cut the bill by more than half. They are a Billing topic, and lesson 32 covers them.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "web servers", "balance of compute, memory and networking" | General purpose | Compute optimized, because every server computes |
| "CPU-intensive", "batch processing", "media transcoding" | Compute optimized | Accelerated computing, which is for GPUs and special chips |
| "large data sets in memory", "in-memory database" | Memory optimized | Storage optimized, which reads from disk |
| "high sequential read and write to local storage" | Storage optimized | Memory optimized, because both handle "large data sets" |
| "GPU", "machine learning training", "graphics" | Accelerated computing | Compute optimized |
| "preconfigured template", "launch identical servers" | An AMI | A key pair or a security group, which carry no software |
| "control of the operating system", "install custom software" | Amazon EC2 | A managed service, which hides the server |
| "least operational overhead" | A managed service | Amazon EC2, which could also do it |

In family questions, two families often handle "large data sets". Ask where the data is while it is being used.

```exam-question
{
  "task": "3.3",
  "stem": "A bank checks every card payment for fraud against a 200 GB data set that must stay in memory, so that each check takes a few milliseconds. Monitoring shows that the processors are mostly idle and the local disks are barely used. Which EC2 instance family is the MOST appropriate?",
  "cues": ["data set that must stay in memory", "processors are mostly idle"],
  "options": [
    { "text": "Compute optimized", "why": "These have little memory for each processor. The processors here are mostly idle, so more computing power would solve a problem the bank does not have." },
    { "text": "Storage optimized", "why": "Tempting because of the large data set, but this family is for reading and writing data on fast local disks. The bank's disks are barely used." },
    { "text": "Memory optimized", "correct": true, "why": "The job runs out of memory first. Memory optimized instances give the most memory per processor, for workloads that process large data sets in memory." },
    { "text": "Accelerated computing", "why": "Nothing in the scenario needs a GPU or another special chip. The bank would pay for hardware that stays unused." }
  ],
  "rule": "Find what the job runs out of first. Data held in memory: memory optimized. Data read from local disks: storage optimized."
}
```

The other common question is about control. One sentence in the scenario usually rules the managed services out.

```exam-question
{
  "task": "3.3",
  "stem": "A company is moving its accounting software to AWS. The vendor supports it only on one version of Windows Server, and the company's administrators must install a licensing driver in the operating system. Which AWS service should the company use?",
  "cues": ["one version of Windows Server", "install a licensing driver in the operating system"],
  "options": [
    { "text": "AWS Lambda", "why": "Lambda runs your own code and hides the operating system completely, so there is nowhere to install a driver." },
    { "text": "Amazon EC2", "correct": true, "why": "On EC2 the company chooses the operating system through the AMI and has administrator access to it, so it can install the driver and keep the version the vendor supports." },
    { "text": "Amazon RDS", "why": "RDS runs databases. It is not a place to install a business application, and it gives no access to the server's operating system." },
    { "text": "AWS Fargate", "why": "Fargate runs containers without showing you the servers under them. The administrators could not install a driver in the server's operating system." }
  ],
  "rule": "A requirement about the operating system itself points to EC2. Managed and serverless services hide it."
}
```

## Key takeaways

- An EC2 instance is a virtual server that runs in one Availability Zone, and you look after everything from its operating system up.
- An AMI is the software template: use one to launch many identical instances, get one from AWS or AWS Marketplace, and copy it to use it in another Region.
- The instance type is the hardware, and its family follows from what the job runs out of first: processor, memory, local disks, special chips, or nothing in particular.
- A running instance is billed even when idle; a stopped one is not, but its EBS storage is; a terminated one is gone.
- Choose EC2 when you need control of the operating system or software a managed service doesn't support; choose the managed service when the question asks for the least operational overhead.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.3",
  "stem": "An administrator has spent a day setting up one EC2 instance with the company's security agent, monitoring tools and web application. The company now needs 40 more servers in the same Region that are set up exactly the same way. What should the administrator do?",
  "cues": ["set up exactly the same way"],
  "options": [
    { "text": "Create an AMI from the instance and launch the 40 instances from it", "correct": true, "why": "An AMI captures the operating system and the installed software. Every instance launched from it starts out identical to the first." },
    { "text": "Launch 40 instances with the same key pair", "why": "A key pair only proves who may log in. It carries no software, so the 40 servers would still have to be set up by hand." },
    { "text": "Launch 40 instances with the same security group", "why": "A security group is a set of firewall rules. It decides who can reach the servers, not what is installed on them." },
    { "text": "Change the instance to a much larger instance type", "why": "That makes one bigger server, which is vertical scaling. The company needs 40 more servers." }
  ],
  "rule": "Same software on many servers: launch them from one AMI."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A studio runs dedicated servers for a fast multiplayer game on general purpose EC2 instances. In every match the processors reach 100% and players notice delays, while more than half of the memory stays free. Which instance family would fit BEST?",
  "cues": ["dedicated servers for a fast multiplayer game", "processors reach 100%"],
  "options": [
    { "text": "Memory optimized", "why": "More than half of the memory is already free. Adding more would cost money and change nothing for the players." },
    { "text": "Storage optimized", "why": "Fast local disks help with heavy reading and writing of large data sets. Nothing here is waiting for a disk." },
    { "text": "Accelerated computing", "why": "The game's graphics are drawn on the players' own machines. The server runs ordinary code, which a GPU would not speed up." },
    { "text": "Compute optimized", "correct": true, "why": "The processor is the bottleneck and memory is not. AWS names dedicated game servers as a typical compute optimized workload." }
  ],
  "rule": "Processor at its limit and memory to spare: compute optimized."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A developer stops a test EC2 instance every evening and starts it again in the morning. The instance keeps its data on an Amazon EBS volume. What is the company charged for overnight, while the instance is stopped?",
  "cues": ["Amazon EBS volume", "while the instance is stopped"],
  "options": [
    { "text": "Instance usage, at the normal rate", "why": "Instance usage is billed while an instance runs. Stopping it ends those charges." },
    { "text": "Storage for the EBS volume", "correct": true, "why": "The volume keeps the data for the morning, so its storage is billed whether or not the instance is running." },
    { "text": "Nothing, because the instance is off", "why": "Half right. The instance itself costs nothing while stopped, but its EBS volume still stores data and is still billed." },
    { "text": "Instance usage, at a reduced rate for stopped instances", "why": "There is no reduced rate. A stopped instance has no instance charge at all; only its storage is billed." }
  ],
  "rule": "Stopped: no instance charge, but the EBS volume is still billed. Terminated: the instance is gone."
}
```
