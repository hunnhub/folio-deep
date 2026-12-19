---
title: "Regions, Availability Zones and edge locations"
description: "How Regions, Availability Zones, data centers and edge locations fit together, why several zones give high availability, when to use more than one Region, how to choose one, and where Local Zones and Outposts fit."
section: "How AWS Is Built"
order: 8
---

A concert ticket startup in Munich is ready to move its app to AWS. Before it can launch a single server, the AWS console asks one question: which Region? The founders have three worries, and that question touches all of them. A contract with their biggest partner says customer data must stay in Germany. The app must not go down on the morning a big tour goes on sale, even if a building loses power. And next year they want to sell festival tickets in Australia, where pages served from Europe feel slow.

Each worry is answered by a different layer of AWS's global infrastructure. The Region decides where the data lives. The Availability Zones inside it keep the app running when a building fails. Edge locations, and perhaps a second Region, bring the app closer to fans on the other side of the world. The exam asks about every layer, and most of its traps offer the right idea at the wrong layer.

> [!IDEA]
> The Region decides where your data lives, several Availability Zones inside it give you high availability, and edge locations or a second Region are for users far away or for surviving the loss of a whole Region.

## How the pieces nest

Start at the bottom. A **data center** is a building full of servers, as lesson 01 defined it. AWS never asks you to pick one, and it does not publish their addresses. You choose the layers above.

An **Availability Zone** (AZ) is, in AWS's words, one or more discrete data centers with redundant power, networking, and connectivity in an AWS Region. Discrete means separate: a zone's buildings have their own power, cooling and network links. That makes the zone the unit of failure you plan around. In the console a zone appears as its Region's code plus a letter, such as eu-central-1a.

A **Region** is a geographic area, such as Europe (Frankfurt) or US East (Ohio), with at least three Availability Zones that are isolated and physically separate. Regions are isolated from each other too, which AWS says achieves the greatest possible fault tolerance and stability. One consequence surprises every beginner: whatever you create belongs to one Region, and AWS does not copy it to another Region unless you do. Switch the console to a different Region and your servers seem to vanish. They are still where you left them.

An **edge location** is not part of any Region. It is a smaller site in a city, part of a separate network that reaches many more cities than there are Regions. Its job is to be close to users. Amazon CloudFront keeps cached copies of content there, and Amazon Route 53 answers DNS queries there. **DNS** is the internet's phone book: it turns a name like example.com into the address of a server. Edge locations reach the Regions over AWS's own private network, the AWS backbone.

![How AWS infrastructure nests. On the left, a Region holds three Availability Zones; each zone is one or more data centers, here two, one and three, with its own power, cooling and network. The zones are linked by redundant, low-latency fiber, many kilometers apart but within about 100 kilometers. On the right, outside every Region, edge locations in many cities, where CloudFront caches content and Route 53 answers DNS. Below them, another Region, isolated, holding nothing you did not copy there.](/learn/clf-c02/08-infrastructure-map.svg)

Read the figure from the inside out: data centers inside zones, zones inside a Region, Regions isolated from each other, and edge locations outside every Region, out where the users are.

The nesting also explains why the exam sometimes asks where a service lives. Every AWS resource has one of three scopes:

| Scope | What it means | Examples |
| --- | --- | --- |
| Zonal | Lives in one Availability Zone and fails with it | An Amazon EC2 instance |
| Regional | Lives in one Region; AWS often spreads it across the zones for you | An Amazon S3 bucket, an Amazon DynamoDB table |
| Global | Not tied to any one Region | IAM, Amazon Route 53, Amazon CloudFront |

Most services are Regional, which is why the console asks for a Region before anything else.

## Availability Zones and high availability

Why three zones instead of one very large data center? Because buildings fail. A power line goes down, a construction crew cuts a fiber cable, a cooling system breaks, a river floods. AWS designs the zones of a Region so that one such event cannot take out two of them:

- **Distance.** Zones are a meaningful distance apart, many kilometers, so one fire, flood or storm is unlikely to reach two. AWS keeps them within about 100 km (60 miles) of each other.
- **Nothing shared.** AWS states that common points of failure, like generators and cooling equipment, are not shared across zones, and zones are supplied by different power substations. AWS even deploys its own software updates to the zones of a Region at different times, so a bad update cannot hit them all at once.
- **Fast links.** Zones are joined by redundant, dedicated fiber with high throughput and low latency, fast enough for **synchronous replication**: every write reaches a copy in the other zone before it is confirmed, so the copy is never behind.

This is the exam skill "Availability Zones do not share single points of failure." Lesson 03 called a part whose failure takes the whole system down a single point of failure. A zone is built so that it is never one for its neighbours.

[Lesson 03](/learn/clf-c02/03-availability-elasticity-agility) told high availability, fault tolerance and disaster recovery apart. Here is where each one physically sits:

| What fails | What keeps the app running | Where the copies sit | The word |
| --- | --- | --- | --- |
| One server | Other servers behind a load balancer | The same zone or another | Scaling out |
| A data center or a whole zone | Servers and data in another zone | Two or more zones of one Region | High availability, or fault tolerance with full spare capacity |
| A whole Region | A copy of the workload elsewhere | A second Region | Disaster recovery, business continuity |
| Data deleted or corrupted | A point-in-time backup | Kept apart from the live data, often in a second Region | Disaster recovery |

None of this happens by itself for servers you run. An EC2 instance is launched into one zone, and ten instances in the same zone share that zone's fate as surely as one. High availability comes from choosing at least two zones: Auto Scaling spreads instances across them (lesson 19), and a managed database can keep a standby in a second zone (lesson 23). Some Regional services, such as Amazon S3 and Amazon DynamoDB, keep copies across zones for you.

> [!WARNING]
> "Highly available" on the exam means several Availability Zones. A second Region would also survive a zone failure, but it costs more and adds work, so when a question asks only for high availability, multi-AZ is the answer. Multi-Region answers different questions, which come next.

## Choosing Regions: which one, and how many

Every workload starts in one Region, so the first decision is which. AWS weighs four factors, and their order matters.

![Choosing a Region with four filters, in order. Ten candidate Regions start at the top. Compliance, where the data may be stored, rules six out. Latency, closeness to most users, drops one more. Services, whether every needed service is offered, drops another. Price picks the cheaper of the last two, which becomes your Region.](/learn/clf-c02/08-choosing-a-region.svg)

**Compliance** comes first because it is not negotiable. When a law, a regulator or a contract says data must stay in a country, every Region outside that country is out, however fast or cheap it is. **Data residency** is where data is physically stored; **data sovereignty** is the idea that data is governed by the laws of the country it is in. Either way, the answer is the Region you choose, because data stays in its Region unless you move it.

**Latency** is next. Of the Regions left, pick one close to most of your users, since every request travels there and back.

**Services and features** are third. Not every service, or every feature of a service, is offered in every Region, and new services often start in a few Regions first. AWS publishes a list of services by Region to check against.

**Price** is last. The same resource costs different amounts in different Regions, because land, electricity, fiber and taxes do. Price breaks ties; it never overrides compliance.

For the ticket startup the choice is quick. The contract points to Europe (Frankfurt), a Region in Germany that is also close to its users in Munich, and it offers every service the app needs.

One Region with several zones covers most workloads. The exam guide names four reasons to add more:

```concept-cards
{
  "title": "When to use more than one Region",
  "cards": [
    {
      "tag": "Recover",
      "name": "Disaster recovery",
      "body": "Keep backups or a standby copy of the workload in a second Region, so it can be brought back if the whole primary Region, or the data in it, is lost.",
      "cues": ["entire Region becomes unavailable", "recover in another Region", "regional disaster"],
      "not": "High availability, which several zones in one Region already provide."
    },
    {
      "tag": "Keep serving",
      "name": "Business continuity",
      "body": "Run the workload in two Regions at once, or keep the second one ready to take over, so the business keeps serving customers through a Region-wide outage.",
      "cues": ["continue operating", "minimal interruption", "Region-wide outage"],
      "not": "Multi-AZ, which survives a failed zone but not a failed Region."
    },
    {
      "tag": "Be close",
      "name": "Low latency for end users",
      "body": "Run the application in Regions near users on other continents, so their requests do not cross the world and back.",
      "cues": ["users on another continent", "reduce latency worldwide"],
      "not": "Edge locations, which are enough when the slow part is content that can be cached."
    },
    {
      "tag": "Obey the law",
      "name": "Data sovereignty",
      "body": "When each country you serve requires its data to stay inside it, keep each country's data in a Region in that country.",
      "cues": ["data must remain in each country", "local data laws", "data residency"],
      "not": "Encryption or edge locations, neither of which changes where data is stored."
    }
  ]
}
```

Because Regions are isolated, a second Region is always your choice and your work: you decide what to copy there and how. It also costs more, which is why the exam reaches for it only when one of these four reasons is in the question.

## Closer to users: edge locations, Local Zones and Outposts

A Region is a large, central place. Sometimes users, or the law, need AWS closer still. Three kinds of site sit beyond the Regions, and the exam tells them apart by what runs there and whose building it is.

| Site | Where it is | Whose building | What runs there | Choose it when |
| --- | --- | --- | --- | --- |
| Edge location | Many cities worldwide | AWS's | CloudFront's cache, Route 53's DNS | Content and DNS answers should reach users everywhere quickly |
| Local Zone | A large city, as an extension of a parent Region | AWS's | Compute, storage, databases and other select services | Your own servers must run very close to users in that city |
| AWS Outposts | Your data center or site | Yours; the hardware is AWS's, run by AWS | Amazon EC2 and other AWS services | Data or processing must stay on your premises |

**Amazon CloudFront** is AWS's content delivery network. Each request goes to the edge location with the lowest latency for that user. If the content is cached there, it comes straight back; if not, CloudFront fetches it from your **origin**, for example an S3 bucket in your Region, and keeps a copy for the next user. **Amazon Route 53** is AWS's DNS service, and answering from edge locations makes looking up your domain fast for everyone. Lesson 25 covers both, with AWS Global Accelerator, which also uses edge locations to bring user traffic onto AWS's network sooner.

Edge locations would make the startup's festival pages fast in Australia: pictures, scripts and pages come from a nearby cache. Buying a ticket, though, still travels to Frankfurt, because the app and its data live in the Region. If that part is too slow, the answer is a Region closer to Australia, and that brings the compliance question back.

**Local Zones** place compute, storage, database and other select AWS services close to large population and industry centers. Each one extends a parent Region, so your resources there work with the Region's services over AWS's network. They suit real-time gaming, live streaming and virtual workstations when the nearest Region is too far away, and some companies use them to keep data in a particular state or city.

**AWS Outposts** you met in [lesson 02](/learn/clf-c02/02-service-and-deployment-models): AWS's hardware in your building, owned, run and managed by AWS as part of a Region. It is the only one of the three inside your own walls, so it answers "the data must not leave our site."

> [!NOTE]
> AWS Wavelength, which puts AWS compute at the edge of telecom carriers' 5G networks, is on the exam guide's out-of-scope list. You will not be tested on it.

## How the exam asks it

Questions on this lesson describe a requirement and offer options at several layers. Find the layer the requirement is about:

| The question says | The answer is | The trap |
| --- | --- | --- |
| "one or more discrete data centers", "isolated location within a Region" | Availability Zone | Region, which is the area holding the zones |
| "highly available", "survive a data center failure", "minimize downtime" | Several Availability Zones in one Region | A second Region, which works but costs more than the question asks for |
| "entire Region becomes unavailable", "recover in another geographic area" | A second Region | More zones, which all sit in the same Region |
| "data must stay in a country", "data residency", "data sovereignty" | Choose a Region in that country | Edge locations, encryption or more zones, none of which change where data is stored |
| "lowest latency for users worldwide", "static content", "cache" | Edge locations, through CloudFront | More zones or bigger servers, which do not shorten the distance |
| "the application is slow for users on another continent" | A Region near those users | Edge locations alone, when the slow part cannot be cached |
| "very low latency in a city with no Region", "no hardware of our own" | Local Zones | Outposts, which needs your building |
| "AWS services in our own data center" | AWS Outposts | Local Zones, which are AWS's buildings |
| "a service is not available in our Region" | Choose a Region that offers it | Assuming every service is in every Region |

> [!TIP]
> When several options would work, the exam wants the one that meets the requirement at the lowest layer. High availability is zones, not Regions; cacheable content is edge locations, not a new Region.

Here is the classic layer trap. One option sounds safer; read what the requirement actually asks for.

```exam-question
{
  "task": "3.2",
  "stem": "A company runs its web application on Amazon EC2 instances spread across three Availability Zones in one AWS Region, behind a load balancer. Its requirement is that the application stays available if a data center fails. A consultant says the company must also copy the application to a second Region to be highly available. What is the best response?",
  "cues": ["three Availability Zones", "if a data center fails"],
  "options": [
    { "text": "Agree: high availability always requires at least two Regions.", "why": "High availability is built from several Availability Zones. A second Region survives more, but surviving a data center failure does not need it, and it costs more." },
    { "text": "Disagree: several Availability Zones already survive a data center failure. A second Region is for losing a whole Region, users far away or data sovereignty.", "correct": true, "why": "Zones are separate data centers with their own power and networking, so when one fails the others keep serving. The requirement is already met." },
    { "text": "Agree: the zones of a Region share one power supply, so they can fail together.", "why": "The opposite is true. AWS supplies zones from different power substations and shares no generators or cooling between them." },
    { "text": "Disagree: AWS already copies every resource to a second Region automatically.", "why": "Regions are isolated, and AWS does not copy resources across Regions. A second Region holds only what you put there." }
  ],
  "rule": "Highly available means several Availability Zones in one Region. A second Region is for a Region-wide failure, users far away or data sovereignty."
}
```

Multi-Region questions often come as multiple response. Each correct option is one of the four reasons; each wrong one belongs to another layer.

```exam-question
{
  "task": "3.2",
  "stem": "A software company runs all of its workloads in one AWS Region in North America. Which new requirements would justify deploying to an additional Region?",
  "options": [
    { "text": "Customers in Asia complain that every action in the application is slow.", "correct": true, "why": "Requests that cross an ocean and back are slow, and actions in the application cannot be cached. Running it in a Region near those customers gives them low latency." },
    { "text": "The application must keep running if one data center in the Region loses power.", "why": "That is high availability, met by spreading across Availability Zones in the existing Region. No second Region is needed." },
    { "text": "The company wants to manage its IAM users from a second location.", "why": "IAM is a global service: its users are not tied to a Region, so they can be managed from anywhere already." },
    { "text": "A new regulation requires a tested plan to restore the workload if the entire Region becomes unavailable.", "correct": true, "why": "Losing a whole Region is what a second Region protects against. This is disaster recovery." },
    { "text": "Website images should load faster for visitors around the world.", "why": "Images can be cached at edge locations with Amazon CloudFront. Content that can be cached does not need a second Region." }
  ],
  "rule": "A second Region answers a lost Region, slow responses for users on another continent, or data sovereignty. A failed data center is multi-AZ; slow cacheable content is edge locations."
}
```

## Key takeaways

- A Region is a geographic area with at least three isolated Availability Zones, and each zone is one or more discrete data centers with redundant power, networking and connectivity.
- Zones are many kilometers apart, share no generators, cooling or power substations, and are linked by low-latency fiber, so one building's failure does not reach the others.
- High availability means spreading across several Availability Zones in one Region; a second Region is for disaster recovery, business continuity, users on other continents or data sovereignty.
- Regions are isolated: resources stay in the Region where you created them, and nothing is copied to another Region unless you copy it.
- Choose a Region by compliance first, then latency to users, then the services and features offered there, then price.
- Edge locations cache content (CloudFront) and answer DNS (Route 53) close to users, Local Zones run AWS services in a city near users, and Outposts runs them in your own building.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.2",
  "stem": "A new cloud team is drawing its first diagram of the AWS global infrastructure. Which statement correctly describes how the parts relate?",
  "options": [
    { "text": "An Availability Zone is a geographic area that contains several Regions.", "why": "It is the other way round. A Region is the geographic area, and it contains at least three Availability Zones." },
    { "text": "An edge location is a small Availability Zone where you launch Amazon EC2 instances.", "why": "Edge locations sit outside the Regions and serve users through services such as CloudFront and Route 53. They are not zones for your EC2 instances." },
    { "text": "A Region contains several isolated Availability Zones, and each zone is one or more data centers.", "correct": true, "why": "This is the nesting: data centers inside zones, at least three zones inside each Region, and edge locations outside the Regions, near users." },
    { "text": "Each Region is one very large data center with several separate power supplies.", "why": "A Region is many data centers, grouped into zones that are many kilometers apart, so that one building's failure cannot take the Region down." }
  ],
  "rule": "Data centers sit inside Availability Zones, zones inside Regions, and edge locations outside the Regions, close to users."
}
```

```exam-question
{
  "task": "3.2",
  "stem": "A bank in Canada must store its customers' account records only in Canada. Many of its customers use the bank's app while traveling abroad. How should the bank meet the storage requirement?",
  "cues": ["only in Canada"],
  "options": [
    { "text": "Store the records in any Region and encrypt them.", "why": "Encryption protects the records but does not change where they are stored, and the requirement is about location." },
    { "text": "Cache the records at Amazon CloudFront edge locations in Canada.", "why": "Edge locations hold cached copies for fast delivery, in many countries. The records themselves would still be stored wherever the bank's Region is." },
    { "text": "Spread the records across three Availability Zones in a US Region close to Canada.", "why": "More zones add availability, not a different country. All three zones are in the same Region, outside Canada." },
    { "text": "Store the records in an AWS Region located in Canada.", "correct": true, "why": "Data stays in the Region where you put it unless you move it, so choosing a Region in Canada meets the residency requirement. Travelers reach it over the internet as usual." }
  ],
  "rule": "Data that must stay in a country points to choosing a Region in that country. Zones, encryption and edge locations do not change where data lives."
}
```

```exam-question
{
  "task": "3.2",
  "stem": "A game studio wants to run its multiplayer game servers very close to players in a large city that is far from the nearest AWS Region. The studio does not want to own or house any hardware. Which option fits best?",
  "cues": ["far from the nearest AWS Region", "does not want to own or house any hardware"],
  "options": [
    { "text": "AWS Local Zones", "correct": true, "why": "A Local Zone extends a Region into a large city, in AWS's building, so game servers on EC2 can run close to players. Real-time gaming is one of the uses AWS names." },
    { "text": "AWS Outposts", "why": "Outposts puts AWS hardware in the customer's own site, so the studio would have to house it. That breaks the second requirement." },
    { "text": "Amazon CloudFront edge locations", "why": "Edge locations cache and deliver content close to users. They do not host the game servers the studio runs on EC2." },
    { "text": "More Availability Zones in the nearest Region", "why": "Every zone of that Region is still far from the city, so the distance, and the latency, stay the same." }
  ],
  "rule": "AWS services near users in a city with no Region is a Local Zone. AWS hardware in your own building is Outposts. Cached content near users is an edge location."
}
```
