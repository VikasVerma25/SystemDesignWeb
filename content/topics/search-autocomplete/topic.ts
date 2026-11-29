import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/13.%20Search%20Autocomplete";

export const searchAutocomplete: TopicInput = {
  id: "search-autocomplete",
  title: "Search autocomplete",
  stage: 3,
  summary:
    "Design the suggestion box under a search bar: a trie with cached top results, a pipeline that turns query logs into suggestions, a fast cached query path, and how to store, shard and filter it all.",
  level: "intermediate",
  prerequisites: ["caching"],
  objectives: [
    "Turn a vague autocomplete request into concrete requirements and estimate its traffic",
    "Explain how a trie finds suggestions and why caching the top results at each node makes it fast",
    "Separate the data gathering pipeline from the query path, and choose how fresh suggestions need to be",
    "Store and shard the trie, cache results close to users, and filter harmful suggestions",
  ],
  glossary: ["trie", "top-k", "cache", "cdn", "latency", "qps", "sharding", "ttl"],
  interviewProblemId: "search-autocomplete",
  units: [
    {
      id: "requirements-trie",
      title: "Requirements and the trie",
      estimatedMinutes: 9,
      takeaways: [
        "Autocomplete fires a request on almost every keystroke, so it's read-heavy and must answer in well under 100 ms.",
        "A trie groups all queries that share a prefix under one node, so finding the prefix is fast.",
        "Caching the top-k queries at every node turns a slow subtree search into a single lookup, at the cost of extra memory and slower updates.",
      ],
      interviewRelevance:
        "The trie is the core data structure interviewers expect. Being able to explain why the naive version is slow and how per-node caching fixes it is the heart of this question.",
      activities: [
        {
          id: "autocomplete-qps",
          type: "estimate",
          prompt: "Roughly how many autocomplete requests per second does the service receive on average?",
          answer: 23000,
          unit: "requests per second",
          tolerance: 0.3,
          assumptions: [
            "10 million daily active users.",
            "Each user makes 10 searches per day.",
            "Each search query is about 20 characters, and the app sends one request per character typed.",
            "A day has 86,400 seconds; ignore peaks.",
          ],
          hints: [
            "Work out requests per day first: users × searches × characters.",
            "10 million × 10 × 20 = 2 billion requests per day. Now divide by seconds in a day.",
          ],
          solution:
            "Requests per day = 10,000,000 × 10 × 20 = 2,000,000,000. Per second = 2,000,000,000 / 86,400 ≈ 23,000. Peak might be about double, so around 46,000 per second. Note how the per-keystroke behaviour multiplies traffic by 20.",
        },
        {
          id: "naive-trie-predict",
          type: "predict-reveal",
          prompt:
            "Without any caching, a trie answers 'top 5 for prefix p' by walking to the node for p, collecting every query in its subtree, and sorting them by frequency. For which prefix is this slowest?",
          hints: [
            "The cost depends on how many queries sit beneath the prefix node.",
            "Which prefix matches the most queries?",
          ],
          solution:
            "Finding the node takes one step per character, so that part is cheap. The expensive part is visiting and sorting the whole subtree. A one-letter prefix like 's' has millions of queries under it, so it's by far the slowest, even though it's the shortest.",
          options: [
            { id: "long", text: "A long, specific prefix like 'how to bake sourd'", correct: false, explanation: "Walking down 17 characters is quick, and very few queries sit under such a specific prefix." },
            { id: "short", text: "A single letter like 's'", correct: true, explanation: "Right. Millions of queries start with 's', and the naive approach visits and sorts all of them." },
            { id: "same", text: "They all take about the same time", correct: false, explanation: "The subtree size varies enormously with the prefix, and that's what dominates the cost." },
          ],
          reveal:
            "The single letter is slowest because its subtree is huge. The fix is to precompute: store the top 5 queries directly on every node, so any prefix is answered by one lookup. And since the first keystroke is always a single letter, this case is hit on almost every search.",
        },
        {
          id: "cached-topk-mcq",
          type: "mcq",
          prompt: "Each trie node now stores its own top-5 list. What's the main cost of this optimisation?",
          hints: [
            "Something is stored many times over.",
            "Think about what happens when a query's popularity changes.",
          ],
          solution:
            "A popular query appears in the cached list of every prefix node above it, so memory grows a lot, and when frequencies change, every ancestor's list may need updating. That's acceptable because reads vastly outnumber updates, and updates can happen in batches offline.",
          options: [
            {
              id: "slower-reads",
              text: "Reads become slower because each node is larger.",
              correct: false,
              explanation: "Reads get much faster: one lookup instead of a subtree search.",
            },
            {
              id: "memory-updates",
              text: "More memory, and every ancestor's list must be updated when a query's frequency changes.",
              correct: true,
              explanation: "Yes. It trades storage and update cost for very fast reads, which suits a read-heavy service.",
            },
            {
              id: "wrong-results",
              text: "It returns less accurate suggestions.",
              correct: false,
              explanation: "The cached list is the exact top 5 at the time the trie was built. Staleness depends on how often you rebuild, not on caching itself.",
            },
          ],
        },
      ],
    },
    {
      id: "data-and-query",
      title: "Data gathering and the query service",
      estimatedMinutes: 9,
      takeaways: [
        "Split the system into a data gathering pipeline (logs → aggregates → trie) and a query service that only reads the trie.",
        "Rebuilding weekly is simple and cheap; trending topics need a faster path, which adds complexity.",
        "Cache results in the browser, keep the trie in memory, and sample logs so the pipeline isn't overwhelmed.",
      ],
      interviewRelevance:
        "Interviewers look for the separation between the write-heavy analytics pipeline and the latency-critical read path, and for a reasoned choice about freshness.",
      activities: [
        {
          id: "pipeline-order",
          type: "order-steps",
          prompt: "Put the data gathering pipeline in order, from a user's search to updated suggestions.",
          hints: [
            "Raw logs are too big and messy to use directly.",
            "The trie is built from aggregated counts, then stored, then loaded into the cache the query service reads.",
          ],
          solution:
            "Each search is appended to analytics logs. Aggregators count how often each query appeared in the period. Workers build a new trie from those counts, with top-k lists at each node. The trie is saved to the trie database, and the trie cache is refreshed so the query service starts serving the new suggestions.",
          steps: [
            "A user's search is appended to the analytics logs",
            "Aggregators count how often each query was searched in the period",
            "Workers build a new trie, computing the top-k list at each node",
            "The new trie is saved to the trie database",
            "The trie cache is refreshed and the query service serves the new suggestions",
          ],
        },
        {
          id: "freshness-mcq",
          type: "mcq",
          prompt:
            "Your trie is rebuilt once a week. A major news story breaks and millions of people start searching for a name nobody searched yesterday. What happens, and what's a sensible response?",
          hints: [
            "When will that name first appear in the suggestions with a weekly rebuild?",
            "Does everything need to be real-time, or just a small part?",
          ],
          solution:
            "With weekly rebuilds, the trending name won't appear until the next rebuild, up to a week late. Rebuilding everything in real time is expensive and complex. A common answer is a small, fast path for trending queries (counted over recent minutes or hours) whose results are merged with the weekly trie, while the bulk of suggestions stay on the cheap weekly schedule.",
          options: [
            {
              id: "fine",
              text: "It appears immediately, because the trie updates on every search.",
              correct: false,
              explanation: "Only if you built a real-time pipeline. With a weekly rebuild, the trie doesn't change until next week.",
            },
            {
              id: "rebuild-all",
              text: "It's missing for days; the only fix is to rebuild the whole trie every minute.",
              correct: false,
              explanation: "Rebuilding a huge trie every minute is wasteful and may not even finish in time. Most queries don't need that freshness.",
            },
            {
              id: "trending-path",
              text: "It's missing until the next rebuild; add a small fast path for trending queries and merge it with the weekly trie.",
              correct: true,
              explanation: "Yes. Keep the cheap weekly build for the long tail and add freshness only where it matters.",
            },
          ],
        },
        {
          id: "trie-cache-sim",
          type: "simulation",
          simulation: "cache",
          params: { hitRatio: 0.8, cacheMs: 2, dbMs: 30, qps: 24000 },
          prompt:
            "The query service checks an in-memory trie cache before the trie database. Start at an 80% hit ratio with 24,000 requests per second, then raise the hit ratio to 95%. What happens to the load on the trie database?",
          hints: [
            "Only misses reach the database. What fraction of requests miss at each setting?",
            "Misses go from 20% to 5% of 24,000.",
          ],
          solution:
            "At 80% hits, 20% miss: 0.2 × 24,000 = 4,800 database reads per second. At 95%, 5% miss: 0.05 × 24,000 = 1,200. Raising the hit ratio by 15 points cut database load to a quarter. Small gains near the top of the hit ratio make a big difference, which is why the whole trie is often kept in memory.",
          question: {
            options: [
              { id: "slight", text: "It drops slightly, by about 15%", correct: false, explanation: "The hit ratio rose by 15 points, but the miss rate fell from 20% to 5%, a factor of four." },
              { id: "quarter", text: "It falls to about a quarter: from 4,800 to 1,200 reads per second", correct: true, explanation: "Right: misses fall from 20% to 5% of traffic." },
              { id: "zero", text: "It falls to zero", correct: false, explanation: "5% of requests still miss and go to the database." },
            ],
          },
        },
      ],
    },
    {
      id: "storage-scale-filtering",
      title: "Storage, sharding and filtering",
      estimatedMinutes: 8,
      takeaways: [
        "Persist the trie as periodic snapshots or as a key-value map from prefix to its top-k list.",
        "Sharding by first letter is uneven; split shards using the real distribution of queries.",
        "A filter layer hides harmful suggestions as soon as the blocklist changes (already-cached responses linger until they expire), and they're dropped from the trie at the next rebuild.",
      ],
      interviewRelevance:
        "Scaling and safety are the usual follow-ups once the trie is explained. Spotting the uneven-shard problem and proposing a filter layer show you think beyond the happy path.",
      activities: [
        {
          id: "shard-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this sharding plan?",
          scenario:
            "The trie has outgrown one machine. The team splits it into 26 shards, one per starting letter: shard 'a' holds every query starting with 'a', shard 'b' every query starting with 'b', and so on.",
          hints: [
            "Do all letters start the same number of English words and searches?",
            "Compare how much data and traffic would land on 's' versus 'x'.",
          ],
          solution:
            "Letters are very unevenly used: far more searches start with 's' or 'c' than with 'x' or 'z', so a few shards get most of the data and traffic (hot spots) while others sit idle. Instead, split by the real query distribution: for example give 's' several shards ('sa' to 'sm', 'sn' to 'sz') and combine rare letters into one, tracked by a shard map.",
          options: [
            {
              id: "uneven",
              text: "Shards will be very uneven, because many more queries start with some letters than others.",
              correct: true,
              explanation: "Yes. Split based on the real distribution of queries, not the alphabet.",
            },
            {
              id: "cross-shard",
              text: "Every lookup will need to query all 26 shards.",
              correct: false,
              explanation: "The opposite: the first letter tells you exactly which shard to ask.",
            },
            {
              id: "too-many",
              text: "26 shards is far too many for a trie.",
              correct: false,
              explanation: "The number isn't the problem; the even split is. Big systems may need many more shards.",
            },
          ],
        },
        {
          id: "filter-short",
          type: "short-answer",
          prompt:
            "A hateful phrase starts appearing in suggestions for a common prefix. Explain how your design removes it quickly, and why you don't just edit the trie in place.",
          hints: [
            "Where can you intercept results on their way to users?",
            "The trie is rebuilt periodically and may be cached in many places, including users' browsers.",
          ],
          solution:
            "Put a filter layer between the trie and the response that drops blocked queries, so removal takes effect immediately. Add the phrase to the blocklist used by the next trie build so it's removed at the source. Editing the trie in place is risky because every ancestor's cached top-k list would need updating, and copies in caches would still be stale.",
          rubric: [
            "Proposes a filter layer applied when results are served, using a blocklist",
            "Explains that this takes effect immediately, without waiting for a rebuild",
            "Removes the phrase from future trie builds too",
            "Notes the cost of editing in place (ancestor top-k lists, cached copies) or mentions short browser cache lifetimes",
          ],
          modelAnswer:
            "I'd have the query service pass results through a filter that checks them against a blocklist before returning them. Adding the phrase to the blocklist hides it straight away, across every server. The same blocklist is applied by the workers that build the trie, so the phrase disappears from the next build at the source. I wouldn't patch the live trie, because the phrase sits in the top-k lists of every ancestor node and those would all need recomputing, and copies already cached in browsers or CDNs would still show it until they expire, which is why suggestion responses use short cache lifetimes.",
        },
      ],
    },
  ],
  revision: {
    visual: "cache",
    recallQuestions: [
      {
        question: "Why cache the top-k queries at every trie node?",
        answer:
          "Without it, each request walks and sorts a possibly huge subtree. With a top-k list stored on each node, any prefix is answered by one lookup. The cost is extra memory and more work when frequencies change.",
      },
      {
        question: "What are the two main parts of an autocomplete system?",
        answer:
          "A data gathering pipeline that turns query logs into aggregated counts and builds the trie (offline, often weekly), and a query service that only reads the trie to answer requests quickly.",
      },
      {
        question: "How can you reduce the number of requests that reach the query service?",
        answer:
          "Cache responses in the browser with a short lifetime, wait for a brief pause in typing before sending (debouncing), and serve popular prefixes from a CDN or edge cache.",
      },
    ],
    summary:
      "Autocomplete returns the top few popular queries for a prefix in well under 100 ms. A trie with a cached top-k list per node answers each prefix in one lookup. A separate pipeline aggregates query logs and rebuilds the trie periodically, with an optional fast path for trending queries. The query path is cached in memory and in browsers, the trie is sharded by the real query distribution, and a filter layer removes harmful suggestions without waiting for a rebuild.",
    commonMistakes: [
      "Searching the whole subtree on every request instead of caching top-k per node.",
      "Updating the trie on every search, which is expensive and unnecessary.",
      "Sharding by first letter without accounting for uneven letter frequencies.",
      "Forgetting that a request is sent on every keystroke when estimating traffic.",
    ],
    applicationQuestion: {
      question: "The product team wants suggestions to reflect what's trending within the last hour. How would you change the design without rebuilding the full trie every hour?",
      answer:
        "Keep the weekly trie for long-term popularity. Add a streaming job that counts queries over a sliding window of recent minutes to find trending terms, store those in a small fast store, and have the query service merge them with the trie's top-k (for example, boosting trending terms) before returning results.",
    },
  },
  sources: [{ title: "system-design-notes: Search Autocomplete", url: SOURCE }],
  status: "draft",
};
