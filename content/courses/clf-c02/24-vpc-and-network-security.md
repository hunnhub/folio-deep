---
title: "Your own network: VPC and its security"
description: "What an Amazon VPC is, how subnets, route tables, internet gateways and NAT gateways work together, and how security groups differ from network ACLs."
section: "Networking"
order: 24
---

A chain of animal clinics puts its booking website on AWS. There are two servers. One shows the website, and anybody in the world should be able to reach it. The other holds the database with every pet, every owner and every unpaid bill, and nobody in the world should be able to reach it, except the first server.

In a real building this would be easy. The website stands at the reception desk, near the front door. The database stands in a back room without a door to the street. Visitors talk to reception, and only the staff walk to the back.

Amazon VPC lets you build exactly that, out of settings instead of walls. The words around it sound technical (subnet, gateway, route table, ACL), but each one is a part of that building.

> [!IDEA]
> A VPC is your private network in AWS. Public subnets have a route to the internet, private subnets don't. A security group guards each server, and a network ACL guards each subnet.

## A network of your own

**Amazon Virtual Private Cloud (Amazon VPC)** gives you a network in AWS that is yours alone. Nothing gets in or out unless you set it up. You create a VPC in one Region, and it reaches across all the Availability Zones of that Region. When you launch an EC2 instance or an RDS database, you place it in a VPC. New accounts already have a simple one in each Region, so that beginners can start.

Inside the VPC you divide the space into **subnets**. A subnet is a range of the VPC's IP addresses, and each one sits in exactly **one** Availability Zone. There are two kinds:

- A **public subnet** has a direct route to the internet. It is the reception.
- A **private subnet** has none. It is the back room.

![A VPC in one Region with two Availability Zones. Each zone has a public subnet with a web server and a private subnet with a database. An internet gateway on the edge of the VPC connects the public subnets with users on the internet. A NAT gateway in a public subnet lets the private servers fetch updates from the internet, while nobody on the internet can start a connection to them.](/learn/clf-c02/24-two-tier-vpc.svg)

This is the most common design on AWS, and it is worth being able to draw from memory. Web servers sit in public subnets, databases in private ones, and everything exists twice, in two Availability Zones, so that a failed zone doesn't take the clinics offline.

A subnet can't span two zones. If the exam asks how to survive the failure of a zone, the answer includes subnets in at least two of them.

## Doors and signposts

What makes a subnet public? Not its name, and not a switch. It is public because its **route table** says so. A route table is a list of signposts: traffic for this address goes that way. Every subnet follows one. If the list has a line that sends internet traffic to an internet gateway, the subnet is public.

| Part | In the building | What it does |
| --- | --- | --- |
| **Internet gateway** | The front door | Connects the VPC with the internet, in both directions |
| **Route table** | The signposts | Decides where traffic from a subnet goes |
| **NAT gateway** | A door that opens only from inside | Lets private servers start connections to the internet, and lets nobody start one to them |

The NAT gateway answers a question that comes up on the second day. The database server is in a private subnet, which is right. But it needs security updates, and those are on the internet. So its traffic is sent to a **NAT gateway** in the public subnet, which fetches the update on its behalf. Replies come back the same way. A stranger who tries to start a connection from outside finds no way in.

The VPC itself is free, and so is the internet gateway. A NAT gateway is billed by the hour and by the amount of data, so it often turns up as a surprise on the bill.

> [!TIP]
> Ask who starts the conversation. If people on the internet do, you need an internet gateway and a public subnet. If only your private servers do, you need a NAT gateway.

## Two guards: security groups and network ACLs

Being in a public subnet means that a server can be reached. It doesn't mean that everybody may talk to it. Two kinds of firewall decide that, and telling them apart is one of the safest points in this domain.

A **security group** is the guard at each server's own door. It lists what is allowed in and out. It has only "allow" rules, so everything you don't mention is refused. A rule can even name another security group. The clinics' database accepts connections from the web servers' security group and from nothing else.

A **network access control list (network ACL)** is the guard at the entrance to a whole subnet. It checks everything that enters or leaves. Its rules can **allow or deny**, and it reads them in order of their numbers and stops at the first that matches. That makes it the right tool when you want to shut out one particular address.

![A request on its way to a web server passes two guards. The first is the network ACL at the edge of the subnet: it can allow or deny, and it checks the reply again on the way out because it is stateless. The second is the security group around the server: it has only allow rules, and it lets the reply out by itself because it is stateful.](/learn/clf-c02/24-two-guards-of-a-subnet.svg)

The last difference has two odd names. A security group is **stateful**: it remembers. If it let a request in, the reply may leave without another rule. A network ACL is **stateless**: it forgets at once. The reply is a stranger to it, so you need one rule for the way in and another for the way out.

| | Security group | Network ACL |
| --- | --- | --- |
| Guards | An instance | A subnet |
| Rules | Allow only | Allow and deny |
| Replies | Allowed automatically (stateful) | Need their own rule (stateless) |
| Order | All rules are looked at together | By number, first match wins |
| When you first use it | A new group lets nothing in | The default one lets everything through |
| Use it to | Say who may talk to this server | Block an address for the whole subnet |

> [!WARNING]
> A security group has no deny rules. If a question asks how to **block** a certain IP address, the security group is the wrong answer, however familiar it feels. The network ACL can do it.

The exam guide names a third helper here. **Amazon Inspector**, from [lesson 14](/learn/clf-c02/14-threat-detection-and-protection), blocks nothing. It scans your EC2 instances for software with known weaknesses and for ports that can be reached from the internet without need. The two guards enforce your rules, and Inspector tells you when the rules leave a gap.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "isolated virtual network", "own IP address range" | Amazon VPC | AWS Direct Connect, which is a line to AWS |
| "range of IP addresses in one Availability Zone" | Subnet | VPC, which spans the zones of a Region |
| "connect a VPC to the internet" | Internet gateway | NAT gateway |
| "private instances download updates", "no inbound connections" | NAT gateway | Internet gateway |
| "firewall for an instance", "stateful" | Security group | Network ACL |
| "firewall for a subnet", "stateless" | Network ACL | Security group |
| "block" or "deny" a specific IP address | Network ACL | Security group, which can't deny |
| "where traffic from a subnet is directed" | Route table | Amazon Route 53, which answers DNS questions |
| "check instances for unintended network exposure" | Amazon Inspector | Security group |

Instance or subnet, allow or deny, remembers or forgets: one of these three is in nearly every firewall question.

```exam-question
{
  "task": "3.5",
  "stem": "A company sees repeated attacks on its web servers from one IP address. The servers are spread over a single subnet in an Amazon VPC. The company wants to block this address for every resource in the subnet. What should it use?",
  "cues": ["block this address", "every resource in the subnet"],
  "options": [
    { "text": "A security group rule that denies the address", "why": "Security groups have no deny rules. They can only list what is allowed." },
    { "text": "A network ACL rule that denies the address", "correct": true, "why": "A network ACL guards the whole subnet and can deny traffic, so one rule shuts the address out for everything inside." },
    { "text": "A NAT gateway", "why": "A NAT gateway lets private servers start connections to the internet. It doesn't filter out single addresses." },
    { "text": "A second internet gateway", "why": "An internet gateway connects the VPC with the internet. It has no rules about who may use it." }
  ],
  "rule": "To block a specific address you need a deny rule, and only the network ACL has one."
}
```

The next question is about who starts the conversation.

```exam-question
{
  "task": "3.5",
  "stem": "A company runs application servers in a private subnet. The servers must download software updates from the internet, but no one on the internet may start a connection to them. Which VPC component should the company add?",
  "cues": ["private subnet", "download software updates", "no one on the internet may start a connection"],
  "options": [
    { "text": "An internet gateway, with a route to it from the private subnet", "why": "This route would turn the private subnet into a public one, the opposite of what the company wants." },
    { "text": "A network ACL that allows all inbound traffic", "why": "A network ACL only filters. It gives the servers no way to the internet, and allowing everything in weakens the protection." },
    { "text": "A second private subnet", "why": "Another subnet without a route to the internet has the same problem as the first one." },
    { "text": "A NAT gateway in a public subnet", "correct": true, "why": "The servers can start connections through it and receive the replies, but nobody outside can start one to them." }
  ],
  "rule": "Outbound only, from a private subnet: NAT gateway."
}
```

## Key takeaways

- A VPC is your own isolated network in one Region; a subnet is a part of it in exactly one Availability Zone.
- A subnet is public when its route table has a route to an internet gateway, and private when it doesn't.
- A NAT gateway lets private servers reach the internet without letting the internet reach them.
- A security group guards an instance, has only allow rules and is stateful; a network ACL guards a subnet, can allow and deny, and is stateless.
- Amazon Inspector finds software weaknesses and unintended network exposure, but it blocks nothing.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.5",
  "stem": "A company allows inbound HTTPS traffic to an Amazon EC2 instance in its security group and adds no other rule for the replies. What happens to the replies that the instance sends to these visitors?",
  "options": [
    { "text": "They are allowed, because security groups are stateful", "correct": true, "why": "The security group remembers the request it let in and allows the reply to leave, whatever the outbound rules say." },
    { "text": "They are blocked until a matching outbound rule is added", "why": "That is how a network ACL behaves, because it is stateless. A security group remembers the request." },
    { "text": "They are allowed only if the instance is in a private subnet", "why": "The kind of subnet doesn't change how a security group treats replies." },
    { "text": "They are sent through a NAT gateway", "why": "A NAT gateway is for connections that private servers start themselves, not for replies to visitors." }
  ],
  "rule": "Stateful means that replies are allowed automatically: security group. Stateless means that replies need their own rule: network ACL."
}
```

```exam-question
{
  "task": "3.5",
  "stem": "What makes a subnet in an Amazon VPC a public subnet?",
  "options": [
    { "text": "It contains at least one web server.", "why": "What runs in a subnet doesn't change its type. A web server in a private subnet can't be reached from the internet directly." },
    { "text": "Its security groups allow all traffic.", "why": "Security groups belong to instances. Even with everything allowed, a subnet without a route to the internet stays private." },
    { "text": "Its route table has a route to an internet gateway.", "correct": true, "why": "The route is the whole difference. With it, resources in the subnet can communicate directly with the internet." },
    { "text": "It spans two or more Availability Zones.", "why": "No subnet does. Each one sits in a single Availability Zone." }
  ],
  "rule": "Public subnet: a direct route to an internet gateway. Private subnet: no such route."
}
```

```exam-question
{
  "task": "3.5",
  "stem": "A company is placing a new web application in an Amazon VPC. The web servers must be reachable from the internet, the database must not be, and the application must survive the failure of one Availability Zone. Which steps should the company take?",
  "options": [
    { "text": "Place the database in private subnets.", "correct": true, "why": "Private subnets have no direct route to the internet, so nobody outside can reach the database directly." },
    { "text": "Create one large subnet that covers two Availability Zones.", "why": "This isn't possible. A subnet always sits in a single zone." },
    { "text": "Use subnets in at least two Availability Zones.", "correct": true, "why": "If one zone fails, the servers in the subnets of the other zone carry on." },
    { "text": "Place the database in a public subnet and give it a strong password.", "why": "A password helps, but the database would still be exposed to the internet, which the requirement rules out." },
    { "text": "Remove the internet gateway from the VPC.", "why": "Then the web servers couldn't be reached from the internet either." }
  ],
  "rule": "Web servers in public subnets, databases in private subnets, and both in at least two Availability Zones."
}
```
