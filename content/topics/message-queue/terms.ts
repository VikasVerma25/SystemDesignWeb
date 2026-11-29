import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "topic-partition",
    term: "Partition (of a topic)",
    definition:
      "One ordered, append-only slice of a message queue topic. A topic is split into partitions so different brokers and consumers can work on it in parallel; order is only guaranteed within one partition.",
  },
  {
    id: "commit-log",
    term: "Commit log",
    definition:
      "A file that is only ever appended to, where each record gets the next sequence number. Message queues like Kafka store each partition as a commit log split into segment files.",
  },
  {
    id: "consumer-group",
    term: "Consumer group",
    definition:
      "A set of consumers that share the work of reading a topic. Each partition is read by exactly one consumer in the group, so adding consumers (up to the number of partitions) adds parallelism.",
  },
  {
    id: "consumer-offset",
    term: "Consumer offset",
    definition:
      "The position in a partition up to which a consumer group has processed messages. Committing the offset records progress, so a restarted consumer knows where to resume.",
  },
  {
    id: "in-sync-replica",
    term: "In-sync replica (ISR)",
    definition:
      "A follower copy of a partition that is caught up with the leader within a configured lag. Only in-sync replicas count when the leader waits for acknowledgements, and only they can safely become the new leader.",
  },
  {
    id: "exactly-once",
    term: "Exactly-once processing",
    definition:
      "The guarantee that each message affects the result once, even if it is delivered more than once. In practice it is built from at-least-once delivery plus deduplication or transactional writes.",
    note: "The weaker options are at-most-once (may lose messages) and at-least-once (may duplicate them).",
  },
];
