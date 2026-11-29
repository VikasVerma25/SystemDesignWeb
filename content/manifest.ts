/**
 * Planned curriculum (Phase 7). Single source for topic ids, titles, stages and
 * prerequisites so independently written topics fit together. The folder validation
 * test checks every topic folder against this list.
 */
export type PlannedTopic = { title: string; stage: number; prerequisites: string[]; optional?: boolean; problem?: boolean };

export const MANIFEST: Record<string, PlannedTopic> = {
  // Existing
  "what-is-system-design": { title: "What is system design?", stage: 0, prerequisites: [] },
  "client-server": { title: "Clients, servers and the request lifecycle", stage: 1, prerequisites: ["what-is-system-design"] },
  "rate-limiter": { title: "Rate limiter", stage: 2, prerequisites: ["client-server"] },

  // Batch A — Stage 0/1 foundations
  "how-to-use": { title: "How to use this platform", stage: 0, prerequisites: [] },
  "apis-http": { title: "APIs and HTTP in depth", stage: 1, prerequisites: ["client-server"] },
  databases: { title: "Databases and data modeling", stage: 1, prerequisites: ["apis-http"] },
  "latency-availability": { title: "Latency, throughput and availability", stage: 1, prerequisites: ["client-server"] },
  caching: { title: "Caching", stage: 1, prerequisites: ["databases", "latency-availability"] },
  "load-balancing": { title: "Load balancing", stage: 1, prerequisites: ["client-server"] },
  scaling: { title: "Vertical vs horizontal scaling", stage: 1, prerequisites: ["load-balancing"] },
  stateless: { title: "Stateless services", stage: 1, prerequisites: ["scaling"] },
  estimation: { title: "Back-of-the-envelope estimation", stage: 1, prerequisites: ["latency-availability"] },
  "interview-framework": { title: "The system design interview framework", stage: 1, prerequisites: ["what-is-system-design", "estimation"] },

  // Batch B — Stage 2 building blocks
  "replication-sharding": { title: "Replication, partitioning and sharding", stage: 2, prerequisites: ["databases", "scaling"] },
  consistency: { title: "Consistency and failure handling", stage: 2, prerequisites: ["replication-sharding"] },
  "consistent-hashing": { title: "Consistent hashing", stage: 2, prerequisites: ["replication-sharding"] },
  "key-value-store": { title: "Key-value store", stage: 2, prerequisites: ["consistent-hashing", "consistency"] },
  "unique-id-generator": { title: "Unique ID generator", stage: 2, prerequisites: ["databases"] },
  queues: { title: "Queues and asynchronous processing", stage: 2, prerequisites: ["stateless"] },

  // Batch C — Stage 3 common designs (each with an interview problem)
  "url-shortener": { title: "URL shortener", stage: 3, prerequisites: ["unique-id-generator", "caching"] },
  "notification-system": { title: "Notification system", stage: 3, prerequisites: ["queues"], problem: true },
  "news-feed": { title: "News feed", stage: 3, prerequisites: ["caching", "queues"], problem: true },
  "chat-system": { title: "Chat system", stage: 3, prerequisites: ["queues", "stateless"], problem: true },
  "search-autocomplete": { title: "Search autocomplete", stage: 3, prerequisites: ["caching"], problem: true },
  "web-crawler": { title: "Web crawler", stage: 3, prerequisites: ["queues"], problem: true },

  // Batch D — Stage 4 media, storage, location
  "object-storage": { title: "S3-like object storage", stage: 4, prerequisites: ["replication-sharding"] },
  youtube: { title: "YouTube", stage: 4, prerequisites: ["object-storage", "caching", "queues"] },
  "google-drive": { title: "Google Drive", stage: 4, prerequisites: ["object-storage"] },
  "proximity-service": { title: "Proximity service", stage: 4, prerequisites: ["databases", "caching"] },
  "nearby-friends": { title: "Nearby friends", stage: 4, prerequisites: ["proximity-service", "chat-system"] },
  "google-maps": { title: "Google Maps", stage: 4, prerequisites: ["proximity-service"] },

  // Batch E — Stage 5 advanced (optional)
  "message-queue": { title: "Distributed message queue", stage: 5, prerequisites: ["queues", "replication-sharding"], optional: true },
  monitoring: { title: "Metrics, monitoring and alerting", stage: 5, prerequisites: ["queues"], optional: true },
  "ad-click-aggregation": { title: "Ad click event aggregation", stage: 5, prerequisites: ["message-queue"], optional: true },
  "hotel-reservation": { title: "Hotel reservation", stage: 5, prerequisites: ["consistency"], optional: true },
  "distributed-email": { title: "Distributed email", stage: 5, prerequisites: ["object-storage"], optional: true },
  leaderboard: { title: "Real-time gaming leaderboard", stage: 5, prerequisites: ["caching"], optional: true },
  "payment-system": { title: "Payment system", stage: 5, prerequisites: ["consistency", "apis-http"], optional: true },
  "digital-wallet": { title: "Digital wallet", stage: 5, prerequisites: ["payment-system"], optional: true },
  "stock-exchange": { title: "Stock exchange", stage: 5, prerequisites: ["message-queue"], optional: true },

  // Batch F — Stage 6 interview readiness
  "trade-offs-review": { title: "Trade-offs and failure review", stage: 6, prerequisites: ["consistency", "caching"] },
  "mixed-practice": { title: "Mixed-topic practice", stage: 6, prerequisites: ["trade-offs-review"] },
  "timed-mocks": { title: "Timed mock interviews", stage: 6, prerequisites: ["interview-framework"] },
};
