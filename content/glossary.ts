import type { GlossaryTerm } from "./schema";

/** Plain-language definitions. Keep each definition to one or two sentences. */
export const glossary: GlossaryTerm[] = [
  {
    id: "system-design",
    term: "System design",
    definition:
      "Deciding which components a software system needs, how they connect, and how data flows between them so the system meets its requirements.",
  },
  {
    id: "functional-requirement",
    term: "Functional requirement",
    definition: "Something the system must do, such as 'users can upload a photo' or 'users can send a message'.",
  },
  {
    id: "non-functional-requirement",
    term: "Non-functional requirement",
    definition:
      "How well the system must do it: speed, availability, scale, cost, security. For example, 'feeds load in under 200 ms'.",
  },
  {
    id: "trade-off",
    term: "Trade-off",
    definition:
      "Gaining one property by giving up some of another, such as faster reads in exchange for more storage or slightly stale data.",
  },
  {
    id: "scalability",
    term: "Scalability",
    definition: "A system's ability to handle more load (users, data, requests) by adding resources, without a redesign.",
  },
  {
    id: "client",
    term: "Client",
    definition: "The program that asks for something: a browser, a mobile app, or another service making a request.",
  },
  {
    id: "server",
    term: "Server",
    definition: "A program (and the machine it runs on) that waits for requests, does the work, and sends back responses.",
  },
  {
    id: "request",
    term: "Request",
    definition: "A message from a client asking a server to do something, such as 'give me product 42'.",
  },
  {
    id: "response",
    term: "Response",
    definition: "The server's reply to a request: the result (or an error) plus a status code saying how it went.",
  },
  {
    id: "api",
    term: "API",
    definition:
      "Application Programming Interface: the agreed set of requests a server accepts and the responses it returns. It is the contract between client and server.",
  },
  {
    id: "http",
    term: "HTTP",
    definition:
      "HyperText Transfer Protocol: the standard format for web requests and responses. HTTPS is HTTP over an encrypted connection.",
  },
  {
    id: "status-code",
    term: "HTTP status code",
    definition:
      "A three-digit number in every HTTP response: 2xx success, 3xx redirect, 4xx the client made a mistake, 5xx the server failed.",
    note: "Examples: 200 OK, 404 Not Found, 429 Too Many Requests, 500 Internal Server Error, 503 Service Unavailable.",
  },
  {
    id: "ip-address",
    term: "IP address",
    definition: "The numeric address of a machine on a network, like 93.184.216.34. Computers route traffic using these.",
  },
  {
    id: "dns",
    term: "DNS",
    definition:
      "Domain Name System: the internet's phone book. It turns a name like example.com into the IP address of a server.",
  },
  {
    id: "load-balancer",
    term: "Load balancer",
    definition:
      "A component that receives incoming requests and spreads them across several servers, skipping any that are unhealthy.",
  },
  {
    id: "cache",
    term: "Cache",
    definition:
      "A small, fast store (usually in memory) that keeps copies of frequently used data so it doesn't have to be fetched from a slower source again.",
  },
  {
    id: "cache-hit",
    term: "Cache hit / miss",
    definition:
      "A hit means the data was found in the cache. A miss means it wasn't, so the system must fetch it from the slower source.",
  },
  {
    id: "database",
    term: "Database",
    definition: "Software that stores data durably (it survives restarts) and lets you query and update it.",
  },
  {
    id: "latency",
    term: "Latency",
    definition: "How long one operation takes from start to finish, such as the time between sending a request and getting the response.",
  },
  {
    id: "throughput",
    term: "Throughput",
    definition: "How much work a system completes per unit of time, such as requests per second.",
  },
  {
    id: "rate-limiter",
    term: "Rate limiter",
    definition: "A component that caps how many requests a client may make in a time period and rejects or delays the excess.",
  },
  {
    id: "token-bucket",
    term: "Token bucket",
    definition:
      "A rate-limiting algorithm: a bucket of tokens refills at a steady rate, each request spends one token, and requests are rejected when the bucket is empty.",
  },
  {
    id: "http-429",
    term: "HTTP 429",
    definition:
      "The 'Too Many Requests' status code. A server returns it when a client has hit its rate limit, often with a Retry-After header.",
  },
  {
    id: "api-gateway",
    term: "API gateway",
    definition:
      "A single entry point in front of backend services that handles shared jobs such as authentication, routing, and rate limiting.",
  },
  {
    id: "middleware",
    term: "Middleware",
    definition: "Code that sits between the incoming request and your application logic and can inspect, change, or reject the request.",
  },
  {
    id: "ddos",
    term: "DoS / DDoS",
    definition:
      "(Distributed) Denial of Service: flooding a system with traffic so real users can't get through. 'Distributed' means it comes from many machines.",
  },
  {
    id: "redis",
    term: "Redis",
    definition:
      "A popular in-memory data store, often used for caches and counters because reads and writes take well under a millisecond.",
  },
  {
    id: "race-condition",
    term: "Race condition",
    definition:
      "A bug where the result depends on the timing of operations running at the same time, such as two requests reading and updating the same counter.",
  },
  {
    id: "atomic-operation",
    term: "Atomic operation",
    definition: "An operation that happens completely or not at all, with no other operation able to see or interfere with it halfway.",
  },
  {
    id: "rest",
    term: "REST",
    definition:
      "A common style for web APIs: resources are identified by URLs (like /orders/42) and acted on with standard HTTP methods (GET, POST, PUT, DELETE).",
  },
  {
    id: "json",
    term: "JSON",
    definition:
      "JavaScript Object Notation: a simple text format for structured data, like {\"id\": 42, \"name\": \"Ada\"}. Most web APIs send and receive JSON.",
  },
  {
    id: "idempotent",
    term: "Idempotent",
    definition:
      "An operation that has the same effect whether it runs once or several times. Deleting order 42 twice leaves it deleted; charging a card twice does not.",
  },
  {
    id: "pagination",
    term: "Pagination",
    definition:
      "Returning a large list in pages (e.g. 20 items at a time) instead of all at once.",
  },
  {
    id: "relational-database",
    term: "Relational database",
    definition:
      "A database that stores data in tables with a fixed schema and lets you combine tables with SQL joins. Examples: PostgreSQL, MySQL.",
  },
  {
    id: "nosql",
    term: "NoSQL",
    definition:
      "A broad family of non-relational databases: key-value, document, wide-column and graph stores. Usually more flexible schemas and simpler horizontal scaling, with trade-offs.",
  },
  {
    id: "primary-key",
    term: "Primary key",
    definition:
      "The column (or columns) that uniquely identifies each row in a table, like a user's id.",
  },
  {
    id: "index",
    term: "Index",
    definition:
      "An extra data structure that lets the database find rows by a column quickly, like a book's index. Speeds up reads; costs storage and slows writes slightly.",
  },
  {
    id: "transaction",
    term: "Transaction",
    definition:
      "A group of database changes that succeed or fail together. Transferring money debits one account and credits another, or does neither.",
  },
  {
    id: "normalization",
    term: "Normalization",
    definition:
      "Organising tables so each fact is stored once (e.g. a user's name lives only in the users table). Avoids inconsistent copies; needs joins to read.",
  },
  {
    id: "denormalization",
    term: "Denormalization",
    definition:
      "Deliberately copying data into several places so reads are faster, at the cost of keeping the copies in sync.",
  },
  {
    id: "percentile",
    term: "Percentile (p50, p99)",
    definition:
      "p99 latency is the time within which 99% of requests finish; the slowest 1% take longer. p50 is the median.",
  },
  {
    id: "availability",
    term: "Availability",
    definition:
      "The fraction of time a system is up and serving requests, often written as 'nines': 99.9% is 'three nines'.",
  },
  {
    id: "reliability",
    term: "Reliability",
    definition:
      "How consistently a system does the right thing over time, without failures or wrong results.",
  },
  {
    id: "sla",
    term: "SLA / SLO",
    definition:
      "An SLO is an internal target (e.g. 99.9% of requests succeed). An SLA is a promise to customers, usually with penalties if broken.",
  },
  {
    id: "single-point-of-failure",
    term: "Single point of failure",
    definition:
      "A component whose failure takes the whole system down because nothing else can take over.",
  },
  {
    id: "replication",
    term: "Replication",
    definition:
      "Keeping copies of the same data on several machines, for availability and to spread reads.",
  },
  {
    id: "read-replica",
    term: "Read replica",
    definition:
      "A copy of a database that receives changes from the primary and serves read queries. It may lag slightly behind.",
  },
  {
    id: "cache-aside",
    term: "Cache-aside",
    definition:
      "The most common caching pattern: the app checks the cache first; on a miss it reads the database and puts the result in the cache.",
  },
  {
    id: "ttl",
    term: "TTL",
    definition:
      "Time to live: how long a cached item is kept before it expires and must be fetched again.",
  },
  {
    id: "cache-invalidation",
    term: "Cache invalidation",
    definition:
      "Removing or updating cached data when the underlying data changes, so users don't see stale values.",
  },
  {
    id: "eviction",
    term: "Eviction",
    definition:
      "Removing items from a full cache to make room. LRU (least recently used) evicts what hasn't been read for longest.",
  },
  {
    id: "cdn",
    term: "CDN",
    definition:
      "Content Delivery Network: servers around the world that cache static files (images, video, scripts) close to users.",
  },
  {
    id: "health-check",
    term: "Health check",
    definition:
      "A regular probe (e.g. GET /health) a load balancer sends to each server to decide whether to send it traffic.",
  },
  {
    id: "round-robin",
    term: "Round robin",
    definition:
      "A load-balancing algorithm that sends each new request to the next server in turn.",
  },
  {
    id: "sticky-session",
    term: "Sticky session",
    definition:
      "Routing all of a user's requests to the same server, usually because that server holds their session in memory.",
  },
  {
    id: "vertical-scaling",
    term: "Vertical scaling",
    definition:
      "Scaling up: giving one machine more CPU, memory or disk.",
  },
  {
    id: "horizontal-scaling",
    term: "Horizontal scaling",
    definition:
      "Scaling out: adding more machines and spreading the work across them.",
  },
  {
    id: "sharding",
    term: "Sharding",
    definition:
      "Splitting one large dataset across several databases, each holding a part (a shard), e.g. by user id.",
  },
  {
    id: "stateless",
    term: "Stateless service",
    definition:
      "A service that keeps no per-user data in its own memory between requests, so any instance can handle any request.",
  },
  {
    id: "session",
    term: "Session",
    definition:
      "Information about a logged-in user (who they are, what's in their cart) kept between requests.",
  },
  {
    id: "jwt",
    term: "JWT",
    definition:
      "JSON Web Token: a signed token the client sends with each request, carrying who the user is so servers don't need to look up a session.",
  },
  {
    id: "qps",
    term: "QPS",
    definition:
      "Queries (or requests) per second: the usual unit for traffic.",
  },
  {
    id: "dau",
    term: "DAU",
    definition:
      "Daily active users: how many distinct people use the product in a day.",
  },
  {
    id: "back-of-the-envelope",
    term: "Back-of-the-envelope estimate",
    definition:
      "A quick, rough calculation using round numbers and stated assumptions, to get the order of magnitude right.",
  },
];
