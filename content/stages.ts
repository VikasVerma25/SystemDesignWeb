import type { Stage } from "./schema";

/**
 * `planned` lists topics not written yet, so the roadmap shows the whole finite course.
 * Remove a title from `planned` when its topic is added to topics/index.ts.
 */
export const stages: Stage[] = [
  {
    id: 0,
    title: "Orientation",
    description: "What system design is, what interviewers look for, and the basic vocabulary.",
    planned: ["How to use this platform"],
  },
  {
    id: 1,
    title: "Foundations",
    description: "Requests, APIs, databases, caching, load balancing, scaling, and estimation.",
    planned: [
      "APIs and HTTP in depth",
      "Databases and data modeling",
      "Latency, throughput and availability",
      "Caching",
      "Load balancing",
      "Vertical vs horizontal scaling",
      "Stateless services",
      "Back-of-the-envelope estimation",
      "The system design interview framework",
    ],
  },
  {
    id: 2,
    title: "Core building blocks",
    description: "Rate limiting, consistent hashing, key-value stores, IDs, queues, replication, and consistency.",
    planned: [
      "Consistent hashing",
      "Key-value store",
      "Unique ID generator",
      "Queues and asynchronous processing",
      "Replication, partitioning and sharding",
      "Consistency and failure handling",
    ],
  },
  {
    id: 3,
    title: "Common system designs",
    description: "URL shortener, notifications, news feed, chat, autocomplete, and web crawler.",
    planned: ["URL shortener", "Notification system", "News feed", "Chat system", "Search autocomplete", "Web crawler"],
  },
  {
    id: 4,
    title: "Media, storage & location",
    description: "YouTube, Google Drive, object storage, proximity, nearby friends, and Google Maps.",
    planned: ["YouTube", "Google Drive", "S3-like object storage", "Proximity service", "Nearby friends", "Google Maps"],
  },
  {
    id: 5,
    title: "Advanced systems",
    description: "Optional deep dives into specialised systems.",
    planned: [
      "Distributed message queue",
      "Metrics, monitoring and alerting",
      "Ad click event aggregation",
      "Hotel reservation",
      "Distributed email",
      "Real-time gaming leaderboard",
      "Payment system",
      "Digital wallet",
      "Stock exchange",
    ],
  },
  {
    id: 6,
    title: "Interview readiness",
    description: "Mixed practice, timed mocks, weak areas, and trade-off review.",
    planned: ["Mixed-topic practice", "Timed mock interviews", "Weak-area practice", "Trade-offs and failure review"],
  },
];
