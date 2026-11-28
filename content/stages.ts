import type { Stage } from "./schema";

export const stages: Stage[] = [
  { id: 0, title: "Orientation", description: "What system design is, what interviewers look for, and the basic vocabulary." },
  { id: 1, title: "Foundations", description: "Requests, APIs, databases, caching, load balancing, scaling, and estimation." },
  { id: 2, title: "Core building blocks", description: "Rate limiting, consistent hashing, key-value stores, IDs, queues, replication, and consistency." },
  { id: 3, title: "Common system designs", description: "URL shortener, notifications, news feed, chat, autocomplete, and web crawler." },
  { id: 4, title: "Media, storage & location", description: "YouTube, Google Drive, object storage, proximity, nearby friends, and Google Maps." },
  { id: 5, title: "Advanced systems", description: "Message queues, monitoring, ad clicks, reservations, email, leaderboards, payments, wallets, and exchanges." },
  { id: 6, title: "Interview readiness", description: "Mixed practice, timed mocks, weak areas, and trade-off review." },
];
