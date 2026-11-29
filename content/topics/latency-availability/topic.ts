import type { TopicInput } from "../../schema";

export const latencyAvailability: TopicInput = {
  id: "latency-availability",
  title: "Latency, throughput and availability",
  stage: 1,
  summary: "Measure speed with percentiles, know rough latency numbers, and calculate the availability your design actually delivers.",
  level: "beginner",
  prerequisites: ["client-server"],
  objectives: [
    "Tell latency from throughput and explain why p95 and p99 matter more than averages",
    "Rank common operations by rough latency and use that in design decisions",
    "Convert availability nines into downtime and explain SLI, SLO and SLA",
    "Calculate availability for components in series and in parallel, and spot single points of failure",
  ],
  glossary: ["latency", "throughput", "percentile", "tail-latency", "availability", "sli", "sla", "single-point-of-failure", "reliability"],
  units: [
    {
      id: "latency-throughput",
      title: "Latency, throughput and percentiles",
      estimatedMinutes: 8,
      takeaways: [
        "Latency is how long one request takes; throughput is how many requests are handled per second.",
        "Averages hide slow requests; describe latency with p50, p95 and p99, because users and fan-out calls hit the tail often.",
        "Rough scale: memory ~100 ns, SSD read ~100 µs, in-data-centre round trip ~0.5 ms, cross-continent round trip ~100 ms (all approximate).",
      ],
      interviewRelevance:
        "Interviewers expect latency targets as percentiles ('p99 under 200 ms') and use rough latency numbers to judge whether you know why caches, CDNs and fewer network hops help.",
      activities: [
        {
          id: "latency-or-throughput",
          type: "mcq",
          prompt:
            "A service handles 2,000 requests per second, each taking about 50 ms. You double the number of identical servers behind the load balancer, and traffic grows to match. What most likely changes?",
          hints: [
            "Does adding more servers make any single request do its work faster?",
            "More servers means more requests can be handled at the same time.",
          ],
          solution:
            "Each request still does the same work on a similar server, so its latency stays around 50 ms. With twice the servers, the system can handle roughly twice as many requests per second: throughput doubles. (If the servers had been overloaded and queueing, latency would also have improved, but that's a side effect of removing queueing.)",
          options: [
            {
              id: "latency-halves",
              text: "Latency drops to about 25 ms; throughput stays at 2,000 per second.",
              correct: false,
              explanation: "Adding servers doesn't make each request's work faster; it lets more requests run at once.",
            },
            {
              id: "both-double",
              text: "Both latency and throughput double.",
              correct: false,
              explanation: "Latency doesn't grow just because there are more servers; each request does the same amount of work.",
            },
            {
              id: "throughput-doubles",
              text: "Throughput can roughly double to 4,000 per second; latency stays around 50 ms.",
              correct: true,
              explanation: "Correct: more servers means more requests in parallel, but each one still takes about as long.",
            },
          ],
        },
        {
          id: "fanout-estimate",
          type: "estimate",
          prompt:
            "Loading a page calls 100 backend services in parallel and waits for all of them. Each call independently has a 1% chance of being slow (over 1 second). Roughly what percentage of page loads will be slow?",
          answer: 63,
          unit: "% of page loads",
          tolerance: 0.15,
          assumptions: [
            "Each of the 100 calls is slow with probability 1%, independently of the others.",
            "The page is slow if at least one call is slow.",
          ],
          hints: [
            "It's easier to first work out the chance that all 100 calls are fast.",
            "Chance all fast = 0.99 to the power of 100, which is about 0.37.",
          ],
          solution:
            "Chance one call is fast = 0.99. Chance all 100 are fast = 0.99^100 ≈ 0.366. So chance at least one is slow ≈ 1 − 0.366 = 0.634, about 63%. Each backend's p99 looks fine on its own, yet most page loads hit somebody's tail. This is why fan-out designs care so much about tail latency.",
        },
        {
          id: "latency-order",
          type: "order-steps",
          prompt: "Order these operations from fastest to slowest (typical, approximate values).",
          hints: [
            "Anything in memory beats anything on storage; anything on one machine beats the network.",
            "Spinning disks move a physical arm; crossing an ocean is limited by the speed of light over thousands of kilometres.",
          ],
          solution:
            "RAM read (~100 ns) → SSD random read (~100 µs) → round trip inside a data centre (~0.5 ms) → hard-drive seek (~10 ms) → round trip between continents (~100 ms). Each step is roughly 5 to 1,000 times slower than the one before.",
          steps: [
            "Read a value from main memory (RAM)",
            "Random read from an SSD",
            "Network round trip within one data centre",
            "Seek on a spinning hard drive",
            "Network round trip from Europe to the US",
          ],
        },
      ],
    },
    {
      id: "availability-nines",
      title: "Availability, SLOs and redundancy",
      estimatedMinutes: 9,
      takeaways: [
        "Each nine cuts downtime tenfold: 99.9% ≈ 8.77 hours a year, 99.99% ≈ 52.6 minutes.",
        "In series, multiply availabilities (the chain is worse than its weakest link); in parallel, the system fails only if every copy fails, assuming independent failures.",
        "Walk the request path to find single points of failure, then remove them or explicitly accept the risk.",
      ],
      interviewRelevance:
        "Stating an availability target and showing how redundancy achieves it, with a quick series or parallel calculation, is a common way to turn a vague 'highly available' into a concrete design.",
      activities: [
        {
          id: "series-estimate",
          type: "estimate",
          prompt:
            "A request passes through a load balancer, an app server and a database, in series. Each is 99.9% available. About how many hours a year is the whole path unavailable?",
          answer: 26.3,
          unit: "hours per year",
          tolerance: 0.15,
          assumptions: [
            "Failures are independent.",
            "The request fails if any one of the three components is down.",
            "A year is 8,766 hours (365.25 days).",
          ],
          hints: [
            "In series, multiply the availabilities: 0.999 × 0.999 × 0.999.",
            "That's about 99.7% available, so 0.3% unavailable. What's 0.3% of 8,766 hours?",
          ],
          solution:
            "0.999³ ≈ 0.997, so the path is about 99.7% available and 0.3% unavailable. 0.003 × 8,766 hours ≈ 26.3 hours a year, three times the 8.77 hours of any single component.",
        },
        {
          id: "parallel-predict",
          type: "predict-reveal",
          prompt:
            "You replace one 99.9% server with two cheaper servers, each 99% available, behind a load balancer. Either server alone can handle all the traffic. Ignoring the load balancer, is the server tier more or less available than before?",
          hints: [
            "The tier is down only when both servers are down at the same time.",
            "Multiply the chances of each being down: 0.01 × 0.01.",
          ],
          solution:
            "The tier fails only if both servers fail together: 0.01 × 0.01 = 0.0001. So availability ≈ 99.99%, better than the single 99.9% server. This assumes the two fail independently and that one can carry the full load.",
          options: [
            {
              id: "less",
              text: "Less available: 99% is worse than 99.9%.",
              correct: false,
              explanation: "That compares one server to one server. With two in parallel, both must fail at once for an outage.",
            },
            {
              id: "more",
              text: "More available: about 99.99%.",
              correct: true,
              explanation: "Correct: 1 − 0.01 × 0.01 = 0.9999, assuming independent failures and that one server can take all the traffic.",
            },
            {
              id: "same",
              text: "About the same, roughly 99%.",
              correct: false,
              explanation: "Redundancy changes the maths: you multiply the failure chances, not the availabilities.",
            },
          ],
          reveal:
            "About 99.99%, ten times less downtime than the single better server. The catch: it only holds if failures are independent (different racks or zones, staggered deploys) and one server really can carry all the traffic when the other is down.",
        },
        {
          id: "spof-flaw",
          type: "spot-the-flaw",
          prompt: "This design targets 99.99% availability. What's the biggest problem?",
          scenario:
            "Two load balancers in an active-standby pair forward traffic to six app servers across two zones. All app servers read and write one database server, with nightly backups and no replica.",
          hints: [
            "Walk the request path and ask 'what if this one dies?' at each box.",
            "Which component has no second copy that can take over within minutes?",
          ],
          solution:
            "The load balancers and app servers are redundant, but there's only one database. If it fails, everything fails, and restoring from a nightly backup takes time and loses up to a day of data. A single failure that needs a restore would use up far more than the 99.99% budget (about 52 minutes a year). Add a replica that can be promoted, ideally in another zone.",
          options: [
            {
              id: "too-many-app",
              text: "Six app servers is too many; it wastes money.",
              correct: false,
              explanation: "Possibly over-provisioned, but that's a cost question, not an availability flaw.",
            },
            {
              id: "standby-lb",
              text: "The standby load balancer is a single point of failure.",
              correct: false,
              explanation: "A standby is exactly how you remove the load balancer as a single point of failure.",
            },
            {
              id: "zones",
              text: "Using two zones makes failures more likely.",
              correct: false,
              explanation: "Spreading servers across zones makes failures more independent, which helps availability.",
            },
            {
              id: "single-db",
              text: "The single database is a single point of failure, and a nightly backup means slow recovery and lost data.",
              correct: true,
              explanation: "Correct: every request depends on it and nothing can take over. Add a replica that can be promoted.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why are p99 latencies more useful than averages?",
        answer: "Averages hide slow requests. p99 shows how slow the worst 1% are, and frequent users and pages that fan out to many services hit that tail often.",
      },
      {
        question: "Roughly how much downtime per year does 99.9% allow? And 99.99%?",
        answer: "About 8.77 hours a year for 99.9%, and about 52.6 minutes for 99.99%.",
      },
      {
        question: "How do you combine availabilities in series and in parallel?",
        answer: "Series: multiply the availabilities. Parallel (works if any copy is up): 1 − the product of the failure chances. Both assume independent failures.",
      },
    ],
    summary:
      "Latency is the time per request; throughput is requests per second. Describe latency with percentiles, since the tail is what users feel. Availability is counted in nines; chains of components multiply their availabilities down, while redundant copies in parallel multiply failure chances down, as long as failures are independent.",
    commonMistakes: [
      "Quoting average latency as the target instead of p95 or p99.",
      "Adding components in series and forgetting that each one lowers overall availability.",
      "Assuming replicas fail independently when they share a rack, a zone or a deploy.",
    ],
    applicationQuestion: {
      question: "An API must meet a 99.95% monthly SLO. It depends on an auth service and a database, each currently 99.9%. Is that achievable, and what would you change?",
      answer:
        "In series, even ignoring the API itself, 0.999 × 0.999 ≈ 99.8%, below 99.95%. So you need redundancy or fewer hard dependencies: replicate the database with automatic failover, run auth across zones, and perhaps cache auth tokens so brief auth outages don't fail requests. Then re-check the maths and measure the SLI against the SLO.",
    },
  },
  sources: [],
  status: "draft",
};
