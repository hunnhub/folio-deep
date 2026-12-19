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
