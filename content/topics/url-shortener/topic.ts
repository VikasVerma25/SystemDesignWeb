import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/08.%20URL%20Shortener";

export const urlShortener: TopicInput = {
  id: "url-shortener",
  title: "URL shortener",
  stage: 3,
  summary:
    "Design a TinyURL-style service: size it, generate short codes, serve redirects fast from a cache, and scale storage for years of links.",
  level: "beginner",
  prerequisites: ["unique-id-generator", "caching"],
  objectives: [
    "Turn a vague 'shorten URLs' prompt into requirements and traffic, storage and code-length estimates",
    "Compare hashing with collision checks against base62-encoding a unique ID",
    "Choose between 301 and 302 redirects and explain the trade-off",
    "Explain how caching, replication and sharding keep redirects fast and available",
  ],
  glossary: ["base62", "hash-collision", "cache", "cache-hit", "cache-aside", "status-code", "sharding", "replication", "qps", "back-of-the-envelope"],
  interviewProblemId: "url-shortener",
  units: [
    {
      id: "requirements-and-codes",
      title: "Requirements, scale and short codes",
      estimatedMinutes: 9,
      takeaways: [
        "Two operations matter: create a short link (rare) and redirect (about 10 times more frequent).",
        "At 100 million links a day for 10 years you store about 365 billion records, so 7 base62 characters (about 3.5 trillion codes) are enough and 6 are not.",
        "Codes come from hashing the long URL (needs collision checks) or base62-encoding a unique ID (no collisions, but predictable).",
      ],
      interviewRelevance:
        "The URL shortener is often the first full design question beginners meet. Interviewers expect you to derive the code length from your estimates rather than pick a number out of the air.",
      activities: [
        {
          id: "storage-estimate",
          type: "estimate",
          prompt: "Roughly how much storage do the link records need over 10 years?",
          answer: 36.5,
          unit: "TB",
          tolerance: 0.3,
          assumptions: [
            "100 million new short links per day.",
            "Links are kept for 10 years (use 365 days a year).",
            "Each record (ID, code, long URL, timestamp) takes about 100 bytes on average.",
          ],
          hints: [
            "First work out how many records you'll have in total, then multiply by the size of one record.",
            "100 million × 365 × 10 = 365 billion records. Multiply by 100 bytes and convert to terabytes (10^12 bytes).",
          ],
          solution:
            "Records: 100,000,000 × 365 = 36.5 billion a year, × 10 years = 365 billion. Storage: 365 × 10^9 × 100 bytes = 3.65 × 10^13 bytes ≈ 36.5 TB. That's too much for one comfortable database machine once you add indexes and replicas, which is a hint that you'll need to shard later.",
        },
        {
          id: "code-length",
          type: "mcq",
          prompt:
            "Codes use 62 characters (0-9, a-z, A-Z) and you must support about 365 billion links. What is the shortest code length that works?",
          hints: [
            "A code of length n has 62^n possible values. You need that to be at least 365 billion.",
            "62^6 is roughly 57 billion and 62^7 is roughly 3.5 trillion.",
          ],
          solution:
            "62^6 ≈ 56.8 billion, which is less than 365 billion, so 6 characters run out within about two years. 62^7 ≈ 3.52 trillion, almost ten times what you need, so 7 characters is the shortest length that works with room to spare.",
          options: [
            {
              id: "six",
              text: "6 characters",
              correct: false,
              explanation: "62^6 is only about 57 billion codes. At 36.5 billion links a year, you'd run out in under two years.",
            },
            {
              id: "seven",
              text: "7 characters",
              correct: true,
              explanation: "Right. 62^7 is about 3.5 trillion, comfortably above 365 billion, and it's the shortest length that fits.",
            },
            {
              id: "ten",
              text: "10 characters",
              correct: false,
              explanation: "It works, but it's longer than necessary. The requirement was 'as short as possible'.",
            },
            {
              id: "five",
              text: "5 characters",
              correct: false,
              explanation: "62^5 is under 1 billion codes, so you'd run out in about ten days at 100 million links a day.",
            },
          ],
        },
        {
          id: "truncated-hash-flaw",
          type: "spot-the-flaw",
          prompt: "What is wrong with this way of generating codes?",
          scenario:
            "On each create request, the server computes the MD5 hash of the long URL, takes the first 7 characters, saves (code, long URL) to the database, and returns the short link. There is no other step.",
          hints: [
            "A full hash is very unlikely to repeat, but you only keep a small slice of it.",
            "What happens when a second, different URL produces the same first 7 characters?",
          ],
          solution:
            "Keeping only 7 characters throws away most of the hash, so two different URLs will eventually share a prefix. With hundreds of billions of links, collisions are certain, not just possible. Without an existence check, the second save either fails or overwrites the first mapping, sending old links to the wrong place. The fix: check whether the code already exists (a Bloom filter can make the check cheap) and, on a collision, add a salt to the URL and hash again. Or avoid the problem by encoding a unique ID instead.",
          options: [
            {
              id: "slow",
              text: "MD5 is too slow to run on every request.",
              correct: false,
              explanation: "Hashing a short string takes microseconds. Speed isn't the issue here.",
            },
            {
              id: "length",
              text: "Hash output contains characters that can't be used in URLs.",
              correct: false,
              explanation: "That's solvable by encoding the hash in base62. It isn't the serious flaw in this design.",
            },
            {
              id: "collision",
              text: "Two different URLs can get the same 7 characters, and nothing detects it, so one link can overwrite or block another.",
              correct: true,
              explanation: "Yes. Truncating a hash makes collisions inevitable at this scale, so you need an existence check and a retry strategy.",
            },
          ],
        },
      ],
    },
    {
      id: "redirects-and-scale",
      title: "Redirects, caching and scaling",
      estimatedMinutes: 9,
      takeaways: [
        "301 redirects can be cached by browsers (less load, fewer clicks seen); 302 sends every click to you (more load, full analytics).",
        "Redirects are read-heavy and popular links repeat, so a cache in front of the database absorbs most reads.",
        "Plan for failure: replicate the database, shard it by code as it grows, and size the database for the moment the cache is cold or down.",
      ],
      interviewRelevance:
        "After the code-generation deep dive, interviewers usually probe the read path: which redirect status, what you cache, and what happens when a link goes viral or the cache fails.",
      activities: [
        {
          id: "redirect-status",
          type: "mcq",
          prompt:
            "The marketing team wants to see how many times each short link is clicked, including repeat clicks from the same person. Which redirect status should the service return?",
          hints: [
            "One of these statuses tells the browser it may remember the redirect and skip your server next time.",
            "If the browser skips your server, can you count the click?",
          ],
          solution:
            "A 301 (Moved Permanently) lets browsers cache the redirect, so repeat clicks may never reach your servers and can't be counted. A 302 (Found, a temporary redirect) makes the browser ask every time, so every click passes through the service where you can log it. The cost is more traffic. If analytics weren't needed, 301 would be the cheaper choice.",
          options: [
            {
              id: "301",
              text: "301, because it's permanent and the link never changes.",
              correct: false,
              explanation: "The link doesn't change, but browsers may cache a 301 and stop asking you, so repeat clicks go uncounted.",
            },
            {
              id: "200",
              text: "200, returning an HTML page that links to the long URL.",
              correct: false,
              explanation: "That adds an extra page and an extra click for the user. Redirect statuses exist for exactly this job.",
            },
            {
              id: "302",
              text: "302, so every click comes back through the service and can be logged.",
              correct: true,
              explanation: "Right. You pay with more load, but you see every click. Log clicks asynchronously so redirects stay fast.",
            },
          ],
        },
        {
          id: "cache-sim",
          type: "simulation",
          simulation: "cache",
          params: { hitRatio: 0.9, cacheMs: 1, dbMs: 10, qps: 11600 },
          prompt:
            "Redirects arrive at about 11,600 per second. Set the hit ratio to 0.9, then 0.99, and watch the database load. How many reads per second reach the database at a 90% hit ratio?",
          hints: [
            "Only cache misses go to the database.",
            "At a 90% hit ratio, 10% of requests miss.",
          ],
          solution:
            "Misses = 11,600 × (1 − 0.9) = 1,160 reads per second. At 0.99 it drops to 116. Because a small set of popular links gets most clicks, high hit ratios are realistic for a URL shortener, and that is why the cache sits on the redirect path.",
          question: {
            options: [
              { id: "hundred", text: "About 116", correct: false, explanation: "That's the figure for a 99% hit ratio, where only 1% of requests miss." },
              { id: "thousand", text: "About 1,160", correct: true, explanation: "Right: 10% of 11,600 requests miss the cache and go to the database." },
              { id: "all", text: "About 11,600", correct: false, explanation: "That would mean no cache at all. Hits are served from memory and never touch the database." },
            ],
          },
        },
        {
          id: "cache-down",
          type: "short-answer",
          prompt:
            "Your cache cluster restarts and comes back empty during peak traffic. What happens to the system, and name two things you would do in the design to cope with it?",
          hints: [
            "With an empty cache, every redirect is a miss. Where do those requests go?",
            "Think about how the database is sized and replicated, and how the cache refills.",
          ],
          solution:
            "Every redirect misses, so the database suddenly receives the full 11,600 reads per second instead of about 1,160. If it was sized only for the cached load, latency climbs or it falls over. Mitigations: add read replicas and size the read path for a cold cache; replicate the cache so one node failing doesn't empty it; warm the cache with the most popular codes before taking traffic; and let only one request per code fetch from the database while others wait (request coalescing).",
          rubric: [
            "Says every request becomes a miss and the database load jumps roughly tenfold",
            "Names at least two mitigations, such as read replicas, a replicated cache, warming, or request coalescing",
            "Treats the cache as a speed and load tool, not the source of truth",
          ],
          modelAnswer:
            "With an empty cache every redirect goes to the database, so its load jumps from about 1,160 to about 11,600 reads per second and redirects slow down or fail. I'd put read replicas behind the primary and size them for a cold cache, replicate the cache so a single node restart doesn't empty it, and warm it with the most-clicked codes on start-up.",
        },
      ],
    },
  ],
  revision: {
    visual: "cache",
    recallQuestions: [
      {
        question: "Why are 7 base62 characters enough for 100 million links a day for 10 years?",
        answer: "That's about 365 billion links. 62^7 is about 3.5 trillion codes, while 62^6 is only about 57 billion.",
      },
      {
        question: "What is the main trade-off between hashing URLs and base62-encoding unique IDs?",
        answer:
          "Hashing needs no ID service but truncated hashes collide, so every write needs an existence check and retry. Encoding unique IDs never collides but needs a unique ID source and produces predictable codes.",
      },
      {
        question: "When would you choose a 302 redirect over a 301?",
        answer: "When you need to see every click, for example for analytics. A 301 may be cached by browsers, so repeat clicks skip your servers.",
      },
    ],
    summary:
      "A URL shortener has a rare write (create) and a frequent read (redirect). Estimates drive the design: about 365 billion links over 10 years means 7-character base62 codes and a sharded, replicated database of around 36 TB. Codes come from hashing with collision checks or from encoding unique IDs, and redirects are served from a cache, using 301 to save load or 302 to see every click.",
    commonMistakes: [
      "Picking a code length without deriving it from the number of links.",
      "Truncating a hash and never checking for collisions.",
      "Leaving the cache off the redirect path, or assuming the cache makes the system highly available.",
    ],
    applicationQuestion: {
      question:
        "A product manager asks for custom aliases, such as short.ly/summer-sale. How does that change the design?",
      answer:
        "Custom aliases share the same code space, so creating one needs a uniqueness check (a conditional insert that fails if the code exists). Store them in the same table so redirects work unchanged, rate-limit alias creation to stop squatting, and make sure generated codes can't clash with them, for example by reserving a prefix or a length for generated codes.",
    },
  },
  sources: [{ title: "system-design-notes: URL Shortener", url: SOURCE }],
  status: "draft",
};
