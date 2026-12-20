---
title: "Load Balancing"
description: "Spreading traffic so no single server is a single point of failure: L4 versus L7, the common algorithms, and health checks."
section: "Building Blocks"
order: 6
---

Once one server is not enough, you put several behind a load balancer: a component that spreads incoming requests across them. It does two jobs at once. It shares the load so no single machine is overwhelmed, and it keeps the system alive when a machine dies, by quietly routing around it.

## Layer 4 vs Layer 7

Load balancers come in two flavors, named after the network layer they understand:

- A **Layer 4** balancer works at the transport level. It forwards TCP or UDP without looking inside the packets. It is fast and simple because it does not parse anything.
- A **Layer 7** balancer understands HTTP. Because it can read the path, headers, and cookies, it can route `/api` to one pool and `/images` to another, terminate TLS, and do content-aware tricks. It does more work for more flexibility.

Most application setups use Layer 7 at the edge for its routing power, sometimes with Layer 4 deeper inside for raw speed.

## Balancing algorithms

How does it pick which server gets the next request?

| Algorithm | Picks the server by | Good when |
| --- | --- | --- |
| Round robin | Next one in rotation | Servers are roughly equal |
| Least connections | Fewest active requests | Requests vary in cost |
| IP hash | Hashing the client address | You want a client pinned to one server |

## Health checks and stickiness

The feature that turns a load balancer into a reliability tool is the **health check**. The balancer pings each server on a schedule, and the moment one stops answering, it removes it from rotation and sends traffic only to healthy machines. The failure becomes invisible to users.

Sometimes you need a given user to keep hitting the same server, for example when session state lives in that server's memory. That is a **sticky session**, usually done with IP hash or a cookie. Treat it as a smell, though: a system whose servers are interchangeable is far easier to scale, so prefer pushing session state into a shared store (a cache or database) and keeping the servers stateless.

The mental model to carry forward: a load balancer lets you treat a fleet of identical, disposable servers as one reliable service. The more stateless those servers are, the better that illusion holds.
