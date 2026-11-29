import type { TopicInput } from "../../schema";

export const loadBalancing: TopicInput = {
  id: "load-balancing",
  title: "Load balancing",
  stage: 1,
  summary:
    "Spread requests across many servers: health checks, routing algorithms, layer 4 versus layer 7, removing the load balancer as a single point of failure, sticky sessions and safe deploys.",
  level: "beginner",
  prerequisites: ["client-server"],
  objectives: [
    "Explain what a load balancer does and how health checks route around failed servers",
    "Choose between round robin, weighted, least connections and hash-based routing",
    "Compare layer 4 and layer 7 load balancers and remove the load balancer as a single point of failure",
    "Describe the cost of sticky sessions and how connection draining enables safe deploys",
  ],
  glossary: [
    "load-balancer",
    "health-check",
    "round-robin",
    "least-connections",
    "layer-4-load-balancer",
    "layer-7-load-balancer",
    "single-point-of-failure",
    "sticky-session",
    "connection-draining",
  ],
  units: [
    {
      id: "spreading-the-load",
      title: "Spreading the load",
      estimatedMinutes: 8,
      takeaways: [
        "A load balancer gives clients one address and spreads their requests across a pool of servers.",
        "Health checks remove failed servers after a few missed probes, so detection takes seconds, not zero time.",
        "Round robin suits identical servers and similar requests; weighted, least connections and hash-based routing each fit other situations.",
      ],
      interviewRelevance:
        "Almost every design puts a load balancer in front of the app tier. Interviewers expect you to say how it detects failures and which algorithm you'd use, not just draw the box.",
      activities: [
        {
          id: "detection-window",
          type: "predict-reveal",
          prompt:
            "Four servers sit behind a round-robin load balancer. Health checks run every 5 seconds and a server is removed after 3 failed checks in a row. One server crashes. What do users experience over the next few seconds?",
          hints: [
            "The load balancer doesn't know about the crash until the health checks tell it.",
            "Until the server is removed, round robin still sends it its usual share of requests.",
          ],
          solution:
            "Detection needs 3 failed checks, 5 seconds apart, so the server is removed roughly 10 to 15 seconds after it crashes (depending on when the crash happens relative to the next check). Until then, round robin keeps sending it about 1 in 4 requests, and those fail or time out. After removal, the other three servers take all the traffic and errors stop, provided they have enough spare capacity.",
          options: [
            {
              id: "nothing",
              text: "Nothing: the load balancer instantly reroutes everything.",
              correct: false,
              explanation: "The load balancer only learns about the crash from failed health checks, which takes several seconds.",
            },
            {
              id: "quarter-fail",
              text: "For roughly 10 to 15 seconds, about a quarter of requests fail; then everything works again.",
              correct: true,
              explanation: "Right: three missed checks at 5-second intervals, and round robin sends the dead server 1 in 4 requests until then.",
            },
            {
              id: "all-fail",
              text: "Every request fails until an engineer replaces the server.",
              correct: false,
              explanation: "Three healthy servers are still serving their share, and the dead one is removed automatically once health checks fail.",
            },
          ],
          reveal:
            "There's a short window where some requests hit the dead server. Teams shrink it with shorter check intervals, by retrying safe requests on another server, and by passive checks that notice real request failures. Shrinking it too far risks removing servers that were only briefly slow.",
        },
        {
          id: "algorithm-match",
          type: "match",
          prompt: "Match each situation to the routing algorithm that fits it best.",
          hints: [
            "Ask what differs between servers or requests in each situation: size, duration, or who the client is.",
            "If request durations vary wildly, counting requests in turn isn't enough; look at how busy each server is right now.",
          ],
          solution:
            "Identical servers and similar requests: round robin. Servers of different sizes: weighted round robin. Requests of wildly different lengths: least connections, because it reacts to how busy each server actually is. A client should keep reaching the same server: hash-based routing on a stable key such as the user id.",
          pairs: [
            { left: "Identical servers, short similar requests", right: "Round robin" },
            { left: "One new server is twice as powerful as the others", right: "Weighted round robin" },
            { left: "Some requests are 50 ms reads, others are 2-minute uploads", right: "Least connections" },
            { left: "Each user should keep hitting the server that has their data cached", right: "Hash-based on user id" },
          ],
        },
        {
          id: "weighted-pick",
          type: "mcq",
          prompt:
            "Two old servers each handle 1,000 requests per second; one new server handles 2,000. Traffic is 3,600 requests per second. What happens with plain round robin, and what fixes it?",
          hints: [
            "Round robin gives each server an equal share. Work out each share.",
            "Compare each share with each server's capacity, then think about giving the big server more turns.",
          ],
          solution:
            "Plain round robin sends 3,600 ÷ 3 = 1,200 req/s to every server. The old servers can only take 1,000, so they overload while the new one has spare room. Weighted round robin with weights 1, 1 and 2 sends 900, 900 and 1,800 req/s, all within capacity.",
          options: [
            {
              id: "fine",
              text: "Round robin is fine: total capacity is 4,000, which is more than 3,600.",
              correct: false,
              explanation: "Total capacity is enough, but round robin splits evenly, so each old server gets 1,200 req/s, more than it can handle.",
            },
            {
              id: "least-conn",
              text: "Old servers overload; switch to hash-based routing on client IP.",
              correct: false,
              explanation: "Hashing spreads clients roughly evenly too, so it doesn't account for the size difference, and it can create hot servers.",
            },
            {
              id: "weights",
              text: "Old servers get 1,200 req/s each and overload; weights of 1, 1, 2 fix it.",
              correct: true,
              explanation: "Correct: weights match each server's share to its capacity (900, 900, 1,800 req/s).",
            },
          ],
        },
      ],
    },
    {
      id: "load-balancers-in-practice",
      title: "Load balancers in practice",
      estimatedMinutes: 8,
      takeaways: [
        "Layer 4 balancers route on IP and port and are fast; layer 7 balancers read HTTP and can route by path, header or cookie.",
        "One load balancer is a single point of failure: use a redundant pair, a managed service, or several addresses.",
        "Sticky sessions trade even load and resilience for convenience; connection draining lets you remove servers without cutting off requests.",
      ],
      interviewRelevance:
        "'What if the load balancer fails?' is a common follow-up. Mentioning redundancy, health checks and draining shows you think about operations, not just the happy path.",
      activities: [
        {
          id: "l4-or-l7",
          type: "mcq",
          prompt:
            "You want requests to /api/* to go to the API servers and requests to /images/* to go to a separate image service. What kind of load balancer do you need?",
          hints: [
            "Where in the request does the path appear?",
            "A balancer that only sees IP addresses and ports can't read the URL.",
          ],
          solution:
            "Routing on the URL path means reading the HTTP request, which is layer 7 work. A layer 4 balancer sees only addresses and ports, so both kinds of request look the same to it.",
          options: [
            {
              id: "l4",
              text: "Layer 4, because it's faster.",
              correct: false,
              explanation: "It is faster, but it never reads the HTTP request, so it can't see the path.",
            },
            {
              id: "l7",
              text: "Layer 7, because it reads the HTTP request including the path.",
              correct: true,
              explanation: "Correct: path-based routing needs a balancer that understands HTTP.",
            },
            {
              id: "dns",
              text: "Neither: use DNS to send each path to a different server.",
              correct: false,
              explanation: "DNS resolves domain names to addresses. It never sees the path, which is part of the HTTP request sent afterwards.",
            },
          ],
        },
        {
          id: "single-lb-flaw",
          type: "spot-the-flaw",
          scenario:
            "A candidate's design: users → one load balancer on a single virtual machine → six app servers across two data centres → a primary database with a standby replica. They say: 'Every tier is redundant, so any one machine can fail.'",
          prompt: "What's the flaw in this claim?",
          hints: [
            "Check each tier: is there more than one of everything?",
            "Which component does every single request pass through?",
          ],
          solution:
            "The app servers and database have redundancy, but there's only one load balancer, on one machine. If it fails, no request reaches the healthy servers behind it. Fix it with an active/standby pair, a managed load balancer spread across data centres, or several load balancer addresses in DNS.",
          options: [
            {
              id: "six-servers",
              text: "Six app servers is too many; two would be enough.",
              correct: false,
              explanation: "Server count depends on traffic, which we weren't told. It isn't a correctness flaw.",
            },
            {
              id: "db-standby",
              text: "A standby database replica doesn't add any redundancy.",
              correct: false,
              explanation: "A standby can take over if the primary fails, so it does add redundancy (with some failover delay).",
            },
            {
              id: "single-lb",
              text: "The single load balancer is a single point of failure.",
              correct: true,
              explanation: "Right: every request goes through it, so if it fails, the whole system is unreachable.",
            },
            {
              id: "two-dcs",
              text: "App servers shouldn't be split across data centres.",
              correct: false,
              explanation: "Spreading across data centres protects against a whole site failing. It's a strength, not a flaw.",
            },
          ],
        },
        {
          id: "drain-order",
          type: "order-steps",
          prompt: "Put the steps of a zero-downtime deploy of one server, using connection draining, in order.",
          hints: [
            "First stop new work arriving, then let existing work finish.",
            "A server should only rejoin the pool once it's proven healthy.",
          ],
          solution:
            "Stop new requests to the server → wait for in-flight requests to finish (up to a timeout) → stop it and deploy the new version → start it and wait for health checks to pass → add it back to the pool. Then repeat for the next server.",
          steps: [
            "Tell the load balancer to stop sending new requests to the server",
            "Wait for in-flight requests to finish, up to a timeout",
            "Stop the server and install the new version",
            "Start the server and wait for its health checks to pass",
            "Return the server to the load balancer's pool",
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "How does a load balancer know a server has failed, and why isn't it instant?",
        answer:
          "Through health checks: periodic probes to each server. A server is only removed after several failures in a row, to avoid reacting to a single slow response, so detection takes a few check intervals.",
      },
      {
        question: "When would you choose least connections over round robin?",
        answer: "When request durations vary a lot, so counting requests in turn would pile long-running work onto some servers.",
      },
      {
        question: "What's the difference between a layer 4 and a layer 7 load balancer?",
        answer:
          "Layer 4 routes on IP address and port without reading the request (fast, any protocol). Layer 7 reads the HTTP request and can route by path, header or cookie, at more cost per request.",
      },
    ],
    summary:
      "A load balancer spreads requests across a pool, uses health checks to route around failed servers after a short detection window, and picks servers with an algorithm suited to the traffic. It must itself be redundant. Sticky sessions are a convenient but fragile patch for in-memory state, and connection draining lets you deploy without dropping requests.",
    commonMistakes: [
      "Drawing a single load balancer and calling the design free of single points of failure.",
      "Assuming failover is instant: requests still hit a dead server until health checks remove it.",
      "Relying on sticky sessions for important data, which is lost when that server dies.",
    ],
    applicationQuestion: {
      question:
        "Your service has some 10 ms requests and some 30-second report exports, and users complain that exports make the site slow on one server at a time. What would you change at the load balancer?",
      answer:
        "Switch from round robin to least connections so new requests avoid servers busy with long exports, or route the export path to a separate pool with a layer 7 rule. Longer term, moving exports to a background job queue keeps them off the request path entirely.",
    },
    visual: "load-balancing",
  },
  sources: [{ title: "system-design-notes: Scaling", url: "https://github.com/liquidslr/system-design-notes/tree/main/01.%20Scaling" }],
  status: "draft",
};
