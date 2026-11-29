import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "hit-ratio",
    term: "Hit ratio",
    definition:
      "The fraction of reads the cache answers without going to the database. A 90% hit ratio means only 1 read in 10 reaches the database.",
  },
  {
    id: "write-through",
    term: "Write-through",
    definition:
      "A caching policy where each write updates the cache and the database together before the write is confirmed, so the cache stays fresh at the cost of slower writes.",
  },
  {
    id: "write-back",
    term: "Write-back",
    definition:
      "A caching policy where writes go to the cache first and are saved to the database later. Writes are very fast, but anything not yet saved is lost if the cache fails.",
  },
  {
    id: "write-around",
    term: "Write-around",
    definition:
      "A caching policy where writes go straight to the database and skip the cache; the cache is filled only when the data is next read.",
  },
  {
    id: "lru",
    term: "LRU (least recently used)",
    definition:
      "An eviction policy that, when the cache is full, removes the item that hasn't been accessed for the longest time. LFU (least frequently used) removes the item accessed least often instead.",
  },
  {
    id: "cache-stampede",
    term: "Cache stampede",
    definition:
      "When a popular cache entry expires and many requests miss at the same moment, all hitting the database together. Also called a thundering herd.",
  },
  {
    id: "hot-key",
    term: "Hot key",
    definition:
      "A single key that receives a huge share of traffic, such as a celebrity's profile, which can overload the one cache server that holds it.",
  },
];
