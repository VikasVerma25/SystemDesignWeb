import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "fan-out-on-write",
    term: "Fan-out on write (push model)",
    definition:
      "When someone posts, the system immediately copies a reference to the post into the feed of every follower. Reading a feed is then fast, but posting is expensive for accounts with many followers.",
  },
  {
    id: "fan-out-on-read",
    term: "Fan-out on read (pull model)",
    definition:
      "Feeds are not precomputed: when a user opens their feed, the system fetches recent posts from everyone they follow and merges them. Posting is cheap, but reading is slower.",
  },
  {
    id: "social-graph",
    term: "Social graph",
    definition:
      "The data describing who is connected to whom, such as friends or follower relationships. Feed systems query it to find whose posts belong in a feed and whose feeds a new post must reach.",
  },
];
