---
title: "The shared responsibility model"
description: "Who secures what on AWS: security of the cloud and security in the cloud, the controls AWS and you share, and how the line moves for Amazon EC2, Amazon RDS, AWS Lambda and Amazon S3."
section: "Security and Compliance"
order: 10
---

An online language school keeps its recorded lessons and its student list in Amazon S3. One Friday a developer, testing a new feature, changes a setting so that anyone with the link can read the files, and forgets to change it back. A month later the student list turns up on a forum. Nobody broke into an AWS data center, and nothing at AWS failed. The school's own setting let the data out.

Now turn it around. A disk that once held the school's recordings fails inside an AWS data center and is pulled from its server. Nobody at the school will ever see that disk, so making sure no one can read it cannot be the school's job.

Every security task in the cloud sits on one side of a line or the other. AWS calls the agreement that draws it the **shared responsibility model**, and it is the subject of the first task statement in the Security and Compliance domain, which is 30% of the exam.

> [!IDEA]
> AWS is responsible for security of the cloud and you are responsible for security in the cloud; the line between them moves with the service you choose, but your data and who can reach it are always yours.

## Security of the cloud, security in the cloud

Think of a well-run apartment building. The owner keeps guards at the entrance, maintains the wiring and the lifts, and fixes the roof. You rent an apartment. What you keep in it, who gets a key, and whether you lock your door are up to you. If you leave the door open and something goes missing, the guards downstairs did not fail.

AWS splits security the same way, in two phrases the exam uses word for word. **Security of the cloud** is AWS's part: protecting the infrastructure that runs all of its services, meaning the hardware, software, networking and facilities. **Security in the cloud** is yours. AWS's service guides put it in one sentence: "Your responsibility is determined by the AWS service that you use." The more of the stack you run yourself, the more you secure.

Some things never change sides, whichever service you pick:

| Always AWS's: security of the cloud | Always yours: security in the cloud |
| --- | --- |
| The data center buildings and who may enter them | Your data: what you store, how sensitive it is, which laws apply to it |
| Power, cooling and fire protection | Who can access it: users, roles and permissions, set in IAM |
| Servers, disks and network gear, including making old disks unreadable | Your configuration: firewall rules, network access, storage settings |
| The global network of Regions, Availability Zones and edge locations | Your encryption choices: what to encrypt, and how |
| The host operating system, the virtualization layer, and the software that runs each managed service | Everything you install or write, on any service that lets you |

Two terms in that table need a definition. When AWS runs a virtual server for you, the physical machine underneath has an operating system of its own, the **host operating system**, which runs the virtualization layer that [lesson 02](/learn/clf-c02/02-service-and-deployment-models) introduced. Inside your virtual server runs a second one, the **guest operating system**: the Linux or Windows you picked when you launched it. AWS's page draws the line exactly there. AWS manages everything "from the host operating system and virtualization layer down to the physical security of the facilities". The guest is on your side.

Why can the right-hand column never move to AWS? Because AWS can build a lock but cannot know who should hold the keys. A setting that makes files public is a leak in one company and the whole point in another, such as the images of a public website. So AWS gives you the controls and safe defaults, and the decision stays yours. New S3 buckets have blocked public access by default since April 2023, and new objects have been encrypted by default since January 2023. You can still turn the first off or choose a different kind of encryption, and then the result is yours. Lesson 11 teaches IAM, where you decide who can do what, and lesson 13 the encryption services.

AWS's half is checked by outside auditors as part of its compliance programs, and lesson 16 shows where to download their reports.

## Controls you inherit, controls you share

A **control** is a safeguard an auditor can check: locked doors, regular patching, staff who know a phishing email when they see one. AWS sorts every control into three kinds, and the exam asks which is which.

![Five controls split by a vertical line, AWS on the left and you on the right. Physical and environmental controls are inherited: AWS does all of it and you inherit it. Patch management, configuration management, and awareness and training are shared: AWS works on its infrastructure and its employees, you on your guest operating systems, databases, apps and employees. Zone security is customer-specific: only you do it.](/learn/clf-c02/10-three-kinds-of-control.svg)

**Inherited controls** are ones you receive whole from AWS. AWS's example is physical and environmental controls: you never guard a door or cool a server room, and when an auditor asks about them, the answer is AWS's.

**Shared controls** apply to both AWS's infrastructure and your part of it, but, in AWS's words, "in completely separate contexts or perspectives". Each side does the same kind of work on its own things. AWS names three:

- **Patch management.** AWS patches and fixes flaws within the infrastructure; you patch your guest operating systems and your applications.
- **Configuration management.** AWS maintains the configuration of its infrastructure devices; you configure your own guest operating systems, databases and applications.
- **Awareness and training.** AWS trains its own employees; you train yours.

Read "shared" carefully. It never means that AWS and you do one task together, or that either side can hand its half to the other. Keeping your staff trained is your responsibility, never AWS's, and you will never patch AWS's network switches. Each half belongs completely to one side.

**Customer-specific controls** are yours alone and depend on what you build. AWS's example is zone security: keeping certain data inside particular security environments, which only you can decide.

## How the line moves with the service

Back to the apartment building. Amazon EC2 is an unfurnished apartment: the building is secure, but you bring and maintain everything inside. Amazon RDS and AWS Lambda are serviced apartments: staff maintain the appliances, but you still decide who gets a key. The exam guide gives these three as its examples, and AWS's own page uses Amazon S3 as an example of the far end.

![Four services side by side, Amazon EC2, Amazon RDS, AWS Lambda and Amazon S3, with rows from data at the top to hardware at the bottom. Data and access are yours in every column, and virtualization and hardware are AWS's in every column. On EC2 the line sits low: you also manage your app, the software you add and the guest operating system. On RDS and Lambda it sits higher: AWS runs the database engine or the language runtime and the operating system. On S3 it sits highest: AWS runs the whole storage service.](/learn/clf-c02/10-line-by-service.svg)

The top two rows are yours in every column and the bottom two are AWS's in every column. Only the middle moves.

**Amazon EC2** rents you virtual servers. AWS's EC2 guide lists what stays with you: managing the guest operating system and the software on it, "including updates and security patches"; controlling network access with security groups; managing the credentials used to log in; and the IAM roles attached to the instance. A **security group** is a firewall AWS provides for each instance, in which you write the rules for what traffic may reach it (lesson 24 covers it in depth). AWS provides the feature; the rules are yours.

**Amazon RDS** runs a relational database for you. AWS's RDS guide compares the two services row by row: on EC2 the customer installs and patches both the operating system and the database software, and on RDS AWS does both. RDS does not even give you a login to the server underneath, so there is no operating system you could patch if you wanted to. What stays yours is everything in and around the database: its users and what they may do, who may manage the instance (IAM), which addresses can connect (security groups), whether the data is encrypted, and the data itself.

**AWS Lambda** runs your code without servers. AWS describes Lambda as managing the underlying infrastructure, "including server maintenance, capacity provisioning, scaling, and patching", and that includes the operating system and the language runtime, such as Python or Node.js. With the default settings, Lambda also applies runtime security updates to your functions. Yours are the code, the libraries you package with it, the permissions the function has and who may call it, and the data it handles.

**Amazon S3** is the far end. AWS calls it an abstracted service: AWS operates the infrastructure, the operating system and the platform, and you only store and fetch data through it. Yours are the objects, classifying them, managing access with IAM and bucket policies (access rules attached to a bucket), the encryption settings, and turning on logging such as AWS CloudTrail (lesson 15).

| Service | AWS takes care of | You take care of |
| --- | --- | --- |
| Amazon EC2 | Facilities, hardware, network, host OS, virtualization | Guest OS updates and patches, software you install, security groups, login credentials, IAM roles, data |
| Amazon RDS | All of that, plus installing and patching the OS and the database engine | Database users and permissions, IAM, security groups, encryption settings, data |
| AWS Lambda | All of that, plus the OS, the language runtime, capacity and scaling | Function code and its libraries, IAM permissions, data |
| Amazon S3 | The whole storage service, from the disks to the software | Objects, access (IAM and bucket policies), encryption settings, logging |

One rule of thumb explains the middle rows: whoever can log in to an operating system is responsible for patching it. On EC2 you hold the administrator login to the guest operating system, so its patches are yours. On RDS and Lambda nobody gives you that login, so AWS patches. And no row moves your data or access across: a managed service means AWS runs more of the machinery, never that AWS decides who gets in.

> [!NOTE]
> AWS also offers tools for your half of the work. Patch Manager, part of AWS Systems Manager (lesson 30), can patch a whole fleet of EC2 instances on a schedule. Using it is still your responsibility: AWS built the tool, but you decide to run it.

> [!WARNING]
> "Managed" never means "secured for you". An RDS database with a weak password and a security group open to the whole internet is the customer's breach, however well AWS patched the engine.

## How the exam asks it

Most questions on this lesson name a task and ask who owns it. These words decide them:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "patch the guest operating system" on EC2 | The customer | AWS, because AWS supplied the image the instance started from |
| "patch the database engine" or the OS of Amazon RDS | AWS | The customer, because it is the customer's database |
| the "operating system" or "runtime" of AWS Lambda | AWS | The customer, because it wrote the function |
| "physical security", "data center access", "disposing of storage devices" | AWS | Any option in which the customer does it |
| "customer data", "IAM users", "permissions", "whether to encrypt" | The customer | AWS, because IAM and encryption are AWS services |
| "security group rules", "bucket policy", "public access" | The customer | AWS, because the setting lives in an AWS service |
| "patch management", "configuration management", "training employees" | Shared: each side in its own layer | AWS training the customer's staff |
| "physical and environmental controls" | Inherited from AWS | Calling them shared |
| "managed service", "serverless" | More work moves to AWS, never data or access | Thinking AWS now secures everything |

Here is the classic version. The same flaw, two services, two different answers.

```exam-question
{
  "task": "2.1",
  "stem": "A company runs its web application on Amazon EC2 instances and keeps its data in an Amazon RDS DB instance. A serious security flaw is announced in a widely used operating system. Under the AWS shared responsibility model, who must patch the operating system of the EC2 instances, and the operating system under the RDS DB instance?",
  "cues": ["Amazon EC2 instances", "Amazon RDS DB instance", "patch the operating system"],
  "options": [
    { "text": "The company patches both.", "why": "Half right. RDS gives the customer no login to its operating system: AWS installs and patches it, along with the database engine." },
    { "text": "AWS patches both.", "why": "Half right. On EC2 the guest operating system is the customer's, including its updates and security patches." },
    { "text": "The company patches the EC2 instances; AWS patches the operating system under the RDS DB instance.", "correct": true, "why": "EC2 is the customer's from the guest operating system up. RDS is a managed database, and AWS patches the operating system and the engine beneath it." },
    { "text": "AWS patches the EC2 instances; the company patches the operating system under the RDS DB instance.", "why": "This is the model exactly backwards. The more managed service, RDS, is the one where AWS patches." }
  ],
  "rule": "EC2: you patch the guest OS. RDS: AWS patches the OS and the engine. Whoever can log in to the operating system patches it."
}
```

Multiple-response questions often list tasks and ask which belong to AWS. Sort each option by who can reach it.

```exam-question
{
  "task": "2.1",
  "stem": "A company is moving its applications from its own data center to AWS. Its security manager asks which security tasks AWS will take over under the AWS shared responsibility model. Which tasks are AWS's responsibility?",
  "cues": ["take over", "AWS's responsibility"],
  "options": [
    { "text": "Controlling who can physically enter the data center buildings", "correct": true, "why": "Physical security of the facilities is security of the cloud. The company inherits it completely." },
    { "text": "Creating user accounts and permissions for the company's staff", "why": "AWS provides IAM, but who gets which permission is always the customer's decision." },
    { "text": "Patching the host operating system and the virtualization layer of the physical servers", "correct": true, "why": "AWS manages everything from the host operating system and virtualization layer down to the facilities." },
    { "text": "Deciding whether the company's data is encrypted at rest", "why": "Encryption choices are the customer's. AWS offers the features and some defaults, but the decision about the data is the company's." },
    { "text": "Training the company's developers to write secure code", "why": "Awareness and training is a shared control: AWS trains its own employees, and the company trains its own." }
  ],
  "rule": "AWS takes over the buildings and the machinery up to the virtualization layer. People, permissions and decisions about data stay with you."
}
```

## Key takeaways

- AWS is responsible for security of the cloud: the facilities, the hardware, the global network, the host operating system and virtualization layer, and the software that runs its managed services.
- You are responsible for security in the cloud, and with every service your data, who can access it, your configuration and your encryption choices stay yours.
- Patch management, configuration management, and awareness and training are shared controls that each side performs in its own layer, while physical and environmental controls are inherited from AWS.
- On Amazon EC2 you patch the guest operating system and write the security group rules; on Amazon RDS AWS patches the operating system and the database engine; on AWS Lambda AWS runs the operating system and the runtime; on Amazon S3 AWS runs the whole storage service.
- A more managed service moves more work to AWS, but it never moves your data or the decision about who can reach it.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "2.1",
  "stem": "A team moves a nightly reporting job from an Amazon EC2 instance to AWS Lambda. Which security task does the team still own after the move?",
  "cues": ["AWS Lambda", "still own"],
  "options": [
    { "text": "Applying security patches to the operating system that runs the function", "why": "Lambda manages the servers and their operating system, including patching. That moved to AWS with the job." },
    { "text": "Giving the function only the permissions it needs to read the report data", "correct": true, "why": "The function's permissions, set in IAM, are the customer's on every service, along with its code and its data." },
    { "text": "Replacing failed hardware in the servers that Lambda runs on", "why": "Hardware is always AWS's, on EC2 as much as on Lambda." },
    { "text": "Adding servers when the number of reports grows", "why": "Lambda provisions capacity and scales by itself. There are no servers for the team to add." }
  ],
  "rule": "With Lambda, AWS runs the servers, the operating system and the runtime. Your code, its permissions and your data stay yours."
}
```

```exam-question
{
  "task": "2.1",
  "stem": "An employee at a retail company gave away a password in reply to a phishing email. The company's managers say AWS should have trained their staff, because the company runs on AWS. How does the AWS shared responsibility model treat awareness and training?",
  "cues": ["trained their staff", "awareness and training"],
  "options": [
    { "text": "It is an inherited control: AWS provides security training for every customer's employees.", "why": "AWS's example of an inherited control is physical and environmental controls. Training a customer's staff is never AWS's responsibility." },
    { "text": "It is AWS's responsibility, because the password belonged to an AWS account.", "why": "The company's users, and how they behave, are security in the cloud. The account being on AWS does not move that." },
    { "text": "It is a customer-specific control in which AWS has no part.", "why": "AWS does do half of it, by training its own employees. That makes it shared, not customer-specific." },
    { "text": "It is a shared control: AWS trains its own employees, and the company trains its own.", "correct": true, "why": "This is how AWS describes awareness and training: the same kind of work, done by each side for its own people." }
  ],
  "rule": "Shared controls are split by whose people or systems they touch: AWS trains AWS staff, you train yours."
}
```

```exam-question
{
  "task": "2.1",
  "stem": "A media company stores millions of video files in Amazon S3. Under the AWS shared responsibility model, which task is AWS's responsibility?",
  "cues": ["Amazon S3", "AWS's responsibility"],
  "options": [
    { "text": "Keeping the disks, servers and software that run the S3 service secure and patched", "correct": true, "why": "S3 is an abstracted service: AWS operates the infrastructure, the operating system and the platform." },
    { "text": "Writing the bucket policies that decide who can read the videos", "why": "Access to the company's data is always the customer's to set, with IAM and bucket policies." },
    { "text": "Choosing which kind of encryption protects the videos at rest", "why": "S3 encrypts new objects by default, but choosing or changing the kind of encryption is the customer's setting." },
    { "text": "Deciding which employees may delete videos", "why": "Who may do what is an IAM permission, and permissions are always the customer's." }
  ],
  "rule": "S3 is AWS's machinery from end to end. What is stored in it and who may touch it are yours."
}
```
