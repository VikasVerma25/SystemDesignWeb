import type { TopicInput } from "../../schema";

const RL_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/04.%20Rate%20Limiter";

export const rateLimiter: TopicInput = {
  id: "rate-limiter",
  title: "Rate limiter",
  stage: 2,
  summary:
    "Cap how many requests a client can make: why it matters, where it lives, the main algorithms, and how to make it work across many servers.",
  level: "intermediate",
  prerequisites: ["client-server"],
  objectives: [
    "Explain why APIs are rate limited and where the limiter should sit",
    "Simulate a token bucket and reason about capacity and refill rate",
    "Compare token bucket, leaking bucket, fixed window and sliding window algorithms",
    "Design a distributed rate limiter and handle race conditions and failures",
  ],
  glossary: ["rate-limiter", "token-bucket", "http-429", "api-gateway", "middleware", "ddos", "redis", "race-condition", "atomic-operation", "throughput"],
  units: [
    {
      id: "why-rate-limit",
      title: "Why rate limit, and where?",
      estimatedMinutes: 7,
      takeaways: [
        "Rate limiting protects availability, controls cost, and keeps usage fair between clients.",
        "Enforce limits on the server side, in the app, middleware, or an API gateway. Client-side limits can be bypassed.",
        "Rejected requests get HTTP 429, ideally with headers telling the client when to retry.",
      ],
      interviewRelevance:
        "'Design a rate limiter' is a classic standalone question, and rate limiting comes up as a component in almost every API design.",
      activities: [
        {
          id: "where-to-limit",
          type: "mcq",
          prompt: "Your public API is being hammered by a script. Where should the rate limit be enforced?",
          hints: [
            "Who controls the code that runs on the client?",
            "A limit only works if the person sending requests can't switch it off.",
          ],
          solution:
            "Enforce limits where you control the code: on the server side, for example in middleware or an API gateway in front of your services. Client-side limits are useful courtesy but trivial to bypass, since an attacker simply doesn't run your client.",
          options: [
            {
              id: "client",
              text: "In the mobile and web apps, so they never send too many requests.",
              correct: false,
              explanation: "A script doesn't use your app, so client-side limits don't stop it. They can be bypassed or modified.",
            },
            {
              id: "server",
              text: "On the server side, e.g. in an API gateway or middleware in front of the API.",
              correct: true,
              explanation: "Yes. You control this code, so every request has to pass through it.",
            },
            {
              id: "db",
              text: "In the database, by limiting connections.",
              correct: false,
              explanation:
                "That would protect the database somewhat, but the bad traffic still consumes app servers, and every user (not just the abuser) would be affected.",
            },
          ],
        },
        {
          id: "why-multi",
          type: "multi-select",
          prompt: "Which of these are good reasons to rate limit an API? Select all that apply.",
          hints: [
            "Think about availability, money, and fairness.",
            "One option describes something rate limiting cannot do: making individual requests faster.",
          ],
          solution:
            "Rate limiting prevents resource starvation (including DoS attempts), controls cost (especially with paid third-party APIs), and stops one client from crowding out the others. It doesn't make each request faster; it decides which requests get served.",
          options: [
            { id: "dos", text: "Stop one client from overwhelming the servers", correct: true, explanation: "The core purpose: protect availability for everyone else." },
            { id: "cost", text: "Control costs, e.g. calls to a paid third-party API", correct: true, explanation: "Capping calls caps the bill." },
            { id: "fair", text: "Share capacity fairly between customers", correct: true, explanation: "Per-client limits stop one noisy neighbour from taking everything." },
            {
              id: "faster",
              text: "Make each individual request process faster",
              correct: false,
              explanation: "A rate limiter adds a small check to each request. It protects capacity but doesn't speed up the work itself.",
            },
          ],
        },
      ],
    },
    {
      id: "token-bucket",
      title: "The token bucket",
      estimatedMinutes: 9,
      takeaways: [
        "A token bucket has two settings: capacity (the largest burst allowed) and refill rate (the sustained rate allowed).",
        "Over a long period, accepted requests ≈ initial capacity + refill rate × time.",
        "It's simple, uses very little memory per client, and allows short bursts, which suits most APIs.",
      ],
      interviewRelevance:
        "Token bucket is the algorithm interviewers most expect you to explain clearly, including how its two parameters shape behaviour.",
      activities: [
        {
          id: "bucket-sim",
          type: "simulation",
          simulation: "token-bucket",
          params: { capacity: 10, refillPerSec: 2, requestsPerSec: 4 },
          prompt:
            "Set capacity to 10 and refill to 2 tokens/s, then press 'Burst of 10' twice in quick succession. Roughly how many of the 20 requests are accepted?",
          hints: [
            "The bucket starts full. How many tokens are in it?",
            "Two quick bursts barely give the bucket time to refill. Each request needs a whole token.",
          ],
          solution:
            "The full bucket holds 10 tokens, so the first burst is fully accepted and empties it. If the simulation is paused, no time passes between clicks, so the whole second burst is rejected (exactly 10 accepted). If it's playing, a token or two may drip in between clicks (10 to 12). Capacity sets the burst size, and refill rate sets how quickly you recover.",
          question: {
            options: [
              { id: "about-10", text: "About 10 to 12", correct: true, explanation: "Right: the first burst drains the bucket, and only a token or two refill before the second." },
              { id: "20", text: "All 20", correct: false, explanation: "The bucket only holds 10 tokens, and refilling at 2/s can't supply 10 more in a moment." },
              { id: "2", text: "About 2", correct: false, explanation: "The bucket starts full, so the first burst of 10 is accepted." },
            ],
          },
        },
        {
          id: "steady-estimate",
          type: "estimate",
          prompt:
            "A client sends a steady 5 requests per second for one minute to a bucket with capacity 10 and refill rate 2 tokens/s. About how many requests are accepted?",
          answer: 130,
          unit: "requests",
          tolerance: 0.15,
          assumptions: ["The bucket starts full (10 tokens).", "Requests arrive evenly, 5 per second, for 60 seconds (300 requests).", "Each accepted request uses one token."],
          hints: [
            "The client sends faster than the bucket refills, so the bucket empties quickly. After that, what limits acceptance?",
            "Accepted ≈ the starting tokens + the tokens refilled over 60 seconds.",
          ],
          solution:
            "The initial 10 tokens are used within a few seconds. After that, only refilled tokens can be spent: 2/s × 60 s = 120. Total ≈ 10 + 120 = 130 accepted, and the other ~170 get 429s. The long-run rate equals the refill rate; capacity only adds a one-off burst.",
        },
      ],
    },
    {
      id: "algorithms",
      title: "Other algorithms and their trade-offs",
      estimatedMinutes: 9,
      takeaways: [
        "Leaking bucket smooths output to a fixed rate using a queue; bursts wait or get dropped.",
        "Fixed window counters are simple but can let through up to 2× the limit around a window boundary.",
        "Sliding window log is exact but stores every timestamp; sliding window counter approximates it cheaply.",
      ],
      interviewRelevance:
        "Interviewers usually ask you to compare at least two algorithms and choose one for the stated requirements, not just name them.",
      activities: [
        {
          id: "fixed-window-flaw",
          type: "spot-the-flaw",
          prompt: "What goes wrong with this limiter?",
          scenario:
            "Limit: 100 requests per minute, using a fixed window counter that resets at the start of every minute. A client sends 100 requests at 12:00:59 and another 100 at 12:01:00.",
          hints: [
            "Each request falls in some window. Which windows do these two batches fall into?",
            "Look at any 60-second span that contains both batches.",
          ],
          solution:
            "The first batch counts against the 12:00 window and the second against the 12:01 window, so both are fully allowed. That's 200 requests in about one second, double the intended rate. Sliding windows fix this by always looking at the last 60 seconds.",
          options: [
            {
              id: "edge",
              text: "It allows 200 requests in about one second, because they straddle a window boundary.",
              correct: true,
              explanation: "Exactly: each window sees only 100, but the real rate around the boundary is 2× the limit.",
            },
            {
              id: "reject-all",
              text: "It rejects all of the second batch.",
              correct: false,
              explanation: "The counter resets at 12:01:00, so the second batch starts a fresh window and is allowed.",
            },
            {
              id: "memory",
              text: "It uses too much memory per client.",
              correct: false,
              explanation: "Fixed windows are very memory-efficient: one counter per client per window.",
            },
          ],
        },
        {
          id: "algo-match",
          type: "match",
          prompt: "Match each algorithm to its defining property.",
          hints: [
            "One of them keeps every timestamp. One processes a queue at a constant speed.",
            "The one with an 'edge' problem resets a counter at fixed times.",
          ],
          solution:
            "Token bucket: bursts up to capacity, then the refill rate. Leaking bucket: a queue drained at a fixed rate. Fixed window: one counter per interval, with spikes at the edges. Sliding window log: exact, but stores every timestamp. Sliding window counter: weighted estimate from the current and previous windows.",
          pairs: [
            { left: "Token bucket", right: "Allows bursts up to capacity, then the refill rate" },
            { left: "Leaking bucket", right: "Queues requests and processes them at a fixed rate" },
            { left: "Fixed window counter", right: "One counter per time interval; spikes at window edges" },
            { left: "Sliding window log", right: "Exact, but stores a timestamp for every request" },
            { left: "Sliding window counter", right: "Estimates using a weighted previous-window count" },
          ],
        },
      ],
    },
    {
      id: "distributed",
      title: "Rate limiting across many servers",
      estimatedMinutes: 10,
      takeaways: [
        "With many servers, counters must live in a shared fast store (such as Redis), not each server's memory.",
        "Read-then-write counter updates race; use atomic operations (INCR, or a script that runs as one step).",
        "Decide upfront whether the limiter fails open (allow traffic) or fails closed (reject) when its store is down.",
      ],
      interviewRelevance:
        "The deep-dive part of a rate-limiter interview is almost always distribution: shared state, race conditions, latency and failure behaviour.",
      activities: [
        {
          id: "race",
          type: "predict-reveal",
          prompt:
            "Limit: 5 requests. A client's counter in Redis is 4. Two servers receive a request from that client at the same moment. Each server does: read counter, check it's below 5, write counter + 1. What happens?",
          hints: [
            "Both servers read before either writes.",
            "What value does each one read, and what does each one write?",
          ],
          solution:
            "Both read 4, both see 4 < 5, both allow the request, and both write 5. Six requests got through a limit of five, and the counter says 5. The fix is an atomic increment: INCR returns the new value in one step, so one server sees 5 (allow) and the other sees 6 (reject).",
          options: [
            { id: "both", text: "Both requests are allowed: 6 requests pass a limit of 5.", correct: true, explanation: "Yes: a classic race condition, since both read 4 before either wrote." },
            { id: "one", text: "One is allowed and one is rejected.", correct: false, explanation: "That's the correct behaviour, but read-check-write doesn't guarantee it. Both can read 4." },
            { id: "none", text: "Both are rejected.", correct: false, explanation: "Each server sees 4, which is under the limit, so neither rejects." },
          ],
          reveal:
            "Both servers read 4 and allow the request, so 6 get through. Use an atomic operation instead: INCR increments and returns the new value in one indivisible step, or run the whole check-and-update as a single Lua script in Redis.",
        },
        {
          id: "fail-open",
          type: "short-answer",
          prompt:
            "Your rate limiter's Redis cluster goes down. Should the limiter fail open (let all traffic through) or fail closed (reject everything)? Explain the trade-off and give an example where you'd choose each.",
          hints: [
            "What's worse for this API: some abuse getting through, or every legitimate user being blocked?",
            "Think of a public read API versus an expensive operation like sending SMS or a login endpoint.",
          ],
          solution:
            "There's no universal answer. Failing open keeps the product available but removes protection; failing closed protects backends and costs but causes an outage for everyone. Choose per endpoint, based on which risk is worse, and add local in-memory limits as a fallback.",
          rubric: [
            "Defines both options correctly",
            "States the trade-off: availability versus protection",
            "Gives a concrete example for failing open (e.g. a general read API)",
            "Gives a concrete example for failing closed (e.g. SMS sending, payments, login attempts)",
            "Mentions a mitigation, such as a local per-server limit, alerts, or a replicated store",
          ],
          modelAnswer:
            "Failing open means requests are allowed when the limiter can't check its counters. The product stays up, but abuse and cost spikes go unchecked. Failing closed means rejecting requests, which protects backends and budgets but turns a limiter outage into a full outage. I'd fail open for a general read API, where availability matters most and backends have headroom, and fail closed for endpoints where abuse is expensive or dangerous, such as sending SMS or login attempts (to resist brute force). Either way I'd add a coarse per-server in-memory limit as a fallback, alert on the store being unavailable, and run Redis replicated so this is rare.",
        },
      ],
    },
  ],
  revision: {
    visual: "token-bucket",
    recallQuestions: [
      {
        question: "What are the two parameters of a token bucket, and what does each control?",
        answer: "Capacity sets the largest burst allowed. Refill rate sets the sustained rate allowed over time.",
      },
      {
        question: "What's the weakness of a fixed window counter?",
        answer: "A burst straddling a window boundary can let through up to twice the limit within one window-length of time.",
      },
      {
        question: "Why do distributed rate limiters need atomic operations?",
        answer: "With read-check-write, two servers can read the same count and both allow requests, exceeding the limit. Atomic increments (or a single script) prevent this.",
      },
    ],
    summary:
      "Rate limiters cap requests per client to protect availability, cost and fairness. Enforce them server-side (middleware or API gateway) and return 429 with retry hints. Token bucket allows bursts up to capacity and sustains the refill rate; fixed windows leak at the edges; sliding windows trade memory for accuracy. Across many servers, keep counters in a shared store like Redis, update them atomically, and choose fail-open or fail-closed deliberately.",
    commonMistakes: [
      "Enforcing limits only in the client app.",
      "Using read-then-write counter updates across multiple servers.",
      "Forgetting to tell clients they were limited (429 plus a Retry-After header).",
      "Not deciding what happens when the limiter's store is unavailable.",
    ],
    applicationQuestion: {
      question:
        "A partner may make 1,000 requests per hour, and bursts of up to 50 at once are fine. Which algorithm and parameters would you pick?",
      answer:
        "A token bucket with capacity 50 (the allowed burst) and a refill rate of 1,000 per hour (about 0.28 tokens per second). It allows short bursts while holding the long-run rate to the hourly limit.",
    },
  },
  sources: [{ title: "system-design-notes: Rate Limiter", url: RL_SOURCE }],
  status: "reviewed",
};
