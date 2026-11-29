import type { TopicInput } from "../../schema";

export const caching: TopicInput = {
  id: "caching",
  title: "Caching",
  stage: 1,
  summary: "Put fast copies of data in the right place, calculate what a cache saves, and handle staleness, eviction, stampedes and hot keys.",
  level: "beginner",
  prerequisites: ["databases", "latency-availability"],
  objectives: [
    "Say where caches can live (browser, CDN, in-process, distributed) and what each is good for",
    "Explain cache-aside and TTLs, and calculate average latency and database load from a hit ratio",
    "Choose an invalidation approach and a write policy (write-through, write-back, write-around) for a given use",
    "Recognise and mitigate stampedes, hot keys and stale data, and explain LRU and LFU eviction",
  ],
  glossary: [
    "cache",
    "cache-hit",
    "hit-ratio",
    "cache-aside",
    "ttl",
    "cdn",
    "redis",
    "cache-invalidation",
    "write-through",
    "write-back",
    "write-around",
    "eviction",
    "lru",
    "cache-stampede",
    "hot-key",
  ],
  units: [
    {
      id: "cache-basics",
      title: "Where caches live and what they save",
      estimatedMinutes: 9,
      takeaways: [
        "Caches live in the browser, at the CDN, inside the app process and in shared clusters like Redis; nearer is faster, shared is more consistent.",
        "Cache-aside: check the cache, on a miss read the database and fill the cache; a TTL limits how stale entries can get.",
        "Average read time = cache time + miss ratio × database time, and database load = miss ratio × traffic, so shrinking the miss ratio is what pays.",
      ],
      interviewRelevance:
        "Adding a cache is one of the most common moves in any design. Interviewers expect you to say where it sits, what it caches, its TTL, and roughly how much load it removes.",
      activities: [
        {
          id: "layer-match",
          type: "match",
          prompt: "Match each piece of data to the cache layer that suits it best.",
          hints: [
            "Think about who shares the data: one user, everyone worldwide, one server, or all servers.",
            "Static files for a global audience benefit most from being physically close to users.",
          ],
          solution:
            "A site's logo and scripts are the same for everyone worldwide: CDN. A user's own already-downloaded avatar on repeat visits: browser cache. A tiny feature-flag config read on every request: in-process memory. Logged-in session data needed by whichever app server gets the request: distributed cache such as Redis.",
          pairs: [
            { left: "Your site's logo and JavaScript files, for users worldwide", right: "CDN" },
            { left: "Images a user already downloaded, on their next visit", right: "Browser cache" },
            { left: "A small config file read on every request", right: "In-process memory" },
            { left: "Session data needed by any of 20 app servers", right: "Distributed cache (e.g. Redis)" },
          ],
        },
        {
          id: "hit-ratio-sim",
          type: "simulation",
          simulation: "cache",
          params: { hitRatio: 0.8, cacheMs: 1, dbMs: 20, qps: 10000 },
          prompt:
            "The system serves 10,000 reads per second. Move the hit ratio from 80% to 95% and watch the database reads per second. How does database load change?",
          hints: [
            "Database reads = miss ratio × total reads.",
            "At 80% the miss ratio is 20%; at 95% it's 5%.",
          ],
          solution:
            "At 80%: 0.2 × 10,000 = 2,000 database reads per second. At 95%: 0.05 × 10,000 = 500. That's four times less load, because the miss ratio fell from 20% to 5%. Average read time also drops from 5 ms to 2 ms.",
          question: {
            options: [
              {
                id: "fifteen",
                text: "It falls by about 15%, from 2,000 to 1,700 reads per second.",
                correct: false,
                explanation: "The hit ratio rose by 15 points, but load depends on the miss ratio, which fell from 20% to 5%.",
              },
              {
                id: "quarter",
                text: "It falls to a quarter, from 2,000 to 500 reads per second.",
                correct: true,
                explanation: "Correct: misses go from 20% to 5% of 10,000 reads, a fourfold drop.",
              },
              {
                id: "same",
                text: "It stays the same; the hit ratio only affects latency.",
                correct: false,
                explanation: "Every miss reads the database, so fewer misses means fewer database reads.",
              },
            ],
          },
        },
        {
          id: "latency-estimate",
          type: "estimate",
          prompt:
            "With cache-aside, a cache read takes 2 ms, a database read takes 30 ms, and the hit ratio is 90%. What's the average read time?",
          answer: 5,
          unit: "ms",
          tolerance: 0.1,
          assumptions: [
            "Every read checks the cache first (2 ms).",
            "Misses then also read the database (30 ms); writing the result into the cache is ignored.",
          ],
          hints: [
            "Average = cache time + miss ratio × database time.",
            "The miss ratio is 1 − 0.9 = 0.1.",
          ],
          solution:
            "2 ms + 0.1 × 30 ms = 2 + 3 = 5 ms, versus 30 ms with no cache. Note that misses cost 32 ms, slightly more than having no cache at all, because they check the cache first.",
        },
      ],
    },
    {
      id: "cache-problems",
      title: "Invalidation, write policies and failure modes",
      estimatedMinutes: 9,
      takeaways: [
        "Cached data goes stale: rely on TTLs, delete keys on write, or update on write, and keep a TTL as a safety net.",
        "Write-through keeps the cache fresh but slows writes; write-back is fast but can lose data; write-around avoids caching unread data.",
        "Popular keys cause stampedes when they expire and hot spots on one server; coalesce misses, jitter TTLs and replicate the hottest keys.",
      ],
      interviewRelevance:
        "After you add a cache, interviewers almost always ask 'what about stale data?' or 'what if a hot key expires?'. Naming invalidation, a write policy and stampede protection shows depth.",
      activities: [
        {
          id: "write-policy",
          type: "mcq",
          prompt:
            "A video site counts views, about 200,000 increments a second at peak. Losing a few seconds of counts in a rare crash is acceptable. Which write policy fits best?",
          hints: [
            "What matters most here: write speed or never losing a single update?",
            "One policy confirms writes from memory and saves them to the database in batches later.",
          ],
          solution:
            "Write-back lets the cache absorb the huge stream of increments and save totals to the database in batches, sparing it 200,000 writes a second. Its weakness, losing unsaved data in a crash, is explicitly acceptable here. For payments or orders you'd choose differently.",
          options: [
            {
              id: "through",
              text: "Write-through: update the cache and the database on every view",
              correct: false,
              explanation: "Every increment would still hit the database, which is exactly the load we want to avoid.",
            },
            {
              id: "around",
              text: "Write-around: write each view straight to the database",
              correct: false,
              explanation: "The database would take all 200,000 writes a second; the cache wouldn't help writes at all.",
            },
            {
              id: "back",
              text: "Write-back: count in the cache and save totals to the database periodically",
              correct: true,
              explanation: "Correct: fast, batched writes, and the small risk of losing a few seconds of counts is acceptable here.",
            },
            {
              id: "none",
              text: "No cache: databases are designed for writes",
              correct: false,
              explanation: "Some databases can handle this, but turning 200,000 increments a second into a few batched writes is far cheaper.",
            },
          ],
        },
        {
          id: "lru-predict",
          type: "predict-reveal",
          prompt:
            "An LRU cache holds 3 items. It starts empty, and items are read in this order: A, B, C, A, D. When D is added, which item is evicted?",
          hints: [
            "LRU removes the item whose last use is furthest in the past.",
            "A was read again just before D. Which item has gone longest without a read?",
          ],
          solution:
            "After A, B, C the cache is full. Reading A again makes it the most recently used, so the order from least to most recent is B, C, A. Adding D evicts B.",
          options: [
            { id: "a", text: "A", correct: false, explanation: "A was added first, but it was read again just before D, so it's now the most recently used." },
            { id: "b", text: "B", correct: true, explanation: "Correct: B's last use is the oldest once A has been read again." },
            { id: "c", text: "C", correct: false, explanation: "C was used after B, so B is evicted first." },
          ],
          reveal:
            "B is evicted, leaving C, A and D. A first-in-first-out cache would have evicted A instead, even though it was just used. That's why LRU usually gives a better hit ratio for real traffic.",
        },
        {
          id: "stampede-flaw",
          type: "spot-the-flaw",
          prompt: "What's the risk in this setup?",
          scenario:
            "A sports site caches the live-scores page under one key with a 60-second TTL using cache-aside. The page gets 20,000 requests a second during a final. Building the page takes a 300 ms database query.",
          hints: [
            "Think about the exact moment the key expires.",
            "How many requests arrive during the 300 ms it takes to rebuild the page?",
          ],
          solution:
            "Every 60 seconds the key expires and, during the 300 ms rebuild, about 20,000 × 0.3 = 6,000 requests miss and each runs the same expensive query. That's a cache stampede, which can overwhelm the database right when traffic peaks. Fixes: let only one request rebuild while others serve the old value (coalescing), refresh the key in the background before it expires, and add jitter to TTLs.",
          options: [
            {
              id: "ttl-long",
              text: "60 seconds is far too long for live scores; scores will be badly out of date.",
              correct: false,
              explanation: "Freshness is a fair product question, but a shorter TTL would make the real problem happen more often.",
            },
            {
              id: "stampede",
              text: "When the key expires, thousands of requests miss together and all run the 300 ms query.",
              correct: true,
              explanation: "Correct: about 6,000 requests arrive during one rebuild. Coalesce misses or refresh in the background.",
            },
            {
              id: "redis",
              text: "Cache-aside can't handle 20,000 requests per second.",
              correct: false,
              explanation: "Cache hits at this rate are routine for a distributed cache. The danger is the moment of expiry.",
            },
            {
              id: "lru",
              text: "LRU will evict the scores page because it's too popular.",
              correct: false,
              explanation: "LRU evicts the least recently used items; a page read 20,000 times a second is the last thing it would drop.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    visual: "cache",
    recallQuestions: [
      {
        question: "Describe cache-aside in three steps.",
        answer: "Check the cache. On a hit, return it. On a miss, read the database, store the result in the cache, and return it.",
      },
      {
        question: "What's the formula for average read time with a cache?",
        answer: "Cache time + (1 − hit ratio) × database time. Database reads per second = (1 − hit ratio) × total reads.",
      },
      {
        question: "What is a cache stampede and how do you prevent it?",
        answer: "Many requests missing the same popular key at once (e.g. when it expires) and all hitting the database. Prevent it by letting one request rebuild while others wait or get the old value, refreshing early, and jittering TTLs.",
      },
    ],
    summary:
      "Caches keep fast copies of hot data in the browser, CDN, app memory or a shared cluster. Cache-aside with a TTL is the usual default; database load equals miss ratio × traffic. Plan for stale data (TTLs, delete on write), pick a write policy deliberately, and protect against stampedes, hot keys and the cache going down.",
    commonMistakes: [
      "Ignoring staleness: adding a cache without saying how entries are invalidated or how stale they may be.",
      "Using write-back for data that must never be lost, like payments.",
      "Forgetting that if the cache dies, the database receives every read and may fall over too.",
    ],
    applicationQuestion: {
      question: "Product pages get 50,000 reads a second and prices change a few times a day. Design the caching, and say how a price change reaches users.",
      answer:
        "Use cache-aside in a distributed cache (e.g. Redis) keyed by product id, with a TTL of a few minutes as a safety net, plus a CDN or browser cache for images. When a price changes, write to the database and delete that product's cache key so the next read fetches the new price. With a 99% hit ratio the database sees about 500 reads a second. Protect hot products from stampedes with coalesced rebuilds, and make sure checkout reads the price from the database, not the cache.",
    },
  },
  sources: [{ title: "system-design-notes: Scaling", url: "https://github.com/liquidslr/system-design-notes/tree/main/01.%20Scaling" }],
  status: "draft",
};
