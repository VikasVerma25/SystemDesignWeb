import type { InterviewProblemInput } from "../schema";

export const urlShortener: InterviewProblemInput = {
  id: "url-shortener",
  title: "Design a URL shortener",
  prompt: "Design a service like TinyURL or bit.ly that turns long URLs into short links and redirects visitors to the original URL.",
  context:
    "A 45-minute interview. The interviewer has deliberately left out traffic numbers and feature details; it's your job to ask. A sensible, well-explained design matters more than any particular technology.",
  difficulty: "beginner",
  relatedTopics: ["url-shortener", "unique-id-generator", "caching", "client-server", "rate-limiter"],
  clarifyingQuestions: [
    { question: "What are the core features?", answer: "Create a short URL from a long one, and redirect a short URL to the long one. Custom aliases and analytics are nice-to-haves." },
    { question: "How much traffic should we expect?", answer: "About 100 million new short URLs per day. Reads (redirects) outnumber writes roughly 10 to 1." },
    { question: "How short should the code be?", answer: "As short as possible. Characters 0-9, a-z and A-Z are allowed." },
    { question: "Can links be edited or deleted? Do they expire?", answer: "Assume no edits or deletes for now, and links live for 10 years." },
    { question: "How fast must redirects be, and how available?", answer: "Redirects should feel instant (tens of milliseconds) and the service should be highly available." },
  ],
  steps: {
    requirements: {
      guidance: "Write the functional requirements (what it does) and non-functional requirements (how well). Ask the clarifying questions first, then mark which features are in scope.",
      hints: [
        "There are two core operations, one write and one read. Which is far more frequent?",
        "Non-functional: think about redirect latency, availability, and whether short codes should be guessable.",
      ],
      reference:
        "Functional: (1) given a long URL, return a unique short URL; (2) visiting a short URL redirects to the long URL. Optional: custom aliases, expiry, click analytics. Non-functional: highly available (a broken redirect breaks every link ever shared), low-latency redirects, short codes as short as possible, scale to 100M new URLs/day with a 10:1 read/write ratio. Out of scope for now: editing and deleting links.",
    },
    estimation: {
      guidance: "Estimate write and read rates, total storage over the retention period, and how many characters the short code needs. State every assumption.",
      hints: [
        "There are 86,400 seconds in a day; round to 100,000 for quick maths.",
        "With 62 possible characters, a code of length n has 62^n combinations. Compare that with the total number of URLs over 10 years.",
      ],
      reference:
        "Writes: 100M/day ≈ 100M / 86,400 ≈ 1,160/s (peaks maybe 2 to 3×). Reads at 10:1 ≈ 11,600/s. Records over 10 years: 100M × 365 × 10 = 365 billion. At ~100 bytes each that's ~36.5 TB, which is large but manageable with sharding. Code length: 62^6 ≈ 57 billion (too few), 62^7 ≈ 3.5 trillion (enough), so 7 characters.",
    },
    "api-data-model": {
      guidance: "Define the API endpoints (method, path, request, response) and the main table(s). Decide which HTTP redirect status to use.",
      hints: [
        "One endpoint creates; the other is just GET on the short path.",
        "301 (permanent) and 302 (temporary) redirects behave differently with browser caching. Which matters more here: less server load, or seeing every click?",
      ],
      reference:
        "POST /api/v1/urls with body {longUrl} returns {shortUrl}. GET /{code} returns a redirect with a Location header. Status: 301 lets browsers cache the redirect (less load, but you don't see repeat clicks); 302 sends every click through the service (more load, enables analytics). Pick based on whether analytics are required. Table urls: id (bigint, primary key), code (char(7), unique index), long_url (text), created_at. A key-value store also fits, since lookups are always by code.",
    },
    "high-level-design": {
      guidance: "Draw the main components and how requests flow between them. Use the architecture builder below, then explain it in your notes.",
      hints: [
        "Start from the request path you already know: client, load balancer, app servers, database.",
        "Redirects are read-heavy and the same popular links are hit repeatedly. What component helps? And who generates unique IDs?",
      ],
      reference:
        "Clients → load balancer → stateless web servers. Web servers read and write a database of code → long URL mappings, with a cache (e.g. Redis) in front for hot codes. A unique ID generator provides IDs for new links, which are base62-encoded into codes. Optionally, a rate limiter on the create endpoint to stop abuse.",
    },
    "data-flows": {
      guidance: "Walk through both flows step by step: creating a short URL, and following one.",
      hints: [
        "Creating: where does the unique code come from, and what gets stored?",
        "Redirecting: check the fast store first. What happens on a miss?",
      ],
      reference:
        "Create: client POSTs the long URL → web server gets a new unique ID → base62-encodes it into a 7-character code → stores (id, code, long_url) → returns the short URL. (Optionally, first check whether the long URL already has a code.) Redirect: client GETs /{code} → web server checks the cache → on a hit, returns the redirect; on a miss, reads the database, fills the cache, returns the redirect. Unknown codes return 404.",
    },
    "deep-dive": {
      guidance: "Pick the most important component and go deep. For this problem, that's usually how short codes are generated.",
      hints: [
        "There are two main approaches: hash the long URL, or encode a unique ID.",
        "Hashing needs collision handling; ID encoding needs a unique ID source and produces predictable codes.",
      ],
      reference:
        "Option A, hash + collision resolution: hash the long URL (e.g. MD5 or CRC32), take the first 7 characters, and if that code already exists, append a salt and retry. No ID service is needed, but every write requires an existence check (a Bloom filter makes this cheaper). Option B, base62 of a unique ID: get a globally unique ID (from a distributed ID generator, or ranges handed out to each server) and base62-encode it. There are no collisions and it's simple, but codes become sequential and guessable, which may leak volume or allow enumeration. Mitigate by shuffling or encrypting IDs if that matters. Option B is a common choice at this scale.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What breaks first as traffic grows? What fails, and what happens then? Name the trade-offs you made.",
      hints: [
        "Reads dominate: what if one link goes viral? What if the cache is down?",
        "Think about database size and availability, abuse of the create endpoint, and where analytics would live.",
      ],
      reference:
        "Hot links: the cache absorbs them (LRU eviction), and a CDN or edge redirect can help too. Cache failure: the database gets every read, so use read replicas and size for it. Database: 36 TB over 10 years means sharding by code (or using a horizontally scalable key-value store), plus replication for availability. Abuse: rate-limit the create endpoint per user or IP. Analytics: if needed, use 302s and log clicks asynchronously to a queue instead of writing on the redirect path. Trade-offs: 301 vs 302 (load vs analytics); ID encoding vs hashing (simplicity vs predictability).",
    },
    summary: {
      guidance: "Summarise the design in a few sentences, as you would at the end of an interview, and list what you'd improve with more time.",
      hints: [
        "Restate the requirements and the key decisions, each with its reason.",
        "Mention one or two improvements: analytics, custom aliases, expiry clean-up, multi-region.",
      ],
      reference:
        "A stateless web tier behind a load balancer creates codes by base62-encoding unique IDs and serves redirects from a cache backed by a sharded, replicated database. It handles ~1.2k writes/s and ~12k reads/s with low latency. With more time: custom aliases (with uniqueness checks), link expiry with background clean-up, asynchronous click analytics, and multi-region deployment for global latency.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "client", kind: "client", label: "Browser / app" },
      { id: "lb", kind: "load-balancer", label: "Load balancer" },
      { id: "web", kind: "service", label: "Web servers" },
      { id: "idgen", kind: "service", label: "ID generator" },
      { id: "cache", kind: "cache", label: "Cache (code → URL)" },
      { id: "db", kind: "database", label: "URL database" },
    ],
    edges: [
      { from: "client", to: "lb", label: "HTTPS" },
      { from: "lb", to: "web", label: "" },
      { from: "web", to: "idgen", label: "new ID" },
      { from: "web", to: "cache", label: "lookup" },
      { from: "web", to: "db", label: "read / write" },
    ],
  },
  alternatives: [
    "Hash-based codes instead of ID encoding: no ID service, but collision checks on every write.",
    "A key-value store (e.g. DynamoDB or Cassandra) instead of a relational database: simpler horizontal scaling for pure code lookups.",
    "301 instead of 302 redirects: much less load when analytics aren't needed.",
  ],
  commonMistakes: [
    "Skipping estimation, then being unable to justify a 7-character code or sharding.",
    "Ignoring the 10:1 read/write ratio and not caching redirects.",
    "Using auto-increment IDs on a single database without discussing how that scales or how predictable codes are.",
    "Not mentioning what happens on hash collisions.",
  ],
  followUpQuestions: [
    "How would you support custom aliases?",
    "How would you add click analytics without slowing down redirects?",
    "How would you expire links after a year?",
    "How do you stop people from shortening malicious URLs?",
  ],
  status: "reviewed",
};
