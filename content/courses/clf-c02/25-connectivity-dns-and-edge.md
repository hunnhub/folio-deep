---
title: "Connectivity, DNS and the edge"
description: "How Route 53 turns names into addresses, when CloudFront or Global Accelerator brings an application closer to its users, and how VPN, Direct Connect, Transit Gateway and PrivateLink connect networks."
section: "Networking"
order: 25
---

A company rents out skis in the Alps. Its booking site runs in a VPC in Frankfurt, neatly built with public and private subnets. And still the phone rings. A customer in Tokyo says the pages load slowly. The headquarters wants its old accounting system to talk to the database in AWS, but not over the open internet. A colleague in a train can't open the internal planning tool. And because every resort got its own VPC, there are now nineteen of them, and each needs something from the others.

Nothing is wrong with the servers. All four problems are about the way to them.

AWS has a service for each way in, and the names give little away. So this lesson sorts them by who is trying to reach what. That is also how the exam asks.

> [!IDEA]
> Route 53 tells users where to go. CloudFront and Global Accelerator shorten the trip. VPN and Direct Connect bring your own buildings and people in. Transit Gateway and PrivateLink connect networks and services inside AWS.

## Route 53 tells people where to go

People type `ski-rental.example`. Computers need an address such as `192.0.2.17`. The system that translates one into the other is called **DNS**, the phone book of the internet, and **Amazon Route 53** is AWS's DNS service. It does three things:

1. **It registers domain names**, so you can buy your name there.
2. **It answers DNS questions**, so a browser learns which address belongs to the name.
3. **It checks health.** It tests your servers regularly and can stop giving out the address of one that no longer answers.

![Route 53 answering a question. A browser asks where ski-rental.example is. Route 53 has two addresses, a main site and a backup site, and checks the health of both. The main site doesn't answer its health check, so Route 53 replies with the address of the backup site, and the browser goes there directly.](/learn/clf-c02/25-route-53-answers.svg)

Look at the last arrow. The browser goes to the site on its own. Route 53 only gave it the address, and the traffic never passes through Route 53. That is the difference from a load balancer, which every request passes through.

Because Route 53 chooses which address to give, it can steer users. The rule it follows is called a **routing policy**:

| Routing policy | The answer depends on | Example |
| --- | --- | --- |
| Simple | Nothing, always the same | One website, one address |
| Failover | Whether the main site is healthy | Switch to a backup site |
| Latency | Which Region answers this user fastest | Users in Asia go to Tokyo |
| Geolocation | Where the user is | Visitors from France get the French site |
| Weighted | Shares that you set | 5% of users try the new version |

You don't need every policy for this exam. You need to know that Route 53 is DNS, and that it can route by health, speed and location.

## Closer to the user: CloudFront and Global Accelerator

The customer in Tokyo is slow because Frankfurt is far away. [Lesson 08](/learn/clf-c02/08-global-infrastructure) introduced **edge locations**, AWS sites in many cities, close to users. Two services use them, in different ways.

**Amazon CloudFront** keeps **copies**. It is a content delivery network: the ski pictures are cached at an edge location in Tokyo, and most visitors there never wait for Frankfurt. It works for websites, videos, downloads and APIs, all of it over HTTP and HTTPS.

**AWS Global Accelerator** keeps nothing. It gives your application two fixed IP addresses that are valid worldwide. A user's traffic enters AWS's own network at the nearest edge location and travels on it to the healthy Region that suits best, instead of crossing the public internet. It works for any **TCP or UDP** traffic, so it also fits games and voice calls.

| | Amazon CloudFront | AWS Global Accelerator |
| --- | --- | --- |
| How it helps | Stores copies near the user | Gives traffic a faster road |
| Caches content | Yes | No |
| Kind of traffic | HTTP and HTTPS | TCP and UDP |
| Fixed IP addresses | Not its purpose | Yes, two of them |
| Typical words | "images", "video", "static content", "cache" | "gaming", "voice", "static IP", "fast failover between Regions" |

> [!TIP]
> Can the content be copied? A picture can, so choose CloudFront. A live game can't, because each player's traffic is different and has to reach the server. That is Global Accelerator.

## Connecting your building and your people

Now the headquarters. [Lesson 02](/learn/clf-c02/02-service-and-deployment-models) showed the two ways to join a data center with AWS, and this is the skill that Task 3.5 names, so here they are again with the third one that completes the set.

![Three private ways into a VPC. An office connects with AWS Site-to-Site VPN, an encrypted tunnel through the internet that is quick to set up. A data center connects with AWS Direct Connect, a dedicated private line that avoids the internet. A single person with a laptop connects with AWS Client VPN. A Transit Gateway acts as the hub and passes the traffic on to several VPCs.](/learn/clf-c02/25-ways-into-aws.svg)

- **AWS Site-to-Site VPN** connects a whole **network**, such as an office, through an encrypted tunnel over the internet. It can be running quickly, but its speed depends on the internet.
- **AWS Direct Connect** is a dedicated private line from your building to AWS. It avoids the internet, so it is steady and can carry a lot. It takes longer to set up, because a real cable is involved.
- **AWS Client VPN** connects single **people**. The colleague in the train starts a VPN program on the laptop and can open internal tools as if sitting at a desk.

> [!WARNING]
> Private doesn't mean encrypted. Direct Connect avoids the internet, but it doesn't encrypt your traffic by default. If a scenario asks for a private line and encryption, the answer is Direct Connect together with a VPN.

## Connecting networks and services inside AWS

Two VPCs can be joined directly, which is called **VPC peering**. With nineteen VPCs that turns into a web of connections nobody can keep track of. The remaining services bring order into it.

```concept-cards
{
  "title": "Joining things inside AWS",
  "cards": [
    {
      "tag": "One hub for all",
      "name": "AWS Transit Gateway",
      "body": "A central hub for networks. Every VPC, VPN and Direct Connect line connects to it once, and it passes traffic between them.",
      "cues": ["many VPCs", "central hub", "simplify network connections"],
      "not": "VPC peering, which joins VPCs in pairs."
    },
    {
      "tag": "One service, privately",
      "name": "AWS PrivateLink",
      "body": "Gives your VPC a private entrance to an AWS service, or to another company's service, so the traffic never crosses the public internet.",
      "cues": ["privately access a service", "without the public internet", "VPC endpoint"],
      "not": "Direct Connect, which connects your building and not a VPC."
    },
    {
      "tag": "Front door for APIs",
      "name": "Amazon API Gateway",
      "body": "Publishes and protects APIs, the addresses that apps and other programs call. It often stands in front of AWS Lambda functions.",
      "cues": ["create and publish APIs", "REST API", "front door for Lambda"],
      "not": "An internet gateway, which connects a VPC with the internet."
    }
  ]
}
```

The ski company can now answer all four calls. CloudFront serves the pictures in Tokyo. Direct Connect links the accounting system, with a VPN over it for encryption. The colleague in the train gets Client VPN. And the nineteen VPCs each connect once, to one Transit Gateway.

> [!NOTE]
> Four names end in "gateway" and do different jobs. An internet gateway connects a VPC with the internet, a NAT gateway lets private servers out, a Transit Gateway joins networks, and API Gateway publishes APIs. Read the word before "gateway".

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "register a domain name", "DNS" | Amazon Route 53 | Amazon CloudFront |
| "route users to a healthy site or the fastest Region by DNS" | Amazon Route 53 | Elastic Load Balancing, which works inside one Region |
| "cache content close to users", "content delivery network" | Amazon CloudFront | AWS Global Accelerator, which caches nothing |
| "static IP addresses", "TCP or UDP", "global users" | AWS Global Accelerator | Amazon CloudFront |
| "encrypted connection over the internet", "quickly" | AWS Site-to-Site VPN | AWS Direct Connect |
| "dedicated", "private", "consistent network performance" | AWS Direct Connect | AWS Site-to-Site VPN |
| "remote employees connect from their laptops" | AWS Client VPN | AWS Site-to-Site VPN, which connects networks |
| "connect many VPCs through a central hub" | AWS Transit Gateway | VPC peering |
| "access an AWS service privately from a VPC" | AWS PrivateLink | NAT gateway, which goes through the internet |

First find out who wants to connect: a user, a building, a person or a VPC.

```exam-question
{
  "task": "3.5",
  "stem": "A bank needs a network connection between its data center and AWS that has steady performance for large nightly transfers and does not use the public internet. The bank can wait several weeks for the setup. Which service should it use?",
  "cues": ["steady performance", "does not use the public internet", "can wait several weeks"],
  "options": [
    { "text": "AWS Site-to-Site VPN", "why": "It is encrypted and quick to set up, but it runs over the public internet, so its speed goes up and down." },
    { "text": "AWS Client VPN", "why": "It connects single people with their laptops, and it uses the internet as well." },
    { "text": "AWS Direct Connect", "correct": true, "why": "It is a dedicated private line between the data center and AWS. It avoids the internet and gives steady performance." },
    { "text": "Amazon CloudFront", "why": "CloudFront delivers content to users from edge locations. It doesn't connect a data center with AWS." }
  ],
  "rule": "Private, dedicated and steady: Direct Connect. Encrypted, over the internet and quick: Site-to-Site VPN."
}
```

The edge services are the other favorite pair. Look at the kind of traffic.

```exam-question
{
  "task": "3.5",
  "stem": "A studio runs an online game that uses UDP, on servers in two AWS Regions. Players around the world need low delay, and the game client must connect to IP addresses that never change. Which service should the studio use?",
  "cues": ["uses UDP", "IP addresses that never change"],
  "options": [
    { "text": "AWS Global Accelerator", "correct": true, "why": "It provides fixed IP addresses and carries TCP and UDP traffic over the AWS network from the nearest edge location to a healthy Region." },
    { "text": "Amazon CloudFront", "why": "It caches and delivers content over HTTP and HTTPS. Live UDP game traffic can't be cached." },
    { "text": "Amazon Route 53", "why": "DNS could point players to a Region, but the traffic would then cross the public internet, and it gives no fixed addresses." },
    { "text": "AWS Direct Connect", "why": "It links a company's building to AWS. Players at home can't use it." }
  ],
  "rule": "Content that can be copied: CloudFront. Live TCP or UDP traffic and fixed IP addresses: Global Accelerator."
}
```

## Key takeaways

- Route 53 is DNS: it registers domains, translates names into addresses, checks health and can steer users by health, speed or location.
- CloudFront caches content at edge locations; Global Accelerator speeds up any TCP or UDP traffic and provides fixed IP addresses.
- Site-to-Site VPN connects a network over the internet with encryption, Direct Connect is a private line that isn't encrypted by default, and Client VPN connects single people.
- Transit Gateway is a hub for many VPCs and networks; PrivateLink reaches a service privately from a VPC.
- API Gateway publishes APIs and has nothing to do with an internet gateway.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.5",
  "stem": "A company runs its main website in one AWS Region and a simple backup website in another. When the main site stops answering, users should automatically be sent to the backup by DNS. Which AWS service should the company use?",
  "cues": ["stops answering", "by DNS"],
  "options": [
    { "text": "AWS Transit Gateway", "why": "It passes traffic between networks such as VPCs. It doesn't answer the DNS questions of website visitors." },
    { "text": "Amazon Route 53", "correct": true, "why": "Its health checks notice that the main site is down, and with failover routing it gives out the address of the backup site." },
    { "text": "An Application Load Balancer", "why": "A load balancer shares traffic among targets in one Region. It can't send users to another Region by DNS." },
    { "text": "AWS PrivateLink", "why": "PrivateLink connects a VPC privately with a service. It has nothing to do with public visitors." }
  ],
  "rule": "DNS, health checks and failover between Regions: Amazon Route 53."
}
```

```exam-question
{
  "task": "3.5",
  "stem": "A company has 30 VPCs and two office networks that all need to communicate. Managing a separate connection between every pair has become impossible. Which AWS service simplifies this with a central hub?",
  "cues": ["30 VPCs and two office networks", "central hub"],
  "options": [
    { "text": "VPC peering", "why": "Peering joins two VPCs at a time. A connection for every pair is the very problem the company has now." },
    { "text": "An internet gateway", "why": "It connects one VPC with the internet. It doesn't join VPCs or offices." },
    { "text": "Amazon API Gateway", "why": "It publishes APIs for apps and programs. In spite of its name, it doesn't connect networks." },
    { "text": "AWS Transit Gateway", "correct": true, "why": "Each VPC and each office connects once to the hub, which passes the traffic between them." }
  ],
  "rule": "Many networks, one hub: AWS Transit Gateway."
}
```

```exam-question
{
  "task": "3.5",
  "stem": "Employees who work from home need secure access from their laptops to an internal application in a company's VPC. The application must not be opened to the public internet. Which AWS service should the company use?",
  "cues": ["from their laptops"],
  "options": [
    { "text": "AWS Client VPN", "correct": true, "why": "Each employee starts a VPN client and gets an encrypted connection into the VPC, wherever they are." },
    { "text": "AWS Direct Connect", "why": "This is a physical line to a building. It can't be laid to every employee's home." },
    { "text": "AWS Site-to-Site VPN", "why": "It joins a whole network, such as an office, with AWS. Single laptops at home aren't part of that network." },
    { "text": "Amazon Route 53", "why": "Route 53 gives out addresses. It doesn't create a secure connection." }
  ],
  "rule": "Single people with laptops: Client VPN. A whole office network: Site-to-Site VPN."
}
```
