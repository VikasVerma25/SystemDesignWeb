import type { TopicInput } from "../../schema";

const KV_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/06.%20Key-Value%20Store";

export const replicationSharding: TopicInput = {
  id: "replication-sharding",
  title: "Replication, partitioning and sharding",
  stage: 2,
  summary:
    "Copy data to survive failures and spread reads (replication), and split data to spread writes and storage (sharding), plus the trade-offs each one brings.",
  level: "intermediate",
  prerequisites: ["databases", "scaling"],
  objectives: [
    "Compare leader–follower, multi-leader and leaderless replication and say when each fits",
    "Explain synchronous versus asynchronous replication, replication lag and failover risks",
    "Choose a shard key and compare range, hash and directory-based sharding",
    "Spot hot spots and cross-shard query problems, and describe how resharding works",
  ],
  glossary: [
    "replication",
    "read-replica",
    "leader-follower",
    "replication-lag",
    "sharding",
    "shard-key",
    "hot-spot",
    "resharding",
    "single-point-of-failure",
    "horizontal-scaling",
  ],
  units: [
    {
      id: "replication",
      title: "Replication: keeping copies",
      estimatedMinutes: 9,
      takeaways: [
        "Replication keeps copies of the same data on several machines, for availability and to spread reads. It does not spread writes in leader–follower setups.",
        "Synchronous replication keeps acknowledged writes safe if the leader fails (a follower already has them) but makes writes slower and more fragile; asynchronous is faster but followers lag and a failover can lose recent writes.",
        "Leader–follower is the simple default; multi-leader and leaderless setups accept writes in more places at the cost of write conflicts.",
      ],
      interviewRelevance:
        "Almost every design ends with 'how do you avoid losing data if this database dies?'. Interviewers expect replication, plus an honest word about lag and failover.",
      activities: [
        {
          id: "read-your-write",
          type: "predict-reveal",
          prompt:
            "A user updates their profile name. The write goes to the leader; the page then reloads and reads from a follower that replicates asynchronously and is 2 seconds behind. What does the user see?",
          hints: [
            "Asynchronous means the leader confirms the write before followers have it.",
            "How old is the follower's copy compared with the write that just happened?",
          ],
          solution:
            "The leader acknowledged the write straight away, but the follower is 2 seconds behind, so it still holds the old name. The user sees their old name and may think the update failed. Fixes: read the user's own recent changes from the leader (read-your-writes), or route that user to the leader for a short time after they write.",
          options: [
            {
              id: "new",
              text: "The new name, because the write succeeded",
              correct: false,
              explanation: "The write succeeded on the leader, but the follower hasn't received it yet.",
            },
            {
              id: "old",
              text: "Their old name, as if the update was lost",
              correct: true,
              explanation: "Yes. The follower lags behind the leader, so it serves stale data for a moment.",
            },
            {
              id: "error",
              text: "An error, because the follower and leader disagree",
              correct: false,
              explanation: "Followers don't know they are behind in a way that causes errors. They just answer with what they have.",
            },
          ],
          reveal:
            "They see their old name. This is replication lag. Asynchronous followers are usually only milliseconds behind, but under load or after a network blip they can fall seconds or minutes behind. A common fix is read-your-writes: send a user's reads to the leader for a short time after they write.",
        },
        {
          id: "replication-match",
          type: "match",
          prompt: "Match each replication style to the situation it suits best.",
          hints: [
            "Ask where writes are accepted: one place, one place per region, or any replica.",
            "The style with no leader at all is the one that leans on quorums.",
          ],
          solution:
            "Leader–follower suits read-heavy apps with one writable database. Multi-leader suits several data centres that each need to accept writes locally. Leaderless suits high-availability key-value stores where any replica can take a write and quorums decide the result. Synchronous replication to at least one follower suits data you can't afford to lose, such as payments.",
          pairs: [
            { left: "Leader–follower (async)", right: "A read-heavy web app with one main database" },
            { left: "Multi-leader", right: "Users in several regions who must be able to write locally" },
            { left: "Leaderless", right: "A key-value store where any replica can accept a write" },
            { left: "Synchronous to one follower", right: "Payment records where an acknowledged write must survive the leader failing" },
          ],
        },
        {
          id: "failover-flaw",
          type: "spot-the-flaw",
          prompt: "What's the risk in this failover plan?",
          scenario:
            "A leader replicates asynchronously to two followers. A monitor pings the leader every second; if 2 pings in a row fail, it promotes the most up-to-date follower and points the app at it. The old leader is not shut down; it will rejoin when it comes back.",
          hints: [
            "What if the old leader wasn't dead, just slow or cut off from the monitor?",
            "How many nodes might now think they are the leader?",
          ],
          solution:
            "A missed ping doesn't prove the leader is dead. If it was only unreachable from the monitor, the old leader may still accept writes from some clients while the new leader accepts others: two leaders (split brain), with conflicting data. Also, with asynchronous replication, writes the old leader acknowledged but hadn't shipped are lost. Fixes: fence the old leader (cut its access or demote it) before promoting, and use timeouts that aren't hair-trigger.",
          options: [
            {
              id: "split-brain",
              text: "The old leader may still be alive and accepting writes, so there could be two leaders at once",
              correct: true,
              explanation:
                "Right: this is 'split brain'. The old leader must be fenced off (stopped or demoted) before a new one takes over.",
            },
            {
              id: "too-slow",
              text: "Two seconds is far too slow to detect failure",
              correct: false,
              explanation: "If anything, a very short timeout causes false alarms. Speed isn't the main flaw here.",
            },
            {
              id: "most-up-to-date",
              text: "It should promote a random follower to avoid bias",
              correct: false,
              explanation: "Promoting the most up-to-date follower is correct: it loses the fewest writes.",
            },
          ],
        },
      ],
    },
    {
      id: "sharding",
      title: "Partitioning and sharding: splitting data",
      estimatedMinutes: 10,
      takeaways: [
        "Sharding splits data across machines so writes and storage scale out; each shard is usually replicated too.",
        "Range sharding keeps nearby keys together (good for range scans) but risks hot spots; hash sharding spreads load evenly but loses ordering; a directory gives flexibility at the cost of an extra lookup.",
        "The shard key decides almost everything: pick one with many distinct values, even traffic, and that matches your most common queries.",
      ],
      interviewRelevance:
        "When storage or write volume outgrows one machine, interviewers expect you to propose a shard key, justify it, and discuss hot spots and cross-shard queries.",
      activities: [
        {
          id: "shard-key-choice",
          type: "mcq",
          prompt:
            "A messaging app stores billions of messages. The most common query is 'show the latest messages in conversation X'. Which shard key is the best starting point?",
          hints: [
            "The most common query should ideally hit one shard.",
            "Which key keeps all messages of a conversation together while still having many distinct values?",
          ],
          solution:
            "Shard by conversation_id (hashed). All messages of one conversation sit on one shard, so the main query touches one machine, and millions of conversations spread evenly. Sharding by timestamp sends all new writes to the same shard (a hot spot); by message_id spreads a conversation across every shard; by country gives a handful of very uneven shards.",
          options: [
            {
              id: "timestamp",
              text: "Message timestamp (range-based)",
              correct: false,
              explanation: "All new messages have recent timestamps, so every write lands on the newest shard: a hot spot.",
            },
            {
              id: "message-id",
              text: "Message id (hashed)",
              correct: false,
              explanation: "Load is even, but one conversation's messages end up on every shard, so the main query must ask all of them.",
            },
            {
              id: "conversation",
              text: "Conversation id (hashed)",
              correct: true,
              explanation: "Yes. The main query hits one shard, and there are enough conversations to spread load evenly.",
            },
            {
              id: "country",
              text: "Sender's country",
              correct: false,
              explanation: "Too few distinct values and very uneven sizes: one big country would overload its shard.",
            },
          ],
        },
        {
          id: "shard-count",
          type: "estimate",
          prompt:
            "You need to store 12 TB of data. Each machine has a 2 TB disk, and you want each one at most half full to leave room for growth. Every shard has one leader and two followers. How many machines do you need?",
          answer: 36,
          unit: "machines",
          tolerance: 0.1,
          assumptions: [
            "12 TB of data before replication.",
            "Each machine stores at most 1 TB (half of its 2 TB disk).",
            "Each shard is stored on 3 machines (1 leader + 2 followers).",
            "Data spreads evenly across shards.",
          ],
          hints: [
            "First find how many shards you need, using the usable space per machine.",
            "Then multiply by the number of copies of each shard.",
          ],
          solution:
            "Usable space per machine = 2 TB × 0.5 = 1 TB. Shards = 12 TB ÷ 1 TB = 12. Each shard lives on 3 machines, so 12 × 3 = 36 machines. Replication multiplies storage, which is easy to forget in estimates.",
        },
        {
          id: "cross-shard",
          type: "short-answer",
          prompt:
            "Your users table is sharded by user_id. Product now wants a page that lists all users who signed up in the last 24 hours, newest first. Why is this hard, and what are two ways to handle it?",
          hints: [
            "Which shards hold recent sign-ups?",
            "Think about asking every shard, or keeping a second copy of the data organised differently.",
          ],
          solution:
            "Recent sign-ups are spread over every shard, so the query must fan out to all shards and merge the results (scatter-gather), which gets slower and more fragile as shards grow. Options: run the scatter-gather query if it's rare; maintain a separate index or table keyed by sign-up date (updated on each sign-up, often asynchronously); or feed sign-ups to an analytics store built for such queries.",
          rubric: [
            "Explains that the data is spread across all shards because the shard key is user_id",
            "Mentions querying every shard and merging (scatter-gather) and its cost",
            "Proposes a secondary index, a separate table keyed differently, or an analytics copy",
            "Notes a trade-off, such as extra writes or the second copy being slightly behind",
          ],
          modelAnswer:
            "Because rows are placed by user_id, users who signed up today are scattered across every shard. Answering the query means asking all shards for their recent sign-ups and merging the lists, which costs one request per shard and is only as fast as the slowest shard. If the page is rare (an admin tool), that's acceptable. If it's frequent, I'd keep a separate 'signups by day' table or index that's written whenever a user signs up, possibly via a queue, accepting that it may lag a little and adds write work. For heavy reporting, I'd copy events into an analytics database instead.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What does replication give you, and what does it not give you in a leader–follower setup?",
        answer:
          "It gives availability (a copy survives a machine failure) and more read capacity. It doesn't spread writes, since every write still goes through the single leader.",
      },
      {
        question: "What is the main risk of asynchronous replication during failover?",
        answer:
          "Writes the old leader acknowledged but hadn't yet sent to followers are lost when a follower is promoted. There's also a risk of split brain if the old leader isn't fenced off.",
      },
      {
        question: "Range sharding versus hash sharding: one strength of each?",
        answer:
          "Range sharding keeps adjacent keys together, so range scans are cheap. Hash sharding spreads keys and traffic evenly, avoiding hot spots from sequential keys.",
      },
    ],
    summary:
      "Replication copies data so the system survives failures and can serve more reads; the choices are where writes go (one leader, several leaders, or any replica) and whether to wait for copies (synchronous) or not (asynchronous, with lag). Sharding splits data so writes and storage scale out. The shard key and strategy (range, hash or directory) decide whether load is even and whether common queries stay on one shard.",
    commonMistakes: [
      "Claiming read replicas will fix a write bottleneck.",
      "Ignoring replication lag, so users don't see their own updates.",
      "Choosing a shard key like timestamp or country that creates hot spots or very uneven shards.",
      "Forgetting that replication multiplies storage in capacity estimates.",
    ],
    applicationQuestion: {
      question:
        "An e-commerce orders database is at 90% of one machine's write capacity and growing. Reads are fine. What do you propose?",
      answer:
        "Read replicas won't help, because writes are the bottleneck. Shard the orders table, for example by a hash of customer_id so one customer's order history lives on one shard, and replicate each shard (leader plus followers) for availability. Discuss cross-shard queries such as 'all orders today', which need scatter-gather or a separate reporting store.",
    },
    visual: "replication",
  },
  sources: [{ title: "system-design-notes: Key-Value Store", url: KV_SOURCE }],
  status: "draft",
};
