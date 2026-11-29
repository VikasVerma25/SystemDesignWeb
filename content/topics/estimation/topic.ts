import type { TopicInput } from "../../schema";

export const estimation: TopicInput = {
  id: "estimation",
  title: "Back-of-the-envelope estimation",
  stage: 1,
  summary:
    "Turn users into requests per second, storage and bandwidth with round numbers and stated assumptions, then use the results to choose a design.",
  level: "beginner",
  prerequisites: ["latency-availability"],
  objectives: [
    "Use byte units, powers of two and the 10^5-seconds-a-day shortcut fluently",
    "Estimate average and peak QPS from daily active users",
    "Estimate storage and bandwidth, keeping bits and bytes straight",
    "Sanity-check estimates and use them to make design decisions",
  ],
  glossary: ["back-of-the-envelope", "order-of-magnitude", "qps", "dau", "peak-factor", "throughput", "cdn"],
  units: [
    {
      id: "numbers-you-need",
      title: "The numbers you need",
      estimatedMinutes: 8,
      takeaways: [
        "Each byte unit is about 1,000 times the last: KB, MB, GB, TB, PB (2^10, 2^20, 2^30, 2^40, 2^50).",
        "A day is about 10^5 seconds, so average QPS ≈ DAU × requests per user ÷ 100,000; multiply by a stated peak factor.",
        "Networks are quoted in bits per second, storage in bytes: divide bits by 8 (1 Gbps ≈ 125 MB/s).",
      ],
      interviewRelevance:
        "Estimation is an explicit step in most system design interviews. Fluency with units and round numbers lets you do it in two minutes, aloud, without losing the thread.",
      activities: [
        {
          id: "unit-match",
          type: "match",
          prompt: "Match each power of two to its rough decimal size and unit.",
          hints: [
            "2^10 = 1,024, which is about a thousand.",
            "Every extra 10 in the exponent multiplies by about 1,000.",
          ],
          solution:
            "2^10 ≈ a thousand (KB), 2^20 ≈ a million (MB), 2^30 ≈ a billion (GB), 2^40 ≈ a trillion (TB). Each step of 10 in the exponent is another factor of about 1,000.",
          pairs: [
            { left: "2^10", right: "About a thousand: kilobyte (KB)" },
            { left: "2^20", right: "About a million: megabyte (MB)" },
            { left: "2^30", right: "About a billion: gigabyte (GB)" },
            { left: "2^40", right: "About a trillion: terabyte (TB)" },
          ],
        },
        {
          id: "qps-estimate",
          type: "estimate",
          prompt: "A social app has 50 million daily active users, each making about 20 requests a day. Estimate the average requests per second.",
          answer: 10000,
          unit: "requests per second",
          tolerance: 0.3,
          assumptions: [
            "50 million DAU, each making 20 requests per day.",
            "Requests are averaged over the whole day (no peak factor yet).",
            "A day is about 10^5 seconds (86,400 exactly).",
          ],
          hints: [
            "First find the total requests per day.",
            "Then divide by about 100,000 seconds: knock off five zeros.",
          ],
          solution:
            "50,000,000 × 20 = 1,000,000,000 requests a day (10^9). Divide by 10^5 seconds: 10^4 = 10,000 requests per second on average. The exact figure with 86,400 seconds is about 11,600, close enough. At a peak factor of 3, you'd plan for about 30,000 QPS.",
        },
        {
          id: "bits-bytes",
          type: "mcq",
          prompt: "Roughly how long does it take to download a 1 GB file over a 100 Mbps connection, ignoring overheads?",
          hints: [
            "The file is in bytes; the connection speed is in bits per second.",
            "100 Mbps ÷ 8 = 12.5 megabytes per second.",
          ],
          solution:
            "100 megabits per second ÷ 8 = 12.5 megabytes per second. 1 GB is about 1,000 MB, and 1,000 ÷ 12.5 = 80 seconds. Forgetting the factor of 8 gives 10 seconds, which is 8 times too fast.",
          options: [
            { id: "10s", text: "About 10 seconds", correct: false, explanation: "That treats 100 Mbps as 100 megabytes per second. It's megabits, so divide by 8." },
            { id: "1s", text: "About 1 second", correct: false, explanation: "That would need roughly 1 GB per second, which is 8 Gbps, eighty times faster than this link." },
            { id: "80s", text: "About 80 seconds", correct: true, explanation: "Correct: 12.5 MB/s, and 1,000 MB ÷ 12.5 MB/s = 80 s." },
            { id: "800s", text: "About 800 seconds", correct: false, explanation: "That's ten times too slow; check the division: 1,000 ÷ 12.5 = 80." },
          ],
        },
      ],
    },
    {
      id: "estimating-a-system",
      title: "Estimating a real system",
      estimatedMinutes: 9,
      takeaways: [
        "Storage = items per day × size × retention (× copies); bandwidth = requests per second × response size.",
        "Sanity-check results per user and per server, and recheck units when a number looks absurd.",
        "Use estimates to decide: object storage versus database, whether a CDN is needed, whether data fits in memory or needs sharding.",
      ],
      interviewRelevance:
        "Interviewers care less about the arithmetic than about what you conclude from it. Linking each number to a design decision is what earns credit.",
      activities: [
        {
          id: "storage-estimate",
          type: "estimate",
          prompt:
            "A text-posting service has 20 million DAU. Each user writes 2 posts a day, and a post with its metadata takes about 1 KB. Posts are kept for 3 years. Estimate the total storage, before replication.",
          answer: 44,
          unit: "TB",
          tolerance: 0.25,
          assumptions: [
            "20 million DAU, 2 posts per user per day.",
            "1 KB per post, including metadata.",
            "3 years of retention at 365 days a year; no replication or compression.",
          ],
          hints: [
            "Posts per day × size gives storage per day. Then multiply by days kept.",
            "40 million posts × 1 KB = 40 GB per day.",
          ],
          solution:
            "20 million × 2 = 40 million posts a day. 40 million × 1 KB = 40 GB a day. × 365 ≈ 14.6 TB a year. × 3 years ≈ 44 TB. With 3 replicas, raw disk would be about 130 TB. Rounding a year to 400 days gives 48 TB, still well within range.",
        },
        {
          id: "average-flaw",
          type: "spot-the-flaw",
          scenario:
            "A candidate says: '50 million DAU × 20 requests = 1 billion requests a day. Divided by 10^5 seconds, that's 10,000 QPS. Each server handles 2,000 QPS, so we need exactly 5 servers.'",
          prompt: "What's the main flaw in this sizing?",
          hints: [
            "Is traffic spread evenly across all 24 hours?",
            "What happens to these 5 servers in the evening rush, or when one fails?",
          ],
          solution:
            "The arithmetic is fine, but 10,000 is the daily average. Traffic peaks, often at 2 to 3 times the average for consumer apps, so 5 servers would be overloaded every evening. Size for peak (say 30,000 QPS → 15 servers) and add spare capacity for failures (16 or more).",
          options: [
            {
              id: "rounding",
              text: "Using 10^5 instead of 86,400 seconds makes the answer badly wrong.",
              correct: false,
              explanation: "The rounding changes the result by about 14%, which is fine for an estimate.",
            },
            {
              id: "average",
              text: "It sizes for the average, ignoring peak traffic and spare capacity for failures.",
              correct: true,
              explanation: "Right: servers must handle the peak, and losing one shouldn't overload the rest.",
            },
            {
              id: "requests",
              text: "20 requests per user per day is impossible to know, so no estimate should be made.",
              correct: false,
              explanation: "It's an assumption; stating it and moving on is exactly the right approach.",
            },
            {
              id: "multiply",
              text: "50 million × 20 is 100 million, not 1 billion.",
              correct: false,
              explanation: "5 × 10^7 × 2 × 10^1 = 10 × 10^8 = 10^9, which is 1 billion. The multiplication is correct.",
            },
          ],
        },
        {
          id: "fits-in-memory",
          type: "mcq",
          prompt:
            "You want to cache every user's profile. There are 100 million users and a profile is about 2 KB. Your cache servers have 256 GB of memory each. What's the best conclusion?",
          hints: [
            "Multiply users by size, and keep track of the unit: 10^8 × 2 KB.",
            "2 × 10^8 KB = 2 × 10^11 bytes. How many GB is that?",
          ],
          solution:
            "100,000,000 × 2 KB = 200,000,000 KB = 200 GB. It technically fits in one 256 GB server, but with little room for growth or overhead, and one server is a single point of failure. A small cluster of 2 or 3 cache nodes (or caching only active users) is the practical choice.",
          options: [
            {
              id: "200mb",
              text: "About 200 MB: trivial, any server can hold it.",
              correct: false,
              explanation: "That's a unit slip: 10^8 × 2 KB is 2 × 10^8 KB, which is 200 GB, not 200 MB.",
            },
            {
              id: "200gb",
              text: "About 200 GB: it fits on one server but tightly, so plan a few cache nodes for headroom and redundancy.",
              correct: true,
              explanation: "Correct: the size is right, and the conclusion accounts for growth and failure.",
            },
            {
              id: "200tb",
              text: "About 200 TB: it needs hundreds of cache servers.",
              correct: false,
              explanation: "That's 1,000 times too big. 200 million KB is 200 GB.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      { question: "About how many seconds are in a day, for estimates?", answer: "About 10^5 (100,000); exactly 86,400." },
      {
        question: "How do you estimate storage for a system?",
        answer: "Items per day × size per item × days retained, then multiply by the number of copies if data is replicated.",
      },
      { question: "How many MB per second is a 1 Gbps link?", answer: "About 125 MB/s, because 1 byte = 8 bits." },
    ],
    summary:
      "Estimates use round numbers and stated assumptions to find the order of magnitude. QPS = daily requests ÷ 10^5, times a peak factor; storage = items × size × retention; bandwidth = QPS × size, minding bits versus bytes. Sanity-check the results, then use them to decide what the design needs.",
    commonMistakes: [
      "Sizing for average traffic instead of peak.",
      "Mixing up bits and bytes, or kilo and mega, which makes answers 8 or 1,000 times wrong.",
      "Doing precise arithmetic for ten minutes and never saying what the numbers mean for the design.",
    ],
    applicationQuestion: {
      question:
        "A messaging app has 100 million DAU, each sending 40 messages a day of about 100 bytes. Roughly what's the average write QPS and the storage per year, and what does that suggest?",
      answer:
        "100 million × 40 = 4 billion messages a day ÷ 10^5 ≈ 40,000 writes per second on average (more at peak). Storage: 4 × 10^9 × 100 bytes = 400 GB a day, about 150 TB a year. That write rate and volume suggest a horizontally scalable, sharded store designed for heavy writes, not a single relational database.",
    },
  },
  sources: [
    {
      title: "system-design-notes: Back of the Envelope Estimation",
      url: "https://github.com/liquidslr/system-design-notes/tree/main/02.%20Back%20Of%20the%20Envelope%20Estimation",
    },
  ],
  status: "draft",
};
