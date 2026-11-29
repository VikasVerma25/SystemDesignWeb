import type { TopicInput } from "../../schema";

const MQ_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/19.%20Distributed%20Message%20Queue";

export const messageQueue: TopicInput = {
  id: "message-queue",
  title: "Distributed message queue",
  stage: 5,
  summary:
    "Design a Kafka-style message queue: topics split into partitions, an append-only log on disk, consumer groups with offsets, replication with acknowledgement levels, and delivery guarantees.",
  level: "advanced",
  optional: true,
  prerequisites: ["queues", "replication-sharding"],
  objectives: [
    "Explain topics, partitions, brokers, consumer groups and offsets, and why ordering is per partition",
    "Describe how an append-only log with segments gives high write throughput and cheap retention",
    "Choose an acknowledgement level and explain its durability and latency trade-off",
    "Compare at-most-once, at-least-once and exactly-once delivery and say how each is achieved",
  ],
  glossary: ["topic-partition", "commit-log", "consumer-group", "consumer-offset", "in-sync-replica", "exactly-once", "replication", "sharding", "throughput", "latency", "idempotent"],
  units: [
    {
      id: "requirements-and-model",
      title: "Requirements and the core model",
      estimatedMinutes: 8,
      takeaways: [
        "A topic is split into partitions spread across brokers; each partition is an ordered log, and order is only guaranteed within a partition.",
        "Messages with the same key go to the same partition, which keeps per-key order.",
        "Within a consumer group each partition has one consumer, so parallelism is capped by the partition count.",
      ],
      interviewRelevance:
        "Interviewers expect you to separate 'queue' from 'log' early and to explain partitions and consumer groups before any deep dive; most follow-up questions build on this model.",
      activities: [
        {
          id: "order-key",
          type: "mcq",
          prompt:
            "An orders topic has 12 partitions. All events for one order (created, paid, shipped) must be processed in order. How should producers choose a partition?",
          hints: [
            "Where is ordering guaranteed in this model?",
            "All events that must stay in order need to land in the same ordered log.",
          ],
          solution:
            "Ordering only holds inside a single partition. Hash the order id to pick the partition, so every event for that order goes to the same partition and is read in sequence by one consumer. Different orders still spread across all 12 partitions for parallelism.",
          options: [
            {
              id: "round-robin",
              text: "Round-robin across partitions to balance load evenly.",
              correct: false,
              explanation: "Balanced, but 'paid' could land on a different partition than 'created' and be processed first.",
            },
            {
              id: "single",
              text: "Send everything to partition 0.",
              correct: false,
              explanation: "Ordered, but you've thrown away all parallelism: one partition, one consumer, one broker taking every write.",
            },
            {
              id: "hash-key",
              text: "Use the order id as the message key and hash it to a partition.",
              correct: true,
              explanation: "Yes. Same key, same partition, same order, while different orders still spread across partitions.",
            },
            {
              id: "random",
              text: "Pick a random partition; consumers will sort by timestamp.",
              correct: false,
              explanation: "Consumers on different partitions run independently, and clocks on producers can disagree, so sorting afterwards is unreliable.",
            },
          ],
        },
        {
          id: "group-predict",
          type: "predict-reveal",
          prompt:
            "A topic has 4 partitions. A consumer group running 4 consumers falls behind, so the team scales the group to 8 consumers. What happens?",
          hints: [
            "How many consumers in one group can read a single partition?",
            "Count how many consumers can actually be given a partition.",
          ],
          solution:
            "Each partition is assigned to exactly one consumer in the group. With 4 partitions only 4 consumers get work; the other 4 sit idle as standbys. To go faster you need more partitions (planned up front, because changing the count remaps keys) or faster per-message processing.",
          options: [
            { id: "double", text: "Throughput roughly doubles.", correct: false, explanation: "Only if there were partitions for the new consumers to read. There aren't." },
            { id: "idle", text: "Four consumers do the work and four sit idle.", correct: true, explanation: "Right: within a group, one partition maps to at most one consumer." },
            { id: "dupes", text: "Every message is processed twice.", correct: false, explanation: "Consumers in the same group split partitions; they don't each read everything. That's what separate groups do." },
          ],
          reveal:
            "Throughput doesn't change. Partitions are the unit of parallelism, so 4 partitions support at most 4 busy consumers per group. The extra 4 wait in case one of the active consumers dies, which triggers a rebalance.",
        },
        {
          id: "mq-match",
          type: "match",
          prompt: "Match each term to what it means in a distributed message queue.",
          hints: [
            "One is a server, one is a named stream, one is a slice of that stream.",
            "One is a number that records progress.",
          ],
          solution:
            "A broker is a server that stores partitions. A topic is a named stream of messages. A partition is an ordered, append-only slice of a topic. An offset is a message's position in a partition, and a consumer group's committed offset records how far it has read.",
          pairs: [
            { left: "Broker", right: "A server that stores partitions and serves reads and writes" },
            { left: "Topic", right: "A named category of messages, such as 'orders'" },
            { left: "Partition", right: "An ordered, append-only slice of a topic" },
            { left: "Offset", right: "A message's position in a partition, used to track progress" },
            { left: "Consumer group", right: "Consumers that split a topic's partitions between them" },
          ],
        },
      ],
    },
    {
      id: "storage-and-replication",
      title: "The log on disk and replication",
      estimatedMinutes: 9,
      takeaways: [
        "Each partition is an append-only log split into segment files; sequential writes and reads make disks fast enough, and retention just deletes old segments.",
        "Each partition has a leader and followers; in-sync replicas are the followers caught up closely enough to take over.",
        "Acknowledgement level trades latency for durability: acks=0 is fastest, acks=all with a minimum in-sync count is safest.",
      ],
      interviewRelevance:
        "The storage and replication deep dive is where strong candidates stand out: explaining why an append-only log is fast and reasoning clearly about ack levels shows real understanding.",
      activities: [
        {
          id: "retention-estimate",
          type: "estimate",
          prompt:
            "Producers write 100,000 messages per second, each about 1 KB. Messages are kept for 7 days and every partition has 3 replicas. Roughly how much disk does the cluster need in total?",
          answer: 180,
          unit: "TB",
          tolerance: 0.3,
          assumptions: [
            "100,000 messages per second, steady all day.",
            "1 KB per message including overhead; 1 TB = 1,000,000 MB.",
            "7 days retention, replication factor 3, no compression.",
          ],
          hints: [
            "Work out bytes per second first, then per day.",
            "Multiply the single-copy total by the number of replicas at the end.",
          ],
          solution:
            "100,000 × 1 KB = 100 MB/s. A day has 86,400 seconds, so 100 MB × 86,400 = 8,640,000 MB ≈ 8.64 TB per day. Seven days is about 60.5 TB for one copy. Three replicas makes about 181 TB, so roughly 180 TB, before compression or headroom.",
        },
        {
          id: "acks-match",
          type: "match",
          prompt: "Match each producer acknowledgement setting to its behaviour.",
          hints: [
            "The more copies that must confirm a write, the longer the producer waits.",
            "One setting doesn't wait for anyone at all.",
          ],
          solution:
            "acks=0 sends and forgets: lowest latency, messages can vanish. acks=1 waits for the leader's write: a leader crash before followers copy the message loses it. acks=all waits for every in-sync replica: slowest but survives a leader crash, especially with a minimum in-sync replica count of 2 or more.",
          pairs: [
            { left: "acks=0", right: "Doesn't wait at all; fastest, messages can be lost silently" },
            { left: "acks=1", right: "Waits for the leader only; lost if the leader dies before followers copy it" },
            { left: "acks=all", right: "Waits for all in-sync replicas; slowest, survives a leader failure" },
          ],
        },
        {
          id: "isr-flaw",
          type: "spot-the-flaw",
          prompt: "Why did this 'safe' configuration lose data?",
          scenario:
            "A payments topic uses replication factor 3 and acks=all. Two followers fell behind during a network blip and were removed from the in-sync replica set, leaving only the leader in it. The producer kept getting successful acks. Then the leader's disk failed.",
          hints: [
            "acks=all means 'all in-sync replicas'. Who was in sync?",
            "Which setting stops writes being acknowledged when too few copies exist?",
          ],
          solution:
            "With only the leader in the in-sync set, acks=all was satisfied by the leader alone, so every acknowledged write lived on one disk. Set a minimum number of in-sync replicas (for example 2): if fewer are available, the broker rejects writes instead of acknowledging them, trading some availability for durability.",
          options: [
            {
              id: "rf",
              text: "Replication factor 3 is too low for payments.",
              correct: false,
              explanation: "Three copies is plenty. The problem is that only one copy was required before acknowledging.",
            },
            {
              id: "min-isr",
              text: "With no minimum in-sync count, acks=all was satisfied by the leader alone.",
              correct: true,
              explanation: "Exactly. A minimum in-sync replica count of 2 would have made writes fail rather than be acknowledged with a single copy.",
            },
            {
              id: "acks1",
              text: "acks=1 would have been safer.",
              correct: false,
              explanation: "acks=1 waits only for the leader in every case, which is the same exposure or worse.",
            },
          ],
        },
      ],
    },
    {
      id: "delivery-and-scaling",
      title: "Delivery guarantees, consumers and failures",
      estimatedMinutes: 9,
      takeaways: [
        "When you commit the offset decides the guarantee: before processing gives at-most-once, after processing gives at-least-once.",
        "Exactly-once is usually at-least-once plus idempotent processing or a transaction that writes the result and the offset together.",
        "Pull-based consumers control their own pace and can batch; push suits low latency but risks overwhelming slow consumers.",
      ],
      interviewRelevance:
        "'What happens if a consumer crashes mid-batch?' is the most common follow-up. Answer with offsets and delivery semantics, and say which one the use case needs.",
      activities: [
        {
          id: "commit-predict",
          type: "predict-reveal",
          prompt:
            "A consumer reads messages 100 to 199, processes them, writes results to a database, and only then commits offset 200. It crashes after writing results for 100 to 149 but before committing. What happens when it restarts?",
          hints: [
            "Where does the restarted consumer begin reading?",
            "The last committed offset is still the old one.",
          ],
          solution:
            "The last committed offset is still 100, so the consumer re-reads 100 to 199. Messages 100 to 149 are processed a second time. This is at-least-once delivery: nothing is lost, but duplicates happen, so the database write should be idempotent (for example an upsert keyed on message id).",
          options: [
            { id: "lost", text: "Messages 150 to 199 are lost.", correct: false, explanation: "They were never committed, so they'll be read again. Losing messages is the risk when you commit before processing." },
            { id: "dupes", text: "Messages 100 to 149 are processed twice.", correct: true, explanation: "Yes: committing after processing gives at-least-once, and duplicates appear after a crash." },
            { id: "exact", text: "Processing resumes at 150 with no duplicates.", correct: false, explanation: "The queue has no idea which messages the database saw; it only knows the committed offset, 100." },
          ],
          reveal:
            "It resumes at offset 100 and reprocesses 100 to 149. That's at-least-once. Make the side effect idempotent, or store the offset in the same database transaction as the results, to get effectively exactly-once.",
        },
        {
          id: "semantics-choice",
          type: "mcq",
          prompt: "Which use case is the best fit for at-most-once delivery?",
          hints: [
            "At-most-once can lose messages but never repeats them.",
            "Where would losing a few messages be acceptable, but processing extra cost something?",
          ],
          solution:
            "At-most-once suits data where occasional loss is fine and the cheapest, lowest-latency path matters, such as high-volume metrics or debug logs. Payments and inventory need at-least-once with deduplication, or exactly-once.",
          options: [
            { id: "payments", text: "Charging customers' cards", correct: false, explanation: "Losing a charge is lost money, and retries need deduplication; this needs at-least-once plus idempotency." },
            { id: "inventory", text: "Decrementing warehouse stock", correct: false, explanation: "A lost decrement means overselling; you'd want stronger guarantees." },
            { id: "metrics", text: "Streaming CPU metrics sampled every second", correct: true, explanation: "Right. A missing sample barely changes a graph, and the system stays simple and fast." },
          ],
        },
        {
          id: "exactly-once-answer",
          type: "short-answer",
          prompt:
            "Your interviewer says: 'Just make the queue deliver exactly once.' Explain why that's harder than it sounds and how you would get the effect of exactly-once processing.",
          hints: [
            "Think about a crash between doing the work and recording that you did it.",
            "Two common fixes: make the work idempotent, or record work and progress atomically.",
          ],
          solution:
            "Networks and crashes mean a message can always be delivered again when an acknowledgement is lost. You can't rule out redelivery, but you can make redelivery harmless: deduplicate by message id, use idempotent writes, or commit results and offsets in one transaction. Kafka-style systems also offer idempotent producers to stop duplicate writes from producer retries.",
          rubric: [
            "Explains that lost acknowledgements or crashes cause redelivery, so delivery alone can't be exactly once",
            "Proposes idempotent processing or deduplication by a unique message id",
            "Mentions writing results and the offset atomically (same transaction) as an alternative",
            "Mentions the cost: extra storage for seen ids, or transaction overhead and latency",
          ],
          modelAnswer:
            "A consumer can crash after doing the work but before committing its offset, and a producer can retry when an acknowledgement is lost, so any message may arrive twice. Delivery itself is at-least-once at best. To get exactly-once processing I'd give each message a unique id and make the consumer's effect idempotent: for example an upsert keyed on that id, or a table of processed ids checked inside the same transaction as the write. If the results live in a database, I can store the consumer offset in that same transaction, so work and progress commit together. On the producer side, an idempotent producer with sequence numbers stops retries creating duplicate log entries. The cost is extra storage and some latency, so I'd only pay it for flows like billing where duplicates matter.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why is message order only guaranteed within a partition?",
        answer: "Each partition is a separate log read independently by one consumer per group. Across partitions there's no shared sequence, so use a key to keep related messages in one partition.",
      },
      {
        question: "What limits how many consumers in one group can do useful work?",
        answer: "The number of partitions. Each partition is assigned to one consumer in the group; extra consumers stay idle.",
      },
      {
        question: "What does acks=all plus a minimum in-sync replica count of 2 guarantee?",
        answer: "A write is only acknowledged once at least two up-to-date copies hold it, so a single broker failure, even the leader's, doesn't lose acknowledged data. If too few replicas are in sync, writes are rejected instead.",
      },
    ],
    summary:
      "A distributed message queue stores each topic as partitions: append-only logs split into segments, spread across brokers and replicated with a leader and followers. Producers choose a partition by key to keep per-key order; consumer groups split partitions and track progress with committed offsets. Ack levels trade latency for durability, and when you commit offsets decides at-most-once versus at-least-once; exactly-once comes from idempotency or transactions.",
    commonMistakes: [
      "Promising global ordering across a whole topic instead of per partition.",
      "Adding consumers beyond the partition count and expecting more throughput.",
      "Using acks=all without a minimum in-sync replica count and assuming writes are always replicated.",
      "Claiming the queue delivers exactly once without explaining deduplication or transactions.",
    ],
    applicationQuestion: {
      question:
        "You need an event pipeline for user activity at 500,000 events per second, where per-user order matters and a few lost events are tolerable but duplicates are fine. How would you configure partitions, keys and acks?",
      answer:
        "Key by user id so each user's events stay ordered in one partition. Choose enough partitions to spread 500,000 events/s across brokers and consumers with headroom (for example a few hundred), since the count is hard to change later. Since a little loss is acceptable, acks=1 gives lower latency than acks=all; consumers commit after processing (at-least-once) and tolerate duplicates.",
    },
  },
  sources: [{ title: "system-design-notes: Distributed Message Queue", url: MQ_SOURCE }],
  status: "draft",
};
