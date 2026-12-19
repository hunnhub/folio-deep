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
