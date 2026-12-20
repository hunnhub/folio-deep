---
title: "Networking for System Design"
description: "A single, deep reference on networking for system design. Follow one request from the browser to the server through DNS, TCP, TLS, HTTP/3, CDNs and BGP, with the real outages that taught each lesson."
date: "2026-06-14"
tags: ["Networking", "Systems", "System Design"]
draft: true
---

This is a single place to learn networking for system design, starting from no assumed knowledge and going as deep as a working engineer needs. It is written to be read top to bottom the first time, then used as a reference afterward. Every concept has links to authoritative sources, and the case studies point to real post-mortems and engineering write-ups so you can verify and go deeper.

## How to read this note

The diagrams are written as ASCII and as Mermaid. ASCII always renders in any markdown viewer. Mermaid renders as a real diagram on GitHub, Obsidian, and most static site generators, and if yours does not support it, the ASCII version right next to it still works. References are inline links, and there is a consolidated list at the end.

One idea runs through the whole note: follow a single request from a browser to a server and back. Almost everything in networking is a stop along that journey, so once you can narrate the journey in detail, you understand the subject.

## The one mental model that ties everything together

When you load a web page, a lot happens in a fraction of a second. At a high level it looks like this.

```
You type a URL
   -> browser checks its caches
   -> DNS turns the name into an IP address
   -> a TCP connection is opened to that IP
   -> TLS negotiates encryption on top of TCP
   -> an HTTP request is sent
   -> it may be answered by a CDN edge near you, or forwarded to a load balancer
   -> the load balancer picks an application server
   -> the app server talks to caches and databases
   -> a response travels back the same path
   -> the browser renders it
```

```mermaid
flowchart LR
    U[You type a URL] --> BC[Browser caches]
    BC --> DNS[(DNS resolution)]
    DNS --> TCP[TCP handshake]
    TCP --> TLS[TLS handshake]
    TLS --> HTTP[HTTP request]
    HTTP --> CDN[CDN edge / Anycast]
    CDN -->|cache hit| U
    CDN -->|cache miss| LB[Load balancer]
    LB --> APP[App servers]
    APP --> DB[(Cache and database)]
    DB --> APP --> LB --> CDN --> U
```

The classic interview question "what happens when you type google.com and press enter" is just this journey told slowly. The community has spent years writing it out in extreme detail in the [what-happens-when repository](https://github.com/alex/what-happens-when), which is worth reading once in full.

## Why networking is layered

Networking is built in layers so that each layer only has to solve one problem and can trust the layer below it. The application does not worry about how bits cross a copper wire, and the wire does not worry about what a web page is.

There are two layer models you will see. The OSI model has seven layers and is mostly a teaching tool. The TCP/IP model has four layers and is closer to how the internet actually works. Here they are side by side.

```
 OSI model (7 layers)        TCP/IP model (4 layers)     Examples at this layer
 --------------------        -----------------------     ----------------------------
 7. Application          \                                HTTP, DNS, gRPC, SMTP
 6. Presentation          >  Application                  encoding, TLS sits around here
 5. Session              /                                
 4. Transport               Transport                     TCP, UDP, QUIC
 3. Network                 Internet                      IP, ICMP, BGP
 2. Data link            \   Link                         Ethernet, ARP, MAC addresses
 1. Physical             /                                cables, fibre, Wi-Fi radio
```

The key mechanism that makes layering work is encapsulation. As your data goes down the stack, each layer wraps it with its own header. On the wire it is a set of nested envelopes, and the receiving machine unwraps them in reverse.

```
 Application data
   |  HTTP adds request line and headers
   v
 [ HTTP message ]
   |  TCP adds its header (ports, sequence, ack)
   v
 [ TCP header | HTTP message ]                          <- TCP segment
   |  IP adds its header (source IP, destination IP)
   v
 [ IP header | TCP header | HTTP message ]              <- IP packet
   |  the link layer adds a frame header and trailer (MAC addresses)
   v
 [ Frame | IP | TCP | HTTP message | Frame trailer ]    <- Ethernet frame on the wire
```

A useful way to keep the layers straight is to remember what address each one uses. The link layer uses MAC addresses to move a frame between two directly connected devices. The network layer uses IP addresses to move a packet across the whole internet. The transport layer uses port numbers to deliver data to the right program on a machine. The application layer uses names and URLs that humans understand.

Reference: [Cloudflare, the OSI model](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/).

## IP addresses, ports, and sockets

An IP address identifies a machine on a network. IPv4 addresses look like `93.184.216.34` and there are only about 4.3 billion of them, which is not enough for the modern internet. IPv6 addresses look like `2606:2800:220:1:248:1893:25c8:1946` and there are effectively unlimited of them. We have run out of fresh IPv4 space, which is why techniques like NAT exist.

Network Address Translation, or NAT, lets many devices behind a home or office router share one public IPv4 address. Your laptop has a private address like `192.168.1.20` that is not reachable from the internet, and the router rewrites the addresses on the way out and back. This is why your phone and laptop can both browse at the same time through one home connection.

Addresses are grouped into ranges using CIDR notation, written like `10.0.0.0/8`. The number after the slash says how many leading bits are fixed, so `/24` is a block of 256 addresses and `/16` is a block of 65,536. You will use this constantly when designing networks, subnets, and firewall rules.

A port number identifies which program on a machine should receive the data. Some ports are well known: 80 for HTTP, 443 for HTTPS, 53 for DNS, 22 for SSH. When your browser opens a connection it uses a random high-numbered port on its own side, called an ephemeral port.

A socket is the combination of an IP address and a port. A single TCP connection is uniquely identified by four values, called the four-tuple.

```
 A TCP connection is uniquely identified by:

   ( source IP , source port , destination IP , destination port )

 Example:
   ( 203.0.113.5 : 54321  ,  93.184.216.34 : 443 )
          your laptop              the server (HTTPS)
```

This four-tuple is why one server can hold many simultaneous connections to the same client, and why a server's capacity is partly a question of how many of these tuples it can track at once. We come back to that under connection scaling.

References: [Cloudflare, what is an IP address](https://www.cloudflare.com/learning/dns/glossary/what-is-my-ip-address/), and [Cloudflare, NAT](https://www.cloudflare.com/learning/network-layer/what-is-nat/).

## DNS: turning names into addresses

People remember names, but machines route by IP address. The Domain Name System is the distributed directory that translates one into the other. It is often called the phone book of the internet, and it is one of the most important pieces of infrastructure to understand for system design, because so many global routing and failover tricks are built on top of it.

DNS is a hierarchy. At the top are the root servers, which know where to find the servers for each top-level domain like `.com` or `.org`. The top-level domain servers know where to find the authoritative servers for a specific domain like `example.com`. The authoritative servers hold the actual records. In front of all of this sits a recursive resolver, usually run by your ISP or a public provider like `8.8.8.8` or `1.1.1.1`, which does the legwork and caches the answers.

Here is a full resolution from cold cache.

```mermaid
sequenceDiagram
    participant C as Your device (stub resolver)
    participant R as Recursive resolver
    participant Root as Root server
    participant TLD as .com TLD server
    participant Auth as Authoritative server
    C->>R: What is the IP of www.example.com?
    R->>Root: What is the IP of www.example.com?
    Root-->>R: Ask the .com servers (here they are)
    R->>TLD: What is the IP of www.example.com?
    TLD-->>R: Ask example.com's authoritative servers
    R->>Auth: What is the IP of www.example.com?
    Auth-->>R: It is 93.184.216.34
    R-->>C: It is 93.184.216.34 (cached for the record's TTL)
```

In plain text the same flow is: your device asks the resolver, the resolver asks the root, then the relevant top-level domain, then the authoritative server, gets the answer, caches it, and hands it back. The first lookup is slow because of all these hops, and every lookup after that is fast because of caching. That cache lifetime is set by the record's TTL, or time to live.

DNS records come in several types. The ones worth knowing:

| Record | What it does |
| --- | --- |
| A | Maps a name to an IPv4 address |
| AAAA | Maps a name to an IPv6 address |
| CNAME | An alias from one name to another name |
| MX | Where to deliver email for the domain |
| NS | Which servers are authoritative for the domain |
| TXT | Free-form text, used for verification and email security like SPF and DKIM |
| SOA | Administrative info about the zone |
| SRV | Locates a service, used by things like SIP and some service discovery |

The difference between an A record and a CNAME is a common interview point. An A record points a name straight at an IP. A CNAME points a name at another name, which then has to be resolved again. You cannot put a CNAME at the root of a domain (the apex), which is why providers offer workarounds like ALIAS or flattening.

Why DNS matters so much in system design: because the resolver returns whatever the authoritative server decides, you can use DNS to steer traffic. GeoDNS returns a different IP depending on where the user is, so users get sent to a nearby data center. Latency-based and weighted routing split traffic across regions or shift it during a deploy. Health-checked DNS failover stops handing out the IP of a data center that has gone down. DNS is, in effect, the first and coarsest load balancer in the whole system.

You will also see DNS over HTTPS and DNS over TLS, which encrypt DNS queries so that the network in between cannot read or tamper with which sites you are visiting. Reference: [Cloudflare, DNS over TLS](https://www.cloudflare.com/learning/dns/dns-over-tls/).

References: [Cloudflare, what is DNS](https://www.cloudflare.com/learning/dns/what-is-dns/), [Cloudflare, DNS record types](https://www.cloudflare.com/learning/dns/dns-records/), and the specification itself, [RFC 1034](https://www.rfc-editor.org/rfc/rfc1034) and [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035).

### Case study: the 2021 Facebook outage

On 4 October 2021, Facebook, Instagram, and WhatsApp vanished from the internet for about six hours. This is the single best real-world story for understanding how DNS, BGP, and health checks interact, so it is worth knowing in detail.

During routine maintenance, a command meant to assess backbone capacity accidentally disconnected Facebook's data centers from each other. Facebook's authoritative DNS servers had a safety rule: if they could not reach the data centers, they would assume something was badly wrong and withdraw their own BGP route advertisements, removing themselves from the internet's map. Because the backbone was gone, every DNS server did exactly that, and so the names like `facebook.com` simply stopped resolving for the entire world. To make recovery worse, Facebook's own internal tools and even building access systems depended on the same infrastructure, so engineers could not easily get in to fix it. As one analyst put it, it was like sawing off the branch you are standing on.

The lessons are textbook system design. Your recovery tooling should not depend on the system it is meant to recover. A health check that withdraws a service can take down far more than intended when the failure is upstream of it. And DNS plus BGP together are a single point of failure for an entire company if they are not isolated carefully.

Primary source: [Meta Engineering, more details about the October 4 outage](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/). Overview: [Wikipedia, 2021 Facebook outage](https://en.wikipedia.org/wiki/2021_Facebook_outage).

### Case study: the 2016 Dyn DNS attack

On 21 October 2016, large parts of the internet including Twitter, Reddit, GitHub, Netflix, and Spotify became unreachable for hours. The target was not those sites directly. It was Dyn, a major managed DNS provider that resolved names for all of them. When Dyn's DNS infrastructure was overwhelmed, the sites that depended on it could no longer be looked up.

The attack came from the Mirai botnet, which had infected around a hundred thousand poorly secured Internet of Things devices like cameras and home routers, most of them still using default passwords. Those devices were turned into a weapon that flooded Dyn with traffic reported to reach roughly one terabit per second.

The lesson for design: a third-party dependency you do not think about, like managed DNS, can be a single point of failure for your whole product. Many companies responded by using DNS from more than one provider so that no single provider being attacked takes them offline.

References: [Cloudflare, Mirai botnet](https://www.cloudflare.com/learning/ddos/glossary/mirai-botnet/), and [CISA alert on Mirai](https://www.cisa.gov/news-events/alerts/2016/10/14/heightened-ddos-threat-posed-mirai-and-other-botnets).

## TCP and UDP: the transport layer

Once you have an IP address, you need to actually move data to a program on that machine. That is the transport layer's job, and there are two protocols that matter: TCP and UDP.

TCP is connection oriented, reliable, and ordered. It guarantees that every byte you send arrives, in order, or that you find out the connection failed. It does this with sequence numbers, acknowledgements, and retransmission of anything that gets lost. The cost is overhead and some delay. This is what the web, APIs, and most databases run on.

A TCP connection starts with the three-way handshake. The two sides agree on starting sequence numbers before any data flows.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: SYN, my starting sequence is x
    S->>C: SYN-ACK, my starting sequence is y, I got x
    C->>S: ACK, I got y
    Note over C,S: Connection established, data can flow
```

```
 Client                         Server
   |  ---------- SYN ---------->  |   "let's talk, my seq = x"
   |  <------- SYN, ACK --------  |   "ok, my seq = y, ack x+1"
   |  ---------- ACK ---------->  |   "ack y+1, here we go"
   |                              |
   |======== data flows ========>|
```

Closing a connection takes four messages (FIN and ACK in each direction), because each side has to signal that it is done sending. The detail worth remembering is just that opening and closing a TCP connection costs round trips, which is why reusing connections matters for performance.

TCP also manages two kinds of pacing. Flow control stops a fast sender from overwhelming a slow receiver, using a sliding window that the receiver advertises. Congestion control stops senders from overwhelming the network in between, starting slowly and speeding up until it sees loss, then backing off. The classic behavior is called additive increase, multiplicative decrease, and modern algorithms like CUBIC and BBR refine it. You do not need the math, but you should know that TCP deliberately probes for available bandwidth and reacts to packet loss.

TCP has one weakness that becomes important later: head-of-line blocking. Because TCP delivers a single ordered stream, if one packet is lost, everything behind it has to wait for the retransmission, even unrelated data. Hold that thought, because it is the reason HTTP/3 exists.

UDP is the opposite. It is connectionless, unreliable, and unordered. It just fires packets and does not track whether they arrive. That sounds bad, but it is exactly right when speed matters more than perfection and the application can handle the occasional loss itself. Live video, voice calls, online games, and DNS lookups all use UDP. QUIC, the protocol under HTTP/3, is also built on UDP so it can reimplement reliability in a smarter way.

Here is the comparison you should be able to recite.

| | TCP | UDP |
| --- | --- | --- |
| Connection | Yes, handshake first | No |
| Reliable delivery | Yes | No |
| Ordered | Yes | No |
| Speed and overhead | More overhead, some delay | Lean and fast |
| Good for | Web, APIs, databases, anything that must be correct | Video, voice, games, DNS, QUIC |

### Connection scaling and the C10K problem

A practical concern for any server holding many connections: each open connection consumes a file descriptor and some memory, and the server has to track every four-tuple. The historic milestone is the C10K problem, the challenge of handling ten thousand concurrent connections on one machine, which pushed servers toward event-driven, non-blocking designs instead of one thread per connection. Modern systems push far past that, but the underlying tension, that long-lived connections cost resources, is exactly why real-time systems like chat are harder to scale than simple request and response APIs. We see this in the Discord case study below.

References: [Cloudflare, TCP](https://www.cloudflare.com/learning/ddos/glossary/tcp-ip/), the TCP specification [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293), and UDP [RFC 768](https://www.rfc-editor.org/rfc/rfc768).

## TLS and HTTPS: the security layer

Raw HTTP sends everything in plain text, which means anyone between you and the server can read or change it. TLS, Transport Layer Security, is the layer that fixes this, and HTTPS is simply HTTP running on top of TLS. The older name SSL is dead, but people still say it out of habit.

TLS gives you three things. Confidentiality, so the data is encrypted and unreadable in transit. Integrity, so any tampering is detected. Authentication, so you can be sure the server really is who it claims to be, which is the part that stops someone from impersonating your bank.

Authentication works through certificates. A server presents a certificate that ties its domain name to a public key, and that certificate is signed by a Certificate Authority that browsers already trust. Your browser checks the signature chain up to a root it trusts, and if anything is wrong, like an expired or mismatched certificate, it warns you. This is the chain of trust.

The handshake sets up the encryption. In TLS 1.3, the current version, it is fast: roughly one round trip, and a repeat visit can use zero round trips with a resumed session.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello, supported ciphers, a key share
    S->>C: ServerHello, chosen cipher, key share, certificate, finished
    C->>S: Finished
    Note over C,S: Shared secret established, traffic is now encrypted
```

The improvement from TLS 1.2 to TLS 1.3 is worth knowing: 1.2 needed two round trips to set up, 1.3 needs one, and it dropped a lot of old, weak options. As of 2025, TLS 1.3 is supported by roughly three quarters of top sites and is the default for new deployments. Note also that HTTP/3 requires TLS 1.3, the two are bound together.

For service-to-service communication inside a system, you will also meet mutual TLS, or mTLS, where both sides present certificates and authenticate each other, not just the server. This is common in service meshes and zero-trust internal networks.

References: [Cloudflare, what is HTTPS](https://www.cloudflare.com/learning/ssl/what-is-https/), [Cloudflare, what happens in a TLS handshake](https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/), the TLS 1.3 specification [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), and for depth the free book [High Performance Browser Networking, TLS chapter](https://hpbn.co/transport-layer-security-tls/).

## HTTP: the application layer workhorse

HTTP is the language the web speaks. A client sends a request, the server sends a response, and that is the whole model. It is deliberately stateless, meaning the server does not remember anything about you between requests on its own, which is what lets you put many identical servers behind a load balancer.

A request has a method, a path, headers, and an optional body. The methods you need to know, and two properties that matter for design:

| Method | Purpose | Safe (no change) | Idempotent (repeat is harmless) |
| --- | --- | --- | --- |
| GET | Read a resource | Yes | Yes |
| HEAD | Like GET but headers only | Yes | Yes |
| POST | Create or trigger an action | No | No |
| PUT | Replace a resource | No | Yes |
| PATCH | Partially update | No | Not necessarily |
| DELETE | Remove a resource | No | Yes |

Idempotent means doing the request twice has the same effect as doing it once. This is not academic. It is the property that makes safe retries possible, which we come back to under reliability.

Responses carry a status code, grouped by the first digit. 2xx means success, 3xx means redirection, 4xx means the client made a mistake (like 404 not found or 401 unauthorized), and 5xx means the server failed (like 500 internal error or 503 unavailable). Knowing the families is enough to reason about most systems.

Because HTTP is stateless, sessions are layered on top using cookies. The server sends a cookie, the browser returns it on every later request, and that is how you stay logged in. Where you store the matching session state, on the server or in a signed token like a JWT, is a real design decision with tradeoffs around scaling and revocation.

### The HTTP versions, and why each one exists

This is one of the highest-value things to understand, because each version was created to fix a specific bottleneck in the previous one.

HTTP/1.1 opens a connection and sends one request at a time on it. It added keep-alive so the connection can be reused, but requests still queue, so browsers work around it by opening several connections in parallel.

HTTP/2 made one connection carry many requests at once through multiplexing, using a binary framing format and header compression. This removed the application-level queue. But it still runs on TCP, so a single lost packet stalls every stream on that connection, the head-of-line blocking problem from earlier.

HTTP/3 fixes that by abandoning TCP and running on QUIC, which is built on UDP. Each stream in QUIC handles loss independently, so one lost packet no longer blocks the others. QUIC also sets up faster (one round trip, or zero on resumption since it folds in TLS 1.3), and it survives a change of network through a connection ID, so moving from Wi-Fi to mobile data does not drop the connection.

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
| --- | --- | --- | --- |
| Runs on | TCP | TCP | QUIC over UDP |
| Concurrency | One request at a time per connection | Many multiplexed | Many, truly independent |
| Head-of-line blocking | Yes, at the request level | Yes, at the TCP level | Largely solved |
| Setup cost | TCP plus TLS round trips | TCP plus TLS round trips | One round trip, zero on resume |
| Survives network change | No | No | Yes, via connection ID |

As of late 2025, HTTP/3 is used by around a third of the top ten million websites, and major platforms and CDNs serve a large share of their traffic over it. One honest nuance from recent measurement work: HTTP/3 helps most on lossy or mobile networks, and on a fast wired connection HTTP/2 can sometimes perform as well or better, so it is not a universal win. References: [Cloudflare, what is HTTP/3](https://www.cloudflare.com/learning/performance/what-is-http3/), [IETF on the HTTP/3 publication](https://www.ietf.org/blog/http-updates/), and the QUIC specification [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000).

### API styles you will compare in design

HTTP carries more than web pages. The common ways services talk:

| Style | Shape | Good for |
| --- | --- | --- |
| REST | Resources and HTTP verbs over JSON | General web APIs, simple and familiar |
| gRPC | Binary RPC over HTTP/2 | Fast internal service-to-service calls, streaming |
| GraphQL | One endpoint, client asks for exactly the fields it wants | Flexible clients, avoiding over-fetching |
| WebSockets | A persistent two-way connection | Real-time, server pushing to client |

References: [MDN, an overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview), [MDN, HTTP methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods), and [MDN, HTTP status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status).

## Real-time communication

Plain HTTP is request and response: the client asks, the server answers. That does not fit cases where the server needs to push updates to the client, like a chat message arriving or a live score changing. There are a few ways to handle this, in increasing sophistication.

Short polling means the client asks again and again on a timer. Simple, but wasteful and laggy. Long polling means the client asks and the server holds the request open until it has something to say, then the client immediately asks again. Better, but still awkward. Server-Sent Events open a one-way stream from server to client over plain HTTP, which is perfect when only the server needs to push, like a notifications feed. WebSockets open a full two-way persistent connection, which is what you want for genuinely interactive things like chat, multiplayer, and collaborative editing.

| Approach | Direction | Cost | Use when |
| --- | --- | --- | --- |
| Short polling | Client pulls repeatedly | Wasteful | Almost never, only the simplest cases |
| Long polling | Client pulls, server waits | Moderate | A fallback when WebSockets are unavailable |
| Server-Sent Events | Server to client, one way | Cheap | Live feeds, notifications, dashboards |
| WebSockets | Both ways, persistent | One connection held open per client | Chat, games, live collaboration |
| WebRTC | Peer to peer, both ways | Complex setup | Low-latency audio and video |

The thing to internalize: a persistent connection per user is powerful but expensive, because the server must hold that connection's state and resources for as long as the user is online. That is exactly the scaling tension from the C10K discussion.

### Case study: Discord and real-time at scale

Discord is a clean example of these tradeoffs. Every connected client holds a persistent WebSocket connection to what Discord calls the Gateway, and the server pushes events like new messages, typing indicators, and presence updates down that connection rather than making clients poll. For voice, where latency matters even more, Discord uses WebRTC with a client-server model rather than peer to peer, because peer to peer becomes too expensive once many people are in a channel. Discord has reported handling millions of concurrent connections, which is the real-world version of the connection-scaling problem.

Primary source: [Discord, how Discord handles two and a half million concurrent voice users](https://discord.com/blog/how-discord-handles-two-and-half-million-concurrent-voice-users-using-webrtc).

References: [MDN, the WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API), and the WebSocket specification [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455).

## The components in the request path

Between the browser and the application server sit several pieces that almost every large system has. These are the building blocks you arrange in a design.

A forward proxy sits in front of clients and makes requests on their behalf, often for filtering or privacy. A reverse proxy sits in front of servers and handles requests on their behalf, which is far more common in system design. A reverse proxy can terminate TLS, cache responses, hide the real servers, and spread load. Nginx and Envoy are typical examples.

A load balancer spreads incoming traffic across many servers so no single one is overwhelmed, and so the system survives a server failing. There are two flavors. A layer 4 load balancer works at the transport level, forwarding TCP or UDP without looking inside, which is fast. A layer 7 load balancer understands HTTP, so it can route based on the path, headers, or cookies, which is more flexible but does more work. The common balancing algorithms are round robin (rotate through servers), least connections (send to the least busy), and hashing on something like client IP (to keep a user on one server). Health checks let the balancer stop sending traffic to a server that has stopped responding, and sticky sessions keep a given user pinned to the same server when needed.

An API gateway is a specialized reverse proxy for APIs that centralizes things like authentication, rate limiting, and routing to the right backend service, so each service does not reimplement them.

A Content Delivery Network is a global fleet of caching servers placed close to users. Static content like images, video, scripts, and styles is served from an edge near the user instead of from a distant origin, which cuts latency dramatically and takes load off the origin. CDNs fill their caches in two ways: pull, where the edge fetches from the origin on the first request and caches it, and push, where you upload content to the edge ahead of time. How long the edge keeps content is governed by cache headers and TTLs, and the genuinely hard part, as the saying goes, is cache invalidation, deciding when cached content is stale.

### Case study: Netflix Open Connect

Netflix built its own CDN, called Open Connect, rather than relying entirely on third parties, because video is enormous and latency-sensitive. The core idea is to put Netflix's own caching servers, called Open Connect Appliances, physically inside ISP networks and at internet exchange points, as close to viewers as possible. These appliances run FreeBSD and Nginx and are given to qualifying ISPs at no charge. Because the content lives next to the viewer, the vast majority of Netflix traffic never crosses the expensive long-distance internet backbone. The appliances are filled ahead of demand through proactive caching during off-peak hours, so the popular shows are already local before you press play. Netflix uses BGP to steer viewers to the nearest appliance.

This is the CDN concept taken to its logical end: do not just cache near the user, put your hardware inside the user's ISP. Primary sources: [Netflix Open Connect](https://openconnect.netflix.com/), [Netflix, how it works with ISPs](https://about.netflix.com/en/news/how-netflix-works-with-isps-around-the-globe-to-deliver-a-great-viewing-experience), and a technical write-up on [APNIC](https://blog.apnic.net/2018/06/20/netflix-content-distribution-through-open-connect/).

## How the internet routes: BGP, autonomous systems, and anycast

To understand global systems and the outages above, you need a working picture of how traffic finds its way across the internet.

The internet is a network of networks. Each large network, like an ISP or a big company, is an Autonomous System with its own number. The Border Gateway Protocol, BGP, is how these networks tell each other which ranges of IP addresses they can deliver to, and which path traffic should take. When a network advertises a route, the rest of the internet learns it can reach those addresses through that network. When it withdraws a route, those addresses become unreachable, which is precisely what happened in the Facebook outage when its DNS servers pulled their own routes.

Normally one IP address lives in one place, which is called unicast. Anycast is the trick of announcing the same IP address from many locations at once. Routers then deliver each user to the nearest location announcing that address. This is the foundation of modern CDNs and DDoS protection. It means a single advertised address is actually served by dozens of data centers, traffic naturally goes to a close one, and if one location fails or is flooded, traffic simply routes to another.

### Case study: Cloudflare and anycast

Cloudflare runs its whole network on anycast, which it describes as load balancing without traditional load balancers. The same IP is announced from data centers worldwide, so a user's request lands at a nearby one automatically. This also makes the network naturally resistant to volumetric DDoS attacks, because an attack aimed at one IP gets spread across the entire global network's capacity instead of hitting one machine. Inside each data center, Cloudflare still spreads packets across servers using its own layer 4 load balancer.

References: [Cloudflare, what is anycast](https://www.cloudflare.com/learning/cdn/glossary/anycast-network/), [Cloudflare, anycast DNS](https://www.cloudflare.com/learning/dns/what-is-anycast-dns/), [Cloudflare, what is BGP](https://www.cloudflare.com/learning/security/glossary/what-is-bgp/), and a technical deep dive on [Cloudflare's autonomous edge](https://blog.cloudflare.com/deep-dive-cloudflare-autonomous-edge-ddos-protection/).

## Performance: latency, bandwidth, and throughput

Three words that get mixed up. Latency is how long one piece of data takes to get there, measured as a delay. Bandwidth is how much data the pipe can carry at once, its width. Throughput is how much you actually achieve in practice, which is usually less than the bandwidth because of overhead and congestion. A useful image: bandwidth is how many lanes the highway has, latency is how long the drive takes, and throughput is how many cars actually arrive per minute.

Round trip time, RTT, is the time for a message to go and a reply to come back, and it is the number that dominates web performance, because every handshake and every request costs at least one RTT. There is a hard floor set by physics: light in fibre travels at about two thirds of the speed of light, so a round trip between continents simply cannot beat a certain number of milliseconds no matter how much bandwidth you buy. This is the deep reason CDNs exist. The only way to beat the speed of light is to not send the request that far, by serving from somewhere closer.

Because round trips are expensive, a lot of performance work is about avoiding them. Reusing connections with keep-alive instead of opening a new one each time, pooling connections on the server side, resuming TLS sessions to skip the full handshake, and the whole motivation behind HTTP/2 multiplexing and HTTP/3's faster setup are all variations on the same goal: fewer round trips.

It helps to memorize the rough order of magnitude of common operations, because they shape every design. Reading from memory is on the order of nanoseconds, reading from an SSD is tens of microseconds, a round trip within a data center is well under a millisecond, and a round trip between continents is well over a hundred milliseconds. The interactive version of these figures is worth bookmarking: [latency numbers every programmer should know](https://colin-scott.github.io/personal_website/research/interactive_latency.html).

## Reliability and failure at the network layer

Networks are unreliable by nature. Designing for that is most of the job.

Timeouts are the starting point: never wait forever for a response, because a hung dependency will pile up requests and take down the caller. Once you have timeouts you need retries, but naive retries are dangerous, because if a service is struggling, everyone retrying at once makes it worse. The fix is exponential backoff with jitter: wait a bit longer after each failure, and add randomness so that all the clients do not retry in sync. This combination is one of the most important practical patterns in distributed systems, and Amazon documents it well in the [AWS Builders' Library](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).

Retries only work safely if the operation is idempotent, which is why that HTTP property mattered earlier. If retrying a payment could charge a customer twice, you protect it with an idempotency key, a unique token the server uses to recognize and ignore a duplicate. Stripe has a clear write-up: [designing robust and predictable APIs with idempotency](https://stripe.com/blog/idempotency).

A circuit breaker stops a caller from hammering a dependency that is clearly failing: after enough failures it trips and fails fast for a while, giving the dependency room to recover, then cautiously tries again. It is borrowed straight from electrical engineering.

On the attack side, a Distributed Denial of Service attack tries to overwhelm a target with traffic from many sources. They come in flavors: volumetric attacks that flood the bandwidth, protocol attacks that exhaust connection resources (a SYN flood opens half-finished TCP handshakes, which is why SYN cookies exist), and application-layer attacks that send expensive requests that look legitimate. Mitigation leans on the same ideas we have seen: anycast to spread the load across a huge network, rate limiting to cap abusive callers, and traffic scrubbing to filter out the bad packets. Stripe's [rate limiter write-up](https://stripe.com/blog/rate-limiters) is a good practical read.

DNS has its own attacks. Cache poisoning, or DNS spoofing, tricks a resolver into caching a wrong answer so users get sent to a malicious server, which is part of why DNSSEC and encrypted DNS exist. DNS amplification abuses open resolvers to reflect a flood of traffic at a victim. BGP hijacking is when a network announces routes it should not, pulling traffic toward itself, which can be used to intercept or black-hole traffic. And the reason TLS matters everywhere is that without it, anyone on the path can run a man-in-the-middle attack, reading and altering traffic silently.

Reference: [Cloudflare, what is a DDoS attack](https://www.cloudflare.com/learning/ddos/what-is-a-ddos-attack/).

## The full request lifecycle, end to end

Now put it all together. Here is the whole journey for loading a page over HTTPS, assuming nothing is cached.

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as DNS Resolver
    participant E as CDN Edge (Anycast)
    participant L as Load Balancer
    participant A as App Server
    participant D as Database / Cache
    B->>R: Resolve www.example.com
    R-->>B: 93.184.216.34 (nearest edge via anycast)
    B->>E: TCP handshake (SYN, SYN-ACK, ACK)
    B->>E: TLS handshake (ClientHello ... Finished)
    B->>E: HTTP GET /
    alt content is cached at the edge
        E-->>B: 200 OK from cache
    else not cached
        E->>L: forward request
        L->>A: route to a healthy app server
        A->>D: query data
        D-->>A: results
        A-->>L: 200 OK
        L-->>E: 200 OK
        E-->>B: 200 OK (and cache it for next time)
    end
    Note over B: Parse HTML, request CSS, JS, images, then render
```

In words: the browser resolves the name through DNS, which thanks to anycast points at a nearby edge. It opens a TCP connection, negotiates TLS on top, and sends the HTTP request. If the edge has the content cached, it answers immediately. If not, it forwards to a load balancer, which picks a healthy application server, which reads from caches and databases and builds a response that travels all the way back and gets cached on the way. Finally the browser parses the HTML, fetches the linked resources, and renders the page. Every section of this note is one step in that sequence.

## Interview questions, with model answers and references

These are the networking questions that actually come up. Each answer is the short version you would say out loud, with a pointer to where the detail lives above.

What happens when you type google.com and press enter. Walk the lifecycle: browser caches, then DNS resolution through resolver, root, top-level domain, and authoritative servers, then a TCP handshake, then TLS, then the HTTP request, possibly answered by a CDN edge, otherwise a load balancer and app servers and databases, then the response comes back and the browser renders it. The exhaustive version is the [what-happens-when repo](https://github.com/alex/what-happens-when).

TCP versus UDP, and when to use each. TCP is reliable and ordered with a handshake, used for the web, APIs, and databases. UDP is fast and connectionless with no guarantees, used for video, voice, games, DNS, and QUIC. Choose UDP when speed beats perfect delivery and the application can tolerate or handle loss.

How does HTTPS work, and what does a certificate prove. HTTPS is HTTP over TLS, giving confidentiality, integrity, and authentication. The certificate, signed by a trusted Certificate Authority, proves the server owns the domain by binding the domain to a public key, and the browser verifies the signature chain to a trusted root.

How does DNS resolution work, and what is the difference between an A record and a CNAME. The resolver walks the hierarchy from root to top-level domain to authoritative server and caches the result for the TTL. An A record maps a name directly to an IP, a CNAME maps a name to another name that must be resolved again, and you cannot use a CNAME at the domain apex.

Layer 4 versus layer 7 load balancing. Layer 4 forwards TCP or UDP without inspecting the contents, which is fast. Layer 7 understands HTTP, so it can route by path, header, or cookie, at the cost of doing more work. Use layer 7 when you need content-aware routing.

How does a CDN work, and what is anycast. A CDN caches content on edge servers close to users to cut latency and offload the origin. Anycast announces one IP from many locations so users reach the nearest one automatically, which also spreads load and absorbs DDoS traffic. Netflix Open Connect and Cloudflare are the standard examples.

HTTP/1.1 versus HTTP/2 versus HTTP/3. 1.1 sends one request at a time per connection. 2 multiplexes many requests on one connection but still suffers TCP head-of-line blocking. 3 runs on QUIC over UDP, so streams are independent, setup is faster, and connections survive a network change.

WebSockets versus long polling versus Server-Sent Events. Long polling is a workaround where the server holds a request open. Server-Sent Events are a one-way server-to-client stream, good for feeds. WebSockets are a full two-way persistent connection, good for chat and games. The cost of WebSockets is holding a connection and its state per user.

What is head-of-line blocking, and where does it happen. It is when one stuck item blocks everything behind it. It happens at the request level in HTTP/1.1, and at the TCP level in HTTP/2 because one lost packet stalls all streams on the connection. QUIC and HTTP/3 largely solve it by making streams independent.

How do you make a global service low-latency. Serve from close to the user. Use a CDN for static content and edge locations or regional deployments for dynamic content, route users to the nearest region with anycast or GeoDNS, reuse connections to cut round trips, and accept that the speed of light sets a floor that only proximity can beat.

What is idempotency, and why does it matter for retries. An idempotent operation has the same effect whether you run it once or many times. It matters because networks fail and clients retry, so non-idempotent operations like a payment need an idempotency key to avoid double execution. See [Stripe on idempotency](https://stripe.com/blog/idempotency).

For full design questions where networking is central, like a chat system, a rate limiter, or a video streaming service, the case studies above are the right reference points: Discord for real-time connections, Cloudflare for anycast and DDoS, and Netflix Open Connect for content delivery.

## A compact cheat sheet

- IP address: identifies a machine. Port: identifies a program on it. Socket: the pair. A TCP connection is a four-tuple of source IP, source port, destination IP, destination port.
- DNS: turns names into IPs through resolver, root, top-level domain, and authoritative servers, cached for the TTL. A record points to an IP, CNAME points to another name.
- TCP: reliable, ordered, handshake first. UDP: fast, connectionless, no guarantees.
- TLS: encryption, integrity, and authentication. HTTPS is HTTP over TLS. Version 1.3 is one round trip and is required by HTTP/3.
- HTTP methods: GET and PUT and DELETE are idempotent, POST is not. Status codes: 2xx success, 3xx redirect, 4xx client error, 5xx server error.
- HTTP versions: 1.1 one at a time, 2 multiplexed on TCP, 3 on QUIC over UDP with independent streams.
- Real-time: Server-Sent Events for one-way push, WebSockets for two-way, WebRTC for media.
- Reverse proxy fronts servers. Load balancer spreads traffic, layer 4 is fast, layer 7 is content-aware. CDN caches near users. Anycast announces one IP from many places.
- Latency is delay, bandwidth is capacity, throughput is what you actually get. Round trips dominate, and the speed of light is the floor.
- Reliability: timeouts, then retries with exponential backoff and jitter, made safe by idempotency, with circuit breakers to fail fast.

## References and further reading

Free books and courses:
- [High Performance Browser Networking](https://hpbn.co/), the full book free online, the best single resource for this material.
- [Latency numbers every programmer should know](https://colin-scott.github.io/personal_website/research/interactive_latency.html), interactive.
- [The what-happens-when repository](https://github.com/alex/what-happens-when), the exhaustive answer to the classic interview question.

Authoritative documentation:
- Cloudflare Learning Center, clear explainers on [DNS](https://www.cloudflare.com/learning/dns/what-is-dns/), [the OSI model](https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/), [TLS handshakes](https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/), [HTTPS](https://www.cloudflare.com/learning/ssl/what-is-https/), [CDNs](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/), [anycast](https://www.cloudflare.com/learning/cdn/glossary/anycast-network/), [BGP](https://www.cloudflare.com/learning/security/glossary/what-is-bgp/), and [DDoS](https://www.cloudflare.com/learning/ddos/what-is-a-ddos-attack/).
- MDN Web Docs on [HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview), [methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods), [status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status), and the [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API).
- The specifications: [DNS, RFC 1035](https://www.rfc-editor.org/rfc/rfc1035), [TCP, RFC 9293](https://www.rfc-editor.org/rfc/rfc9293), [UDP, RFC 768](https://www.rfc-editor.org/rfc/rfc768), [TLS 1.3, RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), [HTTP semantics, RFC 9110](https://www.rfc-editor.org/rfc/rfc9110), [HTTP/2, RFC 9113](https://www.rfc-editor.org/rfc/rfc9113), [HTTP/3, RFC 9114](https://www.rfc-editor.org/rfc/rfc9114), [QUIC, RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), [WebSocket, RFC 6455](https://www.rfc-editor.org/rfc/rfc6455).

Case studies:
- The 2021 Facebook outage: [Meta Engineering post-mortem](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) and [Wikipedia overview](https://en.wikipedia.org/wiki/2021_Facebook_outage).
- The 2016 Dyn DNS attack: [Cloudflare on the Mirai botnet](https://www.cloudflare.com/learning/ddos/glossary/mirai-botnet/) and [CISA's alert](https://www.cisa.gov/news-events/alerts/2016/10/14/heightened-ddos-threat-posed-mirai-and-other-botnets).
- Netflix Open Connect: [Netflix's own site](https://openconnect.netflix.com/) and an [APNIC technical write-up](https://blog.apnic.net/2018/06/20/netflix-content-distribution-through-open-connect/).
- Discord real-time: [Discord on WebRTC voice at scale](https://discord.com/blog/how-discord-handles-two-and-half-million-concurrent-voice-users-using-webrtc).
- Cloudflare anycast and edge: [the autonomous edge deep dive](https://blog.cloudflare.com/deep-dive-cloudflare-autonomous-edge-ddos-protection/).

Reliability patterns:
- [AWS Builders' Library, timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
- [Stripe, idempotency](https://stripe.com/blog/idempotency) and [Stripe, rate limiters](https://stripe.com/blog/rate-limiters).
