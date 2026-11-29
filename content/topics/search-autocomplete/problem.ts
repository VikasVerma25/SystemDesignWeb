import type { InterviewProblemInput } from "../../schema";

export const problem: InterviewProblemInput = {
  id: "search-autocomplete",
  title: "Design search autocomplete",
  prompt: "Design the autocomplete feature of a search engine: as the user types, show the most popular queries that start with what they've typed so far.",
  context:
    "A 45-minute interview. The interviewer is looking for a clear trie-based design, a sensible split between building suggestions and serving them, and awareness of latency, scale and safety. Numbers and scope are yours to clarify.",
  difficulty: "intermediate",
  relatedTopics: ["search-autocomplete", "caching", "replication-sharding"],
  clarifyingQuestions: [
    { question: "Does matching only happen at the start of a query?", answer: "Yes, prefix matching only." },
    { question: "How many suggestions, and how are they ranked?", answer: "Five, ranked by how often each query has been searched." },
    { question: "How many users and searches?", answer: "10 million daily active users, each doing about 10 searches a day." },
    { question: "Which languages and characters?", answer: "Lowercase English only. No spell correction." },
    { question: "How quickly must suggestions appear, and how fresh must they be?", answer: "Within about 100 ms of a keystroke. Suggestions can be up to a week old, though trending topics are a nice-to-have." },
  ],
  steps: {
    requirements: {
      guidance: "List functional and non-functional requirements after your clarifying questions. Say what's out of scope.",
      hints: [
        "Functional: what goes in, what comes out, and how results are ordered.",
        "Non-functional: latency, availability, scale, freshness, and safety of what's shown.",
      ],
      reference:
        "Functional: given a prefix, return the top 5 queries starting with it, ranked by search frequency. Non-functional: under ~100 ms end to end, highly available (if it fails, search still works but feels broken), scale to 10M DAU, suggestions may be up to a week stale, harmful suggestions must be removable quickly. Out of scope: other languages, spell correction, personalisation.",
    },
    estimation: {
      guidance: "Estimate request rate (remember how often requests are sent) and storage growth.",
      hints: [
        "A request is sent per character typed, not per search. Assume an average query length.",
        "For storage, assume what fraction of queries are new each day and their size.",
      ],
      reference:
        "Assume 20 characters per query and one request per character: 10M × 10 × 20 = 2B requests/day ≈ 23,000/s, peak ~46,000/s. Storage: if 20% of the 100M daily queries are new at ~20 bytes each, that's 20M × 20 B = 400 MB/day of new query text, which is small; the trie with cached top-k lists is larger but fits in memory across a few machines.",
    },
    "api-data-model": {
      guidance: "Define the API and how the trie and aggregated data are stored.",
      hints: [
        "One read endpoint is enough. Think about what headers help caching.",
        "Aggregated data is a simple table of query, period and count. How could you store a trie in a key-value store?",
      ],
      reference:
        "GET /autocomplete?q={prefix} returns {suggestions: [5 strings]}, with Cache-Control allowing private browser caching for about an hour. Aggregated table: (query, week, frequency). Trie storage: either a serialised snapshot per build in a document or object store, or a key-value map of prefix → top-k list (e.g. 'be' → [beer, best, bet, bee, beach]) so a lookup is one get.",
    },
    "high-level-design": {
      guidance: "Draw two halves: one that builds suggestions and one that serves them.",
      hints: [
        "The serving path must never wait for the building path.",
        "Serving: client, load balancer, API servers, an in-memory trie cache, a durable trie store. Building: logs, aggregation, workers.",
      ],
      reference:
        "Query service: browser → load balancer → stateless API servers → trie cache (in memory) → trie database on a miss, with a filter layer before responding. Data gathering service: analytics logs (sampled) → aggregators (counts per query per week) → workers build a trie with top-k per node → trie database → refresh trie cache. A small streaming path for trending queries is optional.",
    },
    "data-flows": {
      guidance: "Walk through serving one keystroke, and the weekly rebuild.",
      hints: [
        "Serving: which caches are checked, in which order?",
        "Rebuild: how do you replace the live trie without disrupting reads?",
      ],
      reference:
        "Keystroke: the browser checks its own cache; on a miss it sends GET /autocomplete?q=be → API server looks up 'be' in the trie cache (falling back to the trie database) → filters blocked queries → returns 5 suggestions. Rebuild: aggregators produce last week's counts → workers build a new trie with top-k lists → save it as a new version → load it into the cache alongside the old one → switch reads over in one step, keeping the old version for rollback.",
    },
    "deep-dive": {
      guidance: "Go deep on the trie: why the naive approach is slow and how to make every lookup cheap.",
      hints: [
        "Naive: find the prefix node, walk its whole subtree, sort. Which part is expensive?",
        "What if each node already knew its answer?",
      ],
      reference:
        "Naive lookup is O(p) to find the node plus O(c) to visit its subtree and O(c log c) to sort, where c can be millions for one-letter prefixes. Optimisations: cap prefix length (e.g. 50 characters), and store the top-k list on every node at build time, making a lookup O(p) with tiny constant work. Costs: much more memory (popular queries are repeated in every ancestor's list) and expensive updates, which is acceptable because updates are batched weekly while reads are constant.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What breaks first, what can fail, and which trade-offs did you make?",
      hints: [
        "Think about trie size, uneven prefixes, cache failure, and stale or harmful suggestions.",
        "Freshness vs cost is the big trade-off.",
      ],
      reference:
        "Size: shard the trie, choosing split points from historical query distribution (not one shard per letter, which is badly uneven), with a shard map; replicate shards for hot prefixes and availability. Cache failure: fall back to the trie database, warm caches before use. Pipeline failure: keep serving last week's trie. Freshness: weekly rebuilds are cheap but miss trends; add a streaming trending path only if needed. Safety: a filter layer with a blocklist applied at serve time and build time; short browser cache lifetimes.",
    },
    summary: {
      guidance: "Summarise the design and list improvements.",
      hints: [
        "Restate the trie with per-node top-k and the split between building and serving.",
        "Improvements: trending, multiple languages and regions, personalisation.",
      ],
      reference:
        "A trie with cached top-5 lists per node answers each prefix in one lookup from memory. A separate pipeline aggregates sampled logs and rebuilds the trie weekly, swapping it in safely. Requests are cut down by browser caching and debouncing, the trie is sharded by real query distribution and replicated, and a filter layer removes harmful suggestions without waiting for a rebuild. With more time: a real-time trending path, per-region tries, Unicode support and light personalisation re-ranking.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "client", kind: "client", label: "Browser" },
      { id: "lb", kind: "load-balancer", label: "Load balancer" },
      { id: "api", kind: "service", label: "API servers + filter" },
      { id: "triecache", kind: "cache", label: "Trie cache (in memory)" },
      { id: "triedb", kind: "database", label: "Trie database" },
      { id: "logs", kind: "object-storage", label: "Analytics logs" },
      { id: "agg", kind: "worker", label: "Aggregators" },
      { id: "aggdb", kind: "database", label: "Aggregated counts" },
      { id: "builder", kind: "worker", label: "Trie build workers" },
    ],
    edges: [
      { from: "client", to: "lb", label: "GET /autocomplete" },
      { from: "lb", to: "api", label: "" },
      { from: "api", to: "triecache", label: "lookup prefix" },
      { from: "triecache", to: "triedb", label: "on miss / load" },
      { from: "api", to: "logs", label: "sampled searches" },
      { from: "logs", to: "agg", label: "" },
      { from: "agg", to: "aggdb", label: "weekly counts" },
      { from: "aggdb", to: "builder", label: "" },
      { from: "builder", to: "triedb", label: "new trie version" },
    ],
  },
  alternatives: [
    "A key-value store of prefix → top-k instead of an in-memory tree: easier to shard and persist, same one-lookup reads.",
    "A search engine such as Elasticsearch with prefix queries: quick to build, but less control over latency at very high request rates.",
    "Real-time counting with a stream processor for all queries: freshest results, at much higher cost and complexity.",
  ],
  commonMistakes: [
    "Estimating traffic per search instead of per keystroke.",
    "Searching and sorting the whole subtree on every request.",
    "Updating the live trie on every search.",
    "Sharding one shard per letter without considering uneven letter frequencies.",
    "Ignoring harmful suggestions or long browser cache lifetimes.",
  ],
  followUpQuestions: [
    "How would you surface trending queries within minutes?",
    "How would you support multiple languages and countries?",
    "How would you personalise suggestions for each user?",
    "How would you handle spelling mistakes in the prefix?",
  ],
  status: "draft",
};
