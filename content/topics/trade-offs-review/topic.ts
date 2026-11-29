import type { TopicInput } from "../../schema";

export const tradeOffsReview: TopicInput = {
  id: "trade-offs-review",
  title: "Trade-offs and failure review",
  stage: 6,
  summary:
    "A revision tour of the trade-offs that come up in almost every design, and the failure scenarios you should raise before the interviewer asks.",
  level: "advanced",
  prerequisites: ["consistency", "caching"],
  objectives: [
    "State each classic trade-off as 'A gives X at the cost of Y; choose A when Z'",
    "Pick a side of a trade-off from the requirements, and say what would change your mind",
    "Walk through the standard failure scenarios and the usual mitigation for each",
    "Use a short failure checklist to stress-test any design in the last minutes of an interview",
  ],
  glossary: [
    "trade-off",
    "relational-database",
    "nosql",
    "normalization",
    "denormalization",
    "fan-out",
    "vertical-scaling",
    "horizontal-scaling",
    "latency",
    "throughput",
    "replication",
    "failover",
    "cache-stampede",
    "circuit-breaker",
    "exponential-backoff",
    "single-point-of-failure",
  ],
  units: [
    {
      id: "classic-trade-offs",
      title: "The classic trade-offs",
      estimatedMinutes: 9,
      takeaways: [
        "Frame every trade-off the same way: option A gives X at the cost of Y; choose A when Z.",
        "The requirements decide the side: correctness-critical data leans towards SQL and strong consistency, feeds and counters lean towards eventual consistency and denormalisation.",
        "Hybrids are normal: fan-out on write for most users and on read for celebrities, or 302 redirects only where analytics matter.",
      ],
      interviewRelevance:
        "Interviewers score trade-offs directly. Naming both sides and tying your choice to a stated requirement is what separates a senior answer from a list of technologies.",
      activities: [
        {
          id: "redirect-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this choice?",
          scenario:
            "A URL shortener's product team wants an accurate click count for every short link, shown on a dashboard. To make redirects as fast as possible, the design returns HTTP 301 (Moved Permanently) for every short link.",
          hints: [
            "Think about what a browser is allowed to do with a 'permanent' redirect.",
            "If the browser remembers the destination, does the second click reach your server at all?",
          ],
          solution:
            "A 301 tells browsers the move is permanent, so they may cache it and skip the shortener on later clicks. Those clicks never reach your servers, so the dashboard undercounts. A 302 (Found, a temporary redirect) makes every click come back through the service: slightly more load and latency, but accurate counts. Choose 301 when you care about speed and server load more than analytics; choose 302 when every click must be counted.",
          options: [
            {
              id: "too-slow",
              text: "301 is slower than 302, so redirects will feel sluggish.",
              correct: false,
              explanation: "It's the opposite: 301 can be faster for repeat visits, because the browser may skip the shortener entirely.",
            },
            {
              id: "cached",
              text: "Browsers may cache a 301, so repeat clicks skip the server and the click counts come out too low.",
              correct: true,
              explanation: "Yes. The speed of 301 comes precisely from clicks not reaching you, which is incompatible with counting them. Use 302 here.",
            },
            {
              id: "seo",
              text: "301 redirects can't carry the destination URL, so some links will break.",
              correct: false,
              explanation: "Both 301 and 302 carry the destination in the Location header. Neither breaks links.",
            },
          ],
        },
        {
          id: "celebrity-fan-out",
          type: "predict-reveal",
          prompt:
            "A social app uses fan-out on write: when someone posts, a worker inserts the post into every follower's precomputed feed. The workers can do about 50,000 feed inserts per second in total. A celebrity with 30 million followers posts. What happens?",
          hints: [
            "How many inserts does this single post create?",
            "Divide that by the insert rate. What does that mean for the last follower in line, and for everyone else's posts?",
          ],
          solution:
            "One post means 30,000,000 inserts. At 50,000 per second that's 30,000,000 ÷ 50,000 = 600 seconds, about 10 minutes of the workers' full capacity. The last followers see the post minutes late, and ordinary users' posts queue behind it. The common fix is a hybrid: fan out on write for normal accounts, but for accounts above a follower threshold, skip the fan-out and merge their recent posts into feeds at read time (fan-out on read).",
          options: [
            {
              id: "instant",
              text: "Followers see it within a second, because writes are spread across workers.",
              correct: false,
              explanation: "The spread is already counted in the 50,000 per second total. 30 million inserts still take minutes.",
            },
            {
              id: "rejected",
              text: "The post is rejected, because the database can't accept that many writes.",
              correct: false,
              explanation: "Nothing rejects it; the work just queues. The problem is delay and a backlog, not an error.",
            },
            {
              id: "backlog",
              text: "Delivery takes about 10 minutes, and other users' posts are delayed behind it.",
              correct: true,
              explanation: "Right: 30,000,000 ÷ 50,000 = 600 seconds. The fan-out cost grows with follower count, which is why celebrities are handled differently.",
            },
          ],
          reveal:
            "The post creates 30 million inserts, which take about 600 seconds (10 minutes) at 50,000 per second, and everyone else's posts queue behind them. Fan-out on write makes reads cheap but makes writes cost as much as the follower count. Hybrid designs fan out on write for most users and pull celebrity posts in at read time.",
        },
        {
          id: "wallet-flaw",
          type: "spot-the-flaw",
          prompt: "What's the most serious problem with this design?",
          scenario:
            "A digital wallet stores balances in a database replicated across two regions. To keep latency low, each region accepts withdrawals locally and syncs the new balance to the other region a second or so later (eventual consistency). A user with a balance of £100 withdraws £100 in each region at the same moment.",
          hints: [
            "What does each region believe the balance is when the withdrawal arrives?",
            "Which matters more for money: a few extra milliseconds, or never spending the same pound twice?",
          ],
          solution:
            "Both regions see £100, both approve, and the user has withdrawn £200 from a £100 balance. During that sync gap (or a network partition between regions), eventual consistency lets conflicting writes both succeed. For balances, choose strong consistency: route each account's writes to one primary, or use a transaction that both regions must agree on. You accept higher latency and, during a partition, rejecting some requests (the C side of CAP) in return for correctness.",
          options: [
            {
              id: "double-spend",
              text: "Both withdrawals can succeed, so the user spends £200 from a £100 balance.",
              correct: true,
              explanation: "Yes. Money needs strong consistency: one authoritative place decides each account's balance, even if that costs latency.",
            },
            {
              id: "latency",
              text: "Withdrawals will be too slow because of the cross-region sync.",
              correct: false,
              explanation: "The sync happens after the local write, so withdrawals are fast. Speed is what was bought; correctness is what was lost.",
            },
            {
              id: "storage",
              text: "Storing balances in two regions doubles the storage cost.",
              correct: false,
              explanation: "True but minor. Replication for durability is normal; the real issue is that both copies accept writes independently.",
            },
          ],
        },
      ],
    },
    {
      id: "failure-scenarios",
      title: "Failure scenarios to always discuss",
      estimatedMinutes: 10,
      takeaways: [
        "For each component ask: what happens when it dies, when it's slow, and when it's overloaded?",
        "Slow is often worse than dead: use timeouts, retries with exponential backoff and jitter, and circuit breakers.",
        "Losing a cache or a database primary shifts load and risk elsewhere: plan for stampedes, failover time and replication lag.",
      ],
      interviewRelevance:
        "Failure handling is one of the six rubric dimensions. Raising the obvious failures yourself, with a mitigation for each, is an easy way to show depth in the last ten minutes.",
      activities: [
        {
          id: "cache-dies",
          type: "predict-reveal",
          prompt:
            "A product page service handles 20,000 reads per second with a 95% cache hit ratio. The database comfortably handles 1,000 queries per second and starts timing out above about 3,000. The cache cluster restarts and comes back empty. What happens in the first minute?",
          hints: [
            "How many reads per second reach the database normally, and how many with an empty cache?",
            "Compare that number with 3,000. And what do clients do when requests time out?",
          ],
          solution:
            "Normally only misses reach the database: 5% of 20,000 = 1,000 per second. With an empty cache every read misses, so the database gets up to 20,000 per second, about 6.7 times its limit. Queries time out, so the cache can't refill, and client retries add even more load. Mitigations: let only one request per key fetch from the database while others wait (request coalescing), cap database concurrency, serve slightly stale data, warm the cache before taking traffic, and replicate the cache so one restart doesn't empty it.",
          options: [
            {
              id: "small-blip",
              text: "A small blip: the cache refills within a second and everything recovers.",
              correct: false,
              explanation: "The cache only refills from successful database reads. If the database is overloaded, those reads fail and recovery stalls.",
            },
            {
              id: "stampede",
              text: "The database receives up to 20× its normal load, times out, and the cache struggles to refill.",
              correct: true,
              explanation: "Right: 1,000 per second becomes up to 20,000 per second, well past the 3,000 limit. This is a cache stampede.",
            },
            {
              id: "errors-only",
              text: "Users see errors, but the database itself is unaffected because the cache failed, not the database.",
              correct: false,
              explanation: "The cache was shielding the database. When it disappears, all of that load lands on the database.",
            },
          ],
          reveal:
            "Database load jumps from 1,000 to as much as 20,000 queries per second, far past its 3,000 limit. Timeouts stop the cache refilling and retries make it worse: a stampede. Coalesce requests per key, limit database concurrency, serve stale data, warm the cache, and replicate it.",
        },
        {
          id: "retry-flaw",
          type: "spot-the-flaw",
          prompt: "The payment provider has become slow (responses take 20 seconds instead of 200 ms). What in this design makes things worse?",
          scenario:
            "The checkout service calls an external payment provider. Each call has a 30-second timeout. If a call fails or times out, the service immediately retries, up to 3 more times. Every checkout server has a pool of 200 threads that handle requests.",
          hints: [
            "What are the 200 threads doing while they wait up to 30 seconds?",
            "Retrying straight away against a struggling service: does that help it recover?",
          ],
          solution:
            "With a 30-second timeout, each thread waits about 20 seconds per call, so the pool fills up and even requests that don't need payments start queueing: the slow provider takes checkout down with it. Immediate retries multiply the load on the provider by up to 4 times, just when it's struggling. Fixes: a timeout close to normal latency (say 1 to 2 seconds), retries with exponential backoff and jitter, a circuit breaker that stops calling for a while after repeated failures, and an idempotency key so a retried payment is never charged twice.",
          options: [
            {
              id: "too-few-retries",
              text: "Three retries isn't enough; it should retry until the call succeeds.",
              correct: false,
              explanation: "Unlimited retries would pile even more load on a struggling provider and tie up threads indefinitely.",
            },
            {
              id: "threads",
              text: "200 threads is too many; fewer threads would protect the provider.",
              correct: false,
              explanation: "Fewer threads would fill up even sooner. The thread count isn't the cause; long waits and instant retries are.",
            },
            {
              id: "timeouts-retries",
              text: "The long timeout ties up every thread, and immediate retries multiply load on the provider.",
              correct: true,
              explanation: "Yes. Use short timeouts, exponential backoff with jitter, and a circuit breaker so a slow dependency fails fast.",
            },
          ],
        },
        {
          id: "primary-fails",
          type: "short-answer",
          prompt:
            "An online store uses one primary database for writes and two read replicas that copy from it asynchronously. The primary's machine dies. Walk through what happens and what your design does about it.",
          hints: [
            "Something has to notice, something has to be promoted, and clients have to find the new primary.",
            "Asynchronous replication means the replicas may be a little behind. What happens to the writes they never received?",
          ],
          solution:
            "Cover detection, promotion, rerouting, data loss from replication lag, and the risk of two primaries. Then say what the user experiences and how you'd reduce it.",
          rubric: [
            "Detection: health checks or heartbeats notice the primary is gone",
            "Failover: a replica is promoted to primary (automatically or by an operator), and clients are pointed to it",
            "Replication lag: writes the replicas hadn't received yet may be lost; mentions synchronous or semi-synchronous replication as the trade-off",
            "Avoids two primaries (split brain), e.g. by fencing off the old primary if it comes back",
            "User impact: writes fail or retry for seconds to a minute; reads can continue from replicas",
          ],
          modelAnswer:
            "Health checks miss several heartbeats from the primary, so the failover system (or an on-call engineer) promotes the most up-to-date replica to primary and updates the address the application uses for writes. During this window, typically tens of seconds, writes fail and the application retries them with backoff, while reads continue from the remaining replica. Because replication is asynchronous, any writes the primary accepted but hadn't yet sent are lost; if that's unacceptable for orders, I'd use synchronous or semi-synchronous replication so at least one replica confirms each write, at the cost of slower writes (semi-synchronous can fall back to asynchronous if the replica is slow to confirm, so check that setting). When the old primary comes back it must not accept writes, so it is fenced off and rejoins as a replica, which avoids split brain. Finally I'd add a new replica to restore redundancy, and alert on replication lag so we know how much we stand to lose.",
        },
      ],
    },
  ],
  revision: {
    visual: "cache",
    recallQuestions: [
      {
        question: "During a network partition, what does choosing consistency over availability mean in practice?",
        answer:
          "Some requests are rejected or wait rather than being answered with possibly stale or conflicting data. Choosing availability means always answering, accepting stale reads or conflicts to resolve later.",
      },
      {
        question: "When would you choose 302 over 301 for a URL shortener?",
        answer:
          "When you need every click to reach your servers, for example for analytics. Browsers may cache a 301 and skip the server on later clicks.",
      },
      {
        question: "Name three defences against a slow downstream dependency.",
        answer:
          "Short timeouts, retries with exponential backoff and jitter (only for safe or idempotent calls), and a circuit breaker that fails fast with a fallback.",
      },
    ],
    summary:
      "Every major design choice trades one property for another, so state it as 'A gives X at the cost of Y; choose A when Z' and tie the choice to a requirement. For failures, ask what happens when each component dies, slows down or overloads: cache loss causes stampedes, primary loss means failover and possible data loss from replication lag, and slow dependencies need timeouts, backoff and circuit breakers.",
    commonMistakes: [
      "Naming a technology without saying what it costs or when the alternative would be better.",
      "Treating eventual consistency as fine everywhere, including money and inventory.",
      "Retrying immediately and indefinitely, which turns a slow dependency into an outage.",
      "Forgetting that the cache was protecting the database until the cache disappears.",
    ],
    applicationQuestion: {
      question:
        "A ticketing site sells seats for a popular concert. Which trade-offs would you pick for seat inventory versus the 'people viewing this event' counter?",
      answer:
        "Seat inventory needs strong consistency and transactions (SQL, a single source of truth per seat, rejecting rather than double-selling during a partition). The viewer counter can be eventually consistent, cached and approximate, because being a few seconds stale harms no one.",
    },
  },
  sources: [],
  status: "draft",
};
