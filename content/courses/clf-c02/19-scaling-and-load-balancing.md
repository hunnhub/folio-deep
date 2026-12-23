---
title: "Auto Scaling and load balancers"
description: "How an Auto Scaling group keeps the right number of servers running, the scaling policies at a glance, what a load balancer does, and when to pick an Application, Network or Gateway Load Balancer."
section: "Compute"
order: 19
---

Remember the food delivery app from [lesson 03](/learn/clf-c02/03-availability-elasticity-agility): three servers at four in the morning, sixty at half past seven in the evening, and one Friday a server that died in the middle of the dinner rush. That lesson said what should happen. Servers appear before dinner and disappear after it, and the dead one is replaced while customers barely notice.

It left two questions open. Who starts and stops all those servers? Nobody at the company wants to sit up until midnight clicking "terminate". And how does a customer's phone know which of the sixty to talk to, when half of them did not exist an hour ago?

AWS answers them with two services that nearly always work together. Auto Scaling looks after how many servers there are. A load balancer looks after which one gets the next request.

> [!IDEA]
> Auto Scaling changes how many servers you have; a load balancer shares the traffic between them. One gives you elasticity, the other gives you a single front door, and high availability needs both.

## An Auto Scaling group keeps the right number running

**Amazon EC2 Auto Scaling** manages EC2 instances in **Auto Scaling groups**. A group is a set of instances that do the same job, and you describe it with a recipe and three numbers. The recipe is a **launch template**: which AMI, which instance type, which security group, all the choices from [lesson 18](/learn/clf-c02/18-ec2-fundamentals), saved so that nobody has to make them again. The three numbers are:

- **Minimum**: the group never shrinks below this.
- **Maximum**: the group never grows above this, which also caps the bill.
- **Desired capacity**: how many should be running right now. Scaling means changing this number.

![A load balancer sends traffic to an Auto Scaling group spread across two Availability Zones. The group has a minimum of 2, a desired capacity of 4 and a maximum of 8. Three instances are healthy. One in the second zone has failed, receives no traffic, and is being replaced by a new instance. A scale below shows room to grow from 4 to 8 at dinner and to shrink to 2 at night.](/learn/clf-c02/19-auto-scaling-group.svg)

The picture shows the group doing three jobs, and the exam asks about each.

**It follows demand.** When dinner comes, the desired capacity goes up and new instances start. When the rush is over it goes down, and instances are terminated, so their cost stops. That is elasticity, and "auto scaling provides elasticity" is word for word one of the skills in the exam guide.

**It replaces what breaks.** The group checks the health of every instance. If one fails, the group terminates it and starts a new one, because three running instances is not the four you asked for. This works even if the load never changes. A group with minimum, maximum and desired all set to 1 never scales at all, but it still brings a dead server back.

**It spreads instances across Availability Zones.** Give the group two or more zones and it keeps the instances evenly divided between them. If a whole zone fails, it starts replacements in the zones that are left.

EC2 Auto Scaling itself costs nothing extra. You pay for the instances it runs and the CloudWatch monitoring it uses.

> [!WARNING]
> Auto Scaling changes the number of instances, never their size. It scales out and in. Moving to a bigger instance type is vertical scaling, and no Auto Scaling policy does that. An option that says Auto Scaling will "increase the size of the instance" is wrong.

## How the group decides when to scale

Something has to change the desired capacity. You can do it by hand, but the point is not to. A **scaling policy** is a rule that does it for you, and the kinds differ in what they react to.

| Way to scale | What sets the number | Fits when |
| --- | --- | --- |
| Manual | You type a new desired capacity | A one-time change |
| Scheduled | The clock: a date and time you give | You know when demand changes, such as every Friday at 17:00 |
| Dynamic, target tracking | A metric you want kept steady, such as average CPU at 50% | Demand moves in ways you can't predict; the usual choice |
| Dynamic, step scaling | A CloudWatch alarm, with bigger steps for bigger breaches | You want to define exactly how strongly to react |
| Predictive | A forecast made from past traffic | The same pattern repeats daily or weekly and servers are slow to start |

**Target tracking** is the one to picture first, and AWS compares it to a thermostat. You set the temperature, not the hours the heating runs. Say you want the average CPU at 50%. When orders pour in and it climbs to 70%, the group adds instances until it is back near 50. When it falls to 20%, the group removes some. The metric comes from Amazon CloudWatch, which [lesson 15](/learn/clf-c02/15-logging-auditing-governance) met as the service that watches performance.

Dynamic scaling reacts, so it is always a little late: load rises first, servers follow. That is fine for a steady climb. For the delivery app's Friday, when orders jump at 18:30 and a server needs a few minutes to start, it helps to have them running already. If you know the time, schedule it. If the pattern is there but you'd rather not work out the hours, **predictive scaling** studies the history and adds capacity ahead of the forecast. The kinds can be combined: a schedule for the known rush, target tracking for the surprises.

> [!NOTE]
> The exam guide lists **AWS Auto Scaling**, a service that sits above this one. It manages scaling for several kinds of resources from one place: EC2 Auto Scaling groups, Amazon ECS tasks, Amazon DynamoDB capacity and Amazon Aurora read replicas. If a question is about EC2 instances only, both names point to the same idea. If it lists several services to scale together, the answer is AWS Auto Scaling.

## A load balancer is the front door

Now the second question: how does a phone find the right server? It doesn't. It only ever talks to the load balancer.

**Elastic Load Balancing (ELB)** is AWS's load balancing service. AWS describes a load balancer as the single point of contact for clients. Your customers use one address, and behind it servers come and go without anybody noticing. For the exam, know the four things it does:

1. **It distributes traffic** across several targets: EC2 instances, containers or IP addresses.
2. **It checks health.** It asks each target at regular intervals whether it is well, and sends traffic only to those that answer properly. A target that recovers gets traffic again.
3. **It spans Availability Zones.** If one zone fails, traffic goes to the targets in the others.
4. **It takes work off the servers.** It can handle the HTTPS encryption with a certificate from AWS Certificate Manager ([lesson 13](/learn/clf-c02/13-encryption-and-secrets)), so the servers behind it don't have to.

A load balancer is also managed and elastic itself: ELB adds capacity to it as your traffic grows.

Put the two services together and the Friday failure looks like this. At 19:40 a server dies. The load balancer notices that it no longer answers and stops sending it customers. The Auto Scaling group, which can use the load balancer's health checks as well as its own, terminates it and starts a new one. The new instance is registered with the load balancer automatically, passes its first health checks and begins to take orders. Nobody was called.

Neither service manages that alone. A load balancer in front of three servers still has three servers when sixty are needed. An Auto Scaling group without a load balancer can start sixty, but customers have no way to reach fifty-nine of them.

## Three kinds of load balancer

ELB offers three current types. They differ in how much of the traffic they read before they pass it on.

![Three load balancers. The Application Load Balancer reads the web request: requests for /menu go to the menu servers and requests for /orders go to the order servers. The Network Load Balancer looks only at the address and port, and passes millions of TCP or UDP requests per second to the servers from a fixed IP address. The Gateway Load Balancer sends all traffic through a group of firewall appliances, and then on to the application.](/learn/clf-c02/19-three-load-balancers.svg)

| Type | What it reads | What it is for |
| --- | --- | --- |
| **Application Load Balancer (ALB)** | The web request itself: HTTP, HTTPS and gRPC (layer 7) | Web applications, microservices and containers, with routing by path or host name |
| **Network Load Balancer (NLB)** | Addresses and ports only: TCP, UDP and TLS (layer 4) | Millions of requests per second at very low latency, or a fixed IP address |
| **Gateway Load Balancer (GWLB)** | Every IP packet (layer 3) | Running third-party firewalls and intrusion detection systems as a group |

The layer numbers come from the OSI model, which describes networking as seven layers from the cable (1) to the application (7). A higher layer means the load balancer understands more of what it is carrying.

An ALB is like a receptionist who asks what you came for and sends you to the right desk. An NLB is like a very fast turnstile: it doesn't ask, it just keeps the queue moving. A GWLB is the security check everyone passes through on the way in. The delivery app is a website and an API, both HTTP, so it wants an ALB. Its real-time driver tracking over UDP would want an NLB.

You may still see the **Classic Load Balancer**. It is the previous generation, and AWS recommends moving to one of the others.

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "automatically add and remove instances", "match capacity to demand" | Auto Scaling | Elastic Load Balancing, which shares traffic but adds no servers |
| "replace unhealthy instances automatically" | Auto Scaling | A load balancer, which only stops sending them traffic |
| "distribute incoming traffic across multiple instances" | Elastic Load Balancing | Auto Scaling, which never touches a request |
| "HTTP", "HTTPS", "route by URL path", "microservices" | Application Load Balancer | Network Load Balancer, which can't read a URL |
| "TCP" or "UDP", "millions of requests per second", "static IP address" | Network Load Balancer | Application Load Balancer |
| "third-party firewall", "virtual appliances", "inspect all traffic" | Gateway Load Balancer | AWS WAF, which is AWS's own web filter |
| "every weekday at 08:00", "known schedule" | Scheduled scaling | Target tracking, which reacts only after load rises |

Many questions describe a whole design and leave one piece out. Ask which problem is still unsolved: too few servers, or nobody sharing the traffic.

```exam-question
{
  "task": "3.3",
  "stem": "A company runs a web application on four Amazon EC2 instances behind a load balancer. During monthly sales the instances are overloaded and pages time out. For the rest of the month they are nearly idle. The company wants to fix both problems with the LEAST manual effort. What should it add?",
  "cues": ["overloaded", "nearly idle", "LEAST manual effort"],
  "options": [
    { "text": "A second load balancer in front of the same four instances", "why": "Traffic is already shared. Two front doors to the same four busy servers leave them just as overloaded." },
    { "text": "Larger instance types for all four instances", "why": "Bigger servers would survive the sale and then sit even more idle for the rest of the month. The size never follows demand." },
    { "text": "An Amazon EC2 Auto Scaling group for the instances", "correct": true, "why": "The group adds instances when the sale starts and removes them afterwards, so both the overload and the idle servers disappear without anyone acting." },
    { "text": "An Amazon CloudWatch dashboard showing the load on each instance", "why": "A dashboard shows the problem. Someone would still have to add and remove servers by hand." }
  ],
  "rule": "A load balancer shares traffic between the servers you have. Auto Scaling changes how many you have."
}
```

When the question is about the type of load balancer, look for the protocol first.

```exam-question
{
  "task": "3.3",
  "stem": "A company is splitting its online shop into microservices. Requests for example.com/cart must reach one group of containers and requests for example.com/search another, through a single HTTPS address. Which AWS service or feature should it use?",
  "cues": ["example.com/cart", "example.com/search", "HTTPS"],
  "options": [
    { "text": "Application Load Balancer", "correct": true, "why": "It works at the application layer, so it can read the path in each HTTPS request and send /cart and /search to different target groups." },
    { "text": "Network Load Balancer", "why": "It works with addresses and ports. Both kinds of request arrive at the same address on the same port, so it can't tell them apart." },
    { "text": "Gateway Load Balancer", "why": "It passes traffic through virtual appliances such as firewalls. It does not route web requests to application servers by path." },
    { "text": "Amazon EC2 Auto Scaling", "why": "Auto Scaling decides how many instances run. It never sees a request, so it can't route one." }
  ],
  "rule": "Routing by what is in the request (path, host name) needs a load balancer that reads it: the Application Load Balancer."
}
```

## Key takeaways

- An Auto Scaling group keeps the number of EC2 instances between a minimum and a maximum, follows demand in both directions, and replaces instances that fail.
- Auto Scaling changes the number of instances, never their size, and it adds nothing to the bill beyond the resources it runs and monitors.
- Use target tracking for demand you can't predict, scheduled scaling for times you know, and predictive scaling for patterns that repeat.
- Elastic Load Balancing gives clients one address, spreads traffic across healthy targets in several Availability Zones, and stops sending traffic to unhealthy ones.
- Choose an Application Load Balancer for HTTP and HTTPS, a Network Load Balancer for TCP and UDP at extreme speed or a fixed IP address, and a Gateway Load Balancer for third-party security appliances.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.3",
  "stem": "An Auto Scaling group has a minimum of 2, a desired capacity of 4 and a maximum of 6 instances across two Availability Zones. The load is steady when one instance suddenly fails its health check. What does the group do?",
  "cues": ["load is steady", "fails its health check"],
  "options": [
    { "text": "Nothing, because three instances is still above the minimum of 2", "why": "The minimum is only the lower limit. The group works to keep the desired capacity, which is 4." },
    { "text": "It terminates the failed instance and launches a new one to get back to 4", "correct": true, "why": "Keeping the desired number of healthy instances is part of its job, even when the load does not change." },
    { "text": "It replaces the three remaining instances with larger ones", "why": "Auto Scaling changes the number of instances, not their size." },
    { "text": "It launches instances until it reaches the maximum of 6", "why": "The maximum is the upper limit, not a target. Nothing in the scenario asks for more than the desired 4." }
  ],
  "rule": "The group always works toward the desired capacity: it replaces failed instances even when no scaling is needed."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A payroll company's application is busy from 08:00 to 10:00 on the first working day of every month, at the same level each time, and quiet otherwise. Its instances need ten minutes to start. Which approach makes sure that capacity is ready when users arrive?",
  "cues": ["on the first working day of every month", "need ten minutes to start"],
  "options": [
    { "text": "Target tracking on average CPU utilization, with no other policy", "why": "It reacts after the load has risen, and then the new instances need ten more minutes. Users would feel both delays." },
    { "text": "An Application Load Balancer across two Availability Zones", "why": "It would share the load among the instances that exist, but it does not start more of them before 08:00." },
    { "text": "Running the full number of instances all month", "why": "Capacity would be ready, but the company would pay for idle servers for almost the whole month." },
    { "text": "A scheduled scaling action shortly before 08:00", "correct": true, "why": "The time and the size of the peak are known in advance, so the group can add the instances before the first user signs in and remove them after 10:00." }
  ],
  "rule": "Time known in advance: scheduled scaling. Load that can't be predicted: target tracking."
}
```

```exam-question
{
  "task": "3.3",
  "stem": "A company wants its web application on Amazon EC2 to stay available if an instance or a whole Availability Zone fails, with failed instances replaced without human action. Which combination of steps should it take?",
  "options": [
    { "text": "Put a load balancer with health checks in front of the instances.", "correct": true, "why": "The load balancer stops sending customers to a failed instance or zone at once and directs them to the healthy ones." },
    { "text": "Run the instances in one Availability Zone, close together, for speed.", "why": "If that zone fails, every instance fails with it. The requirement names exactly this event." },
    { "text": "Move the application to one instance of the largest type available.", "why": "One server is a single point of failure, however large it is." },
    { "text": "Run the instances in an Auto Scaling group that spans several Availability Zones.", "correct": true, "why": "The group spreads the instances over the zones and launches replacements for those that fail." },
    { "text": "Create an AMI of the instance and store it in a second Region.", "why": "An image can help rebuild a server later. It does not keep the application running, and somebody would have to launch it." }
  ],
  "rule": "High availability on EC2: an Auto Scaling group over several zones to keep instances running, and a load balancer to send traffic to the healthy ones."
}
```
