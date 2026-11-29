import type { TopicInput } from "../../schema";

export const mixedPractice: TopicInput = {
  id: "mixed-practice",
  title: "Mixed-topic practice",
  stage: 6,
  summary:
    "Interleaved questions that jump between rate limiting, caching, load balancing, sharding, queues, IDs and estimation, so you practise picking the right tool, not just recalling it.",
  level: "advanced",
  prerequisites: ["trade-offs-review"],
  objectives: [
    "Recognise which building block a problem calls for when topics are mixed together",
    "Make quick, stated-assumption estimates and turn them into design decisions",
    "Spot common design flaws in sharding, hashing, queues and ID generation",
  ],
  glossary: ["qps", "dau", "back-of-the-envelope", "sharding", "cache", "load-balancer", "round-robin", "token-bucket", "idempotent", "fan-out"],
  units: [
    {
      id: "mixed-set-1",
      title: "Mixed set 1: choices, numbers and shards",
      estimatedMinutes: 8,
      takeaways: [
        "Most classic systems are remembered by one defining choice; know it, and know why.",
        "Average QPS = daily requests ÷ 86,400 (about 100,000 seconds); peak is commonly assumed at 2 to 3 times the average.",
        "A shard key must spread current traffic evenly. Time-based keys put all new writes on one shard.",
      ],
      interviewRelevance:
        "Real interviews mix topics freely. Switching quickly between estimation, data partitioning and the core choice of a system is exactly what the clock demands.",
      activities: [
        {
          id: "system-choice",
          type: "match",
          prompt: "Match each system to the design choice it is best known for.",
          hints: [
            "Ask what the hardest requirement of each system is: huge fan-out, fast prefix lookups, big files, live connections, or strict counting?",
            "Atomic counters are about counting requests; tries are about prefixes; a CDN is about big files near users.",
          ],
          solution:
            "URL shortener: generating unique short codes and serving redirects from cache, because reads vastly outnumber writes. Rate limiter: atomic counters in a shared in-memory store, so many servers agree on one count. News feed: fan-out on write with celebrity posts merged at read time, so feeds load instantly without huge write bursts. Chat: long-lived WebSocket connections, so the server can push messages the moment they arrive. Video platform: object storage plus a CDN, with transcoding done by background workers. Autocomplete: a prefix tree (trie) with the top suggestions for each prefix precomputed, so every keystroke is a quick lookup.",
          pairs: [
            { left: "URL shortener", right: "Unique short codes, with redirects served from a cache" },
            { left: "Rate limiter", right: "Atomic counters in a shared in-memory store" },
            { left: "News feed", right: "Fan-out on write, with celebrity posts merged at read time" },
            { left: "Chat app", right: "Long-lived WebSocket connections so the server can push messages" },
            { left: "Video platform", right: "Object storage and a CDN, with transcoding in background workers" },
            { left: "Autocomplete", right: "A prefix tree with top suggestions precomputed per prefix" },
          ],
        },
        {
          id: "peak-read-qps",
          type: "estimate",
          prompt: "A news app has 10 million daily active users, and each one loads about 20 pages a day. Estimate the peak read QPS (queries per second).",
          answer: 4600,
          unit: "requests per second",
          tolerance: 0.3,
          assumptions: [
            "10 million daily active users, each making 20 page reads a day.",
            "One page load counts as one read request.",
            "Peak traffic is 2 times the daily average.",
            "A day has 86,400 seconds.",
          ],
          hints: [
            "Start with total reads per day, then convert to per second.",
            "10,000,000 × 20 = 200 million a day. Divide by 86,400 for the average, then double it.",
          ],
          solution:
            "Reads per day: 10,000,000 × 20 = 200,000,000. Average: 200,000,000 ÷ 86,400 ≈ 2,315 per second. Peak at 2×: about 4,630 per second, call it 4,600. Now use it: if a cache serves 90% of reads, the database sees about 10% of 4,630 ≈ 460 queries per second at peak, which a single well-indexed database with a replica or two can handle. The number tells you a cache is helpful but you probably don't need sharding for reads yet. A quick shortcut: dividing by 100,000 instead of 86,400 gives 2,000 average, close enough for a first pass.",
        },
        {
          id: "shard-by-date",
          type: "spot-the-flaw",
          prompt: "What's the main problem with this sharding scheme?",
          scenario:
            "An online shop's orders table has grown too big for one database, so it is split across 12 shards by the month the order was placed: January's orders on shard 1, February's on shard 2, and so on. Most queries are 'show this customer's orders' and 'create a new order'.",
          hints: [
            "Where does every new order go this month?",
            "And to show one customer's history, how many shards might you need to ask?",
          ],
          solution:
            "Every new order this month lands on the same shard, so one shard takes all the write traffic while eleven sit nearly idle: a hot shard. And a customer's order history is spread across every month, so 'show my orders' has to query up to 12 shards. Sharding by a hash of customer ID spreads writes evenly and keeps each customer's orders together on one shard. The cost: queries across all customers (such as 'all orders today') now touch every shard, which is usually acceptable or handled by a separate analytics store.",
          options: [
            {
              id: "too-many",
              text: "12 shards is too many for an orders table; 2 or 3 would be enough.",
              correct: false,
              explanation: "The number of shards isn't the issue. Even with 3, all new writes would still go to one of them.",
            },
            {
              id: "joins",
              text: "Orders can't be joined with products once they are sharded, so the design won't work.",
              correct: false,
              explanation: "Cross-shard joins are harder, but products are often small enough to cache or copy. It isn't the main flaw here.",
            },
            {
              id: "hot-shard",
              text: "All of this month's orders hit one shard, and each customer's history is scattered across all of them.",
              correct: true,
              explanation: "Yes. The shard key should spread current traffic and match the main query; a hash of customer ID does both.",
            },
          ],
        },
      ],
    },
    {
      id: "mixed-set-2",
      title: "Mixed set 2: hashing, queues and IDs",
      estimatedMinutes: 8,
      takeaways: [
        "With hash mod N, changing N moves most keys; consistent hashing moves only about 1/N of them.",
        "Acknowledge a queue message only after the work is done, and make consumers idempotent because delivery is at least once.",
        "A token bucket's long-run rate is its refill rate; its capacity only sets the burst size.",
      ],
      interviewRelevance:
        "Consistent hashing, queues and ID generation are favourite deep-dive follow-ups. Being able to reason about them quickly, with numbers, shows real understanding.",
      activities: [
        {
          id: "rehash-moves",
          type: "mcq",
          prompt:
            "A cache cluster has 4 nodes and picks a node with hash(key) mod 4. You add a fifth node and switch to hash(key) mod 5. Roughly what fraction of keys now map to a different node?",
          hints: [
            "A key stays put only if hash mod 4 and hash mod 5 give the same answer.",
            "Check the numbers 0 to 19: for how many is n mod 4 equal to n mod 5?",
          ],
          solution:
            "A key stays only when hash mod 4 equals hash mod 5. Across any 20 consecutive hash values, that is true just for 0, 1, 2 and 3: 4 out of 20, or 20%. So about 80% of keys move, and the cache is suddenly mostly empty, which can cause a stampede on the database. Consistent hashing places nodes and keys on a ring, so a new node only takes over keys from its neighbours: about 1/5 (20%) move, the minimum needed to give the new node its share.",
          options: [
            {
              id: "twenty",
              text: "About 20%",
              correct: false,
              explanation: "That's what consistent hashing achieves. With plain mod N, 20% is the share that stays, not the share that moves.",
            },
            {
              id: "eighty",
              text: "About 80%",
              correct: true,
              explanation: "Right: only 4 in every 20 hash values give the same result for mod 4 and mod 5. This is why consistent hashing exists.",
            },
            {
              id: "quarter",
              text: "About 25%",
              correct: false,
              explanation: "Tempting, since there were 4 nodes, but changing the divisor reshuffles almost everything.",
            },
            {
              id: "none",
              text: "Almost none, because the hash of each key doesn't change",
              correct: false,
              explanation: "The hash doesn't change, but the node is the hash mod the node count, and that count changed.",
            },
          ],
        },
        {
          id: "upload-pipeline",
          type: "order-steps",
          prompt: "Put the steps of an asynchronous video upload pipeline in order.",
          hints: [
            "The big file should never pass through your API servers.",
            "The worker only acknowledges the queue message once its work is safely saved.",
          ],
          solution:
            "The API first creates a record and hands out an upload URL, so the large file goes straight to object storage rather than through the API servers. When the upload finishes, a message with the video ID goes on the queue. A worker picks it up, transcodes the video into several resolutions, saves the results, marks the video ready and only then acknowledges the message. If the worker crashes before acknowledging, the queue delivers the message again, so transcoding must be safe to repeat (idempotent): writing outputs to fixed paths named after the video ID achieves that. Finally the CDN serves the finished files to viewers.",
          steps: [
            "The client asks the API to upload; the API creates a video record with status 'processing' and returns an upload URL",
            "The client uploads the file directly to object storage",
            "When the upload completes, a message containing the video ID is put on a queue",
            "A worker takes the message and transcodes the video into several resolutions",
            "The worker saves the outputs, marks the video 'ready' and acknowledges the message",
            "Viewers stream the video through the CDN",
          ],
        },
        {
          id: "true-statements",
          type: "multi-select",
          prompt: "Which of these statements are true? Select all that apply.",
          hints: [
            "Check the token bucket statement against what limits the long-run rate.",
            "Two statements are false; one is about rate limits and one is about creating IDs on many servers.",
          ],
          solution:
            "True: least-connections suits long-lived connections; a Snowflake-style ID gives 2^12 = 4,096 sequence numbers per millisecond per machine; at-least-once queues need idempotent consumers. False: a token bucket's sustained rate is its refill rate (10 per second), not its capacity; and a single auto-increment database becomes a bottleneck and single point of failure when many servers must create IDs independently.",
          options: [
            {
              id: "least-conn",
              text: "Least-connections load balancing suits long-lived connections, such as WebSockets, better than round robin.",
              correct: true,
              explanation: "Round robin hands out new connections in turn without looking at how many are still open, so a server can end up holding far more long-lived connections than the others.",
            },
            {
              id: "bucket-rate",
              text: "A token bucket with capacity 100 and a refill rate of 10 per second allows a sustained 100 requests per second.",
              correct: false,
              explanation: "Capacity allows a one-off burst of 100. After that, only the refill rate of 10 per second is sustained.",
            },
            {
              id: "snowflake",
              text: "A 64-bit ID made of 41 bits of timestamp, 10 bits of machine ID and 12 bits of sequence lets each machine create up to 4,096 IDs per millisecond without coordination.",
              correct: true,
              explanation: "12 bits give 2^12 = 4,096 values per millisecond, and the machine ID keeps different machines from colliding.",
            },
            {
              id: "auto-inc",
              text: "Auto-increment IDs from one central database are the best choice when many servers must create IDs independently.",
              correct: false,
              explanation: "Every ID needs a round trip to that one database, making it a bottleneck and a single point of failure.",
            },
            {
              id: "idempotent",
              text: "If a queue delivers messages at least once, consumers should be idempotent.",
              correct: true,
              explanation: "A message can arrive twice, for example after a consumer crash, so processing it twice must have the same effect as once.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "How do you turn daily active users into peak QPS?",
        answer:
          "Multiply users by requests per user per day, divide by 86,400 seconds (or roughly 100,000) for the average, then multiply by a peak factor, commonly 2 to 3.",
      },
      {
        question: "Why is the month an order was placed a poor shard key?",
        answer: "All current writes go to the same shard (a hot shard), and a customer's history is spread across every shard.",
      },
      {
        question: "Adding a node with hash mod N moves most keys. What does consistent hashing move?",
        answer: "Only about 1/N of the keys: those taken over by the new node from its neighbours on the ring.",
      },
    ],
    summary:
      "Interleaved practice trains you to choose the right building block when topics arrive mixed, as they do in interviews. Estimate with stated assumptions, then use the number to make a decision. Pick shard keys that spread current traffic, prefer consistent hashing when nodes change, and design queue consumers to be idempotent.",
    commonMistakes: [
      "Producing an estimate and then not using it to make any design decision.",
      "Choosing a shard key by what's convenient (dates, regions) rather than by traffic spread and the main query.",
      "Acknowledging a queue message before the work is saved, so a crash loses it.",
    ],
    applicationQuestion: {
      question:
        "Your service has 50 million daily active users making 10 writes a day each. What is the rough average write QPS, and does one database primary cope?",
      answer:
        "50,000,000 × 10 = 500 million writes a day; ÷ 86,400 ≈ 5,800 per second on average, perhaps 12,000 to 17,000 at a 2 to 3 times peak. That is at or beyond what a single primary handles comfortably for most workloads (it depends on write size and hardware), so plan for sharding (or batching writes through a queue) and say so.",
    },
  },
  sources: [],
  status: "draft",
};
