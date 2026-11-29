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
    planned: [],
  },
  {
    id: 1,
    title: "Foundations",
    description: "Requests, APIs, databases, caching, load balancing, scaling, and estimation.",
    planned: [],
  },
  {
    id: 2,
    title: "Core building blocks",
    description: "Rate limiting, consistent hashing, key-value stores, IDs, queues, replication, and consistency.",
    planned: [],
  },
  {
    id: 3,
    title: "Common system designs",
    description: "URL shortener, notifications, news feed, chat, autocomplete, and web crawler.",
    planned: [],
  },
  {
    id: 4,
    title: "Media, storage & location",
    description: "YouTube, Google Drive, object storage, proximity, nearby friends, and Google Maps.",
    planned: [],
  },
  {
    id: 5,
    title: "Advanced systems",
    description: "Optional deep dives into specialised systems.",
    planned: [],
  },
  {
    id: 6,
    title: "Interview readiness",
    description: "Mixed practice, timed mocks, weak areas, and trade-off review.",
    planned: [],
  },
];
