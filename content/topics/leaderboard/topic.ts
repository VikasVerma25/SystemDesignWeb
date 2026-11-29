import type { TopicInput } from "../../schema";

const LB_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/25.%20Real-time%20Gaming%20Leaderboard";

export const leaderboard: TopicInput = {
  id: "leaderboard",
  title: "Real-time gaming leaderboard",
  stage: 5,
  summary:
    "Show the top players and every player's own rank, updated the moment a game ends, using Redis sorted sets and a plan for scaling past one node.",
  level: "advanced",
  optional: true,
  prerequisites: ["caching"],
  objectives: [
    "Explain why a relational ORDER BY query struggles to serve real-time ranks for millions of players",
    "Design a leaderboard on Redis sorted sets for top-10 and 'my rank and neighbours' queries",
    "Plan persistence and recovery so a Redis failure doesn't lose the leaderboard",
    "Compare fixed (score-range) and hash partitioning when one Redis node is no longer enough",
  ],
  glossary: ["sorted-set", "scatter-gather", "redis", "sharding", "replication", "index", "qps", "dau"],
  units: [
    {
      id: "requirements-and-sorted-sets",
      title: "Requirements, scale and sorted sets",
      estimatedMinutes: 9,
      takeaways: [
        "The two core queries are 'top N' and 'my rank (and the players around me)', both expected in milliseconds.",
        "ORDER BY over millions of rows recomputes ranks on every request; it doesn't keep up with frequent score changes.",
        "A Redis sorted set keeps members in score order, so ZINCRBY, ZREVRANGE and ZREVRANK all run in O(log n).",
      ],
      interviewRelevance:
        "Leaderboards are a common 'design X' question, and the sorted-set answer is the part interviewers most want to hear explained, including its complexity.",
      activities: [
        {
          id: "lb-memory-estimate",
          type: "estimate",
          prompt:
            "A month's leaderboard holds every player who scored this month. Roughly how much memory does one Redis sorted set need for it?",
          answer: 2.5,
          unit: "GB",
          tolerance: 0.3,
          assumptions: [
            "25 million monthly active players, each appearing once in the set.",
            "About 100 bytes per entry, including the player id, the score and the sorted set's internal overhead (skip list and hash table pointers).",
            "1 GB taken as 1,000,000,000 bytes.",
          ],
          hints: [
            "Memory ≈ number of entries × bytes per entry.",
            "25,000,000 × 100 bytes, then convert bytes to gigabytes.",
          ],
          solution:
            "25,000,000 entries × 100 bytes = 2,500,000,000 bytes ≈ 2.5 GB. That fits comfortably in one Redis node's memory, so a single node (plus a replica) is a reasonable starting design. The entry size is an assumption; even if it were double, 5 GB still fits.",
        },
        {
          id: "lb-why-not-sql",
          type: "mcq",
          prompt:
            "You store scores in a relational table and compute a player's rank with ORDER BY score DESC on every request. Why does this struggle for a real-time leaderboard with millions of players?",
          hints: [
            "Think about what work the database must do to know that a player is ranked 1,234,567th.",
            "An index helps find the top rows quickly, but what about a rank deep in the list, while scores change constantly?",
          ],
          solution:
            "Finding a player's rank means counting how many players have a higher score. With millions of rows and scores changing many times per second, that count is redone on every request and quickly becomes slow. An index on score helps for 'top 10' but a deep rank still needs a large scan or count. A structure that keeps the order up to date as scores change, such as a sorted set, answers in O(log n).",
          options: [
            {
              id: "cant-sort",
              text: "Relational databases can't sort by a numeric column.",
              correct: false,
              explanation: "They sort numbers perfectly well. The issue is the cost of doing it repeatedly at this scale, not ability.",
            },
            {
              id: "rank-cost",
              text: "Working out a deep rank means counting or scanning a large part of the table on every request, while scores change constantly.",
              correct: true,
              explanation: "Right. The rank is recomputed from scratch each time, so latency grows with the number of players and the update rate.",
            },
            {
              id: "no-acid",
              text: "Relational databases lose updates because they lack transactions.",
              correct: false,
              explanation: "Relational databases have strong transactions. Correctness isn't the problem; speed of rank queries is.",
            },
          ],
        },
        {
          id: "lb-commands-match",
          type: "match",
          prompt: "Match each leaderboard operation to the Redis sorted set command that serves it.",
          hints: [
            "'REV' versions of commands count from the highest score, which is what a leaderboard wants.",
            "One command changes a score; the others only read.",
          ],
          solution:
            "ZINCRBY adds points to a player's score (creating the entry if needed). ZREVRANGE with 0 to 9 returns the top 10. ZREVRANK returns a player's 0-based position from the top. ZSCORE reads a player's current score.",
          pairs: [
            { left: "A player wins a game and gains 1 point", right: "ZINCRBY leaderboard 1 player42" },
            { left: "Show the top 10 players", right: "ZREVRANGE leaderboard 0 9 WITHSCORES" },
            { left: "Show my position", right: "ZREVRANK leaderboard player42" },
            { left: "Show my current score", right: "ZSCORE leaderboard player42" },
          ],
        },
      ],
    },
    {
      id: "persistence-and-scaling",
      title: "Persistence, recovery and scaling out",
      estimatedMinutes: 9,
      takeaways: [
        "Keep a durable record of score events in a database so the Redis leaderboard can be rebuilt; use a replica for fast failover.",
        "Fixed partitioning by score range keeps top-N and rank cheap, but players move between shards and load can be uneven.",
        "Hash partitioning spreads load evenly, but top-N and exact global rank need scatter-gather across every shard.",
      ],
      interviewRelevance:
        "Follow-up questions usually push on failure ('Redis restarted, what now?') and scale ('500 million players'), so have both stories ready.",
      activities: [
        {
          id: "lb-redis-crash",
          type: "spot-the-flaw",
          prompt: "What's the main weakness in this design?",
          scenario:
            "The game server sends each game result straight to a single Redis node with ZINCRBY. Redis is the only place scores are stored. Snapshots are switched off to keep writes fast.",
          hints: [
            "Redis keeps its data in memory. What happens to memory when a machine reboots?",
            "Is there any other copy of the scores to rebuild from?",
          ],
          solution:
            "Redis is the only copy and persistence is off, so a crash or restart loses the whole leaderboard with nothing to rebuild from. Fixes: add a replica for quick failover, enable persistence (append-only file or snapshots), and write each score event to a durable database so the sorted set can be replayed if needed.",
          options: [
            {
              id: "slow",
              text: "ZINCRBY is too slow for real-time updates.",
              correct: false,
              explanation: "ZINCRBY is O(log n) and takes microseconds; a single node handles many thousands per second.",
            },
            {
              id: "top10",
              text: "It can't return the top 10 players.",
              correct: false,
              explanation: "ZREVRANGE 0 9 does exactly that on this same set.",
            },
            {
              id: "single-copy",
              text: "A crash or restart loses every score, because Redis is the only copy and nothing is persisted.",
              correct: true,
              explanation: "Yes. In-memory data needs a durable backup or a source to rebuild from, plus a replica for availability.",
            },
          ],
        },
        {
          id: "lb-partition-rank",
          type: "predict-reveal",
          prompt:
            "Players are hash-partitioned across 10 Redis shards by player id. A player asks for their exact global rank. What does the system have to do?",
          hints: [
            "Under hash partitioning, players with higher scores could be on any shard.",
            "A global rank is 1 + the number of players with a higher score, everywhere.",
          ],
          solution:
            "Because any shard may hold higher-scoring players, the service must ask all 10 shards how many members score above this player (ZCOUNT with a score range), then add them up. That's a scatter-gather on every rank request. With score-range partitioning it's cheaper: the player's rank inside their own shard plus the sizes of the higher-score shards.",
          options: [
            { id: "one-shard", text: "Ask only the player's own shard, which knows the global rank.", correct: false, explanation: "Each shard only knows the players it stores, so its rank is local, not global." },
            { id: "all-shards", text: "Ask every shard how many players score higher, then add the counts.", correct: true, explanation: "Right: a scatter-gather across all shards, which adds latency and load to every rank request." },
            { id: "impossible", text: "It can't be done; global rank is unavailable under sharding.", correct: false, explanation: "It's possible, just more expensive. Many games also accept an approximate rank for players far from the top." },
          ],
          reveal:
            "Every shard must be queried and the counts summed, so each 'my rank' request fans out to all shards. This is why some designs prefer score-range partitioning, or show exact rank only for the top players and a percentile ('top 3%') for everyone else.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Which Redis commands serve 'add points', 'top 10' and 'my rank', and what is their cost?",
        answer: "ZINCRBY, ZREVRANGE (0 to 9) and ZREVRANK. Each is O(log n), plus the number of items returned for a range.",
      },
      {
        question: "How do you show a player's rank and the four players above and below them?",
        answer: "Get their rank r with ZREVRANK, then ZREVRANGE from r − 4 to r + 4 (clamping at 0).",
      },
      {
        question: "What's the trade-off between score-range and hash partitioning?",
        answer:
          "Score ranges make top-N and rank cheap but need players moved between shards as scores change, and the top shard can get hot. Hashing spreads load evenly but needs scatter-gather for top-N and global rank.",
      },
    ],
    summary:
      "A real-time leaderboard needs fast score updates, top-N and per-player rank. A Redis sorted set gives all three in O(log n), with one key per month. Keep score events in a durable database so Redis can be rebuilt, and add a replica for failover. Beyond one node, choose between score-range partitioning (cheap ranks, uneven load) and hash partitioning (even load, scatter-gather queries).",
    commonMistakes: [
      "Recomputing ranks with ORDER BY on every request at millions of players.",
      "Treating Redis as the only copy of scores with no persistence or rebuild path.",
      "Forgetting that hash partitioning turns top-N and global rank into scatter-gather queries.",
      "Ignoring ties: decide how equal scores are ordered (for example, who reached the score first).",
    ],
    applicationQuestion: {
      question:
        "The game adds a weekly leaderboard alongside the monthly one. How would you support it without slowing down score updates much?",
      answer:
        "Keep a separate sorted set per period, such as leaderboard:2026-11 and leaderboard:2026-W48, and apply each game result to both with ZINCRBY (pipelined or in one script). Each update is still O(log n) per key. Old keys can be archived to the database and expired.",
    },
  },
  sources: [{ title: "system-design-notes: Real-time Gaming Leaderboard", url: LB_SOURCE }],
  status: "draft",
};
