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
];
