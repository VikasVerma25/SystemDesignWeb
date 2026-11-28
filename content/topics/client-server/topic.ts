import type { TopicInput } from "../../schema";

export const clientServer: TopicInput = {
  id: "client-server",
  title: "Clients, servers and the request lifecycle",
  stage: 1,
  summary: "Follow a single web request from the browser through DNS, a load balancer, an app server, a cache and a database, and back.",
  level: "beginner",
  prerequisites: ["what-is-system-design"],
  objectives: [
    "Explain the roles of client, server, request, response and API",
    "Read an HTTP request and its status code",
    "Trace a request end to end and say what each component does",
    "Predict what a cache hit, a cache miss, or a failed component changes",
  ],
  glossary: ["client", "server", "request", "response", "api", "http", "status-code", "dns", "ip-address", "load-balancer", "cache", "cache-hit", "database", "latency"],
  units: [
    {
      id: "clients-and-servers",
      title: "Clients, servers and APIs",
      estimatedMinutes: 7,
      takeaways: [
        "A client sends a request; a server does the work and returns a response.",
        "An API is the contract: which requests are allowed and what comes back.",
        "HTTP requests have a method and a path; responses carry a status code (2xx ok, 4xx client error, 5xx server error).",
      ],
      interviewRelevance:
        "Every design discussion assumes this vocabulary. Defining your API early (method, path, request, response) is a standard interview step.",
      activities: [
        {
          id: "roles-match",
          type: "match",
          prompt: "Match each term to its role in the restaurant analogy.",
          hints: [
            "Think about who asks, who carries the order, and who does the cooking.",
            "The menu is the list of things you're allowed to order: that's the contract.",
          ],
          solution:
            "Client = the customer who orders. Server = the kitchen that does the work. API = the menu (what you may order and what you'll get). Response = the dish that comes back.",
          pairs: [
            { left: "Client", right: "The customer placing an order" },
            { left: "Server", right: "The kitchen that prepares it" },
            { left: "API", right: "The menu: what you can order and what you get" },
            { left: "Response", right: "The dish brought back to the table" },
          ],
        },
        {
          id: "status-codes",
          type: "mcq",
          prompt: "A request to GET /products/999 fails because no product 999 exists. Which status code fits best?",
          hints: [
            "Is this the client's mistake or the server's?",
            "4xx codes mean the client asked for something wrong; 5xx means the server broke.",
          ],
          solution:
            "The server worked fine; the client asked for something that doesn't exist. That's a client error: 404 Not Found. 500 would wrongly suggest the server crashed, and 200 would claim success.",
          options: [
            { id: "200", text: "200 OK", correct: false, explanation: "200 means success, but the product wasn't found." },
            { id: "404", text: "404 Not Found", correct: true, explanation: "Correct: the resource doesn't exist, and that's a client-side (4xx) problem." },
            {
              id: "500",
              text: "500 Internal Server Error",
              correct: false,
              explanation: "500 means the server itself failed. Here the server behaved correctly; the item just doesn't exist.",
            },
            {
              id: "429",
              text: "429 Too Many Requests",
              correct: false,
              explanation: "429 is for rate limiting, when a client sends too many requests. That's not what happened here.",
            },
          ],
        },
      ],
    },
    {
      id: "request-lifecycle",
      title: "Following a request end to end",
      estimatedMinutes: 9,
      takeaways: [
        "DNS turns a name into an IP address; the load balancer spreads requests across app servers.",
        "App servers check a fast cache before the slower database; a miss fills the cache for next time.",
        "Each hop adds latency and is a place where things can fail. Good designs plan for both.",
      ],
      interviewRelevance:
        "'Walk me through what happens when a user opens the page' is a classic interview move. A clear end-to-end flow shows you understand how the pieces fit.",
      activities: [
        {
          id: "lifecycle-order",
          type: "order-steps",
          prompt: "Put these steps of a page request (cache miss) in order.",
          hints: [
            "Before the browser can contact any server, it needs an address.",
            "On a miss, the database is read before the cache is filled.",
          ],
          solution:
            "DNS lookup → request to the load balancer → forwarded to an app server → cache checked (miss) → database queried → result stored in cache → response returned.",
          steps: [
            "Browser looks up the domain's IP address via DNS",
            "Browser sends the HTTP request to the load balancer",
            "Load balancer forwards it to a healthy app server",
            "App server checks the cache and misses",
            "App server queries the database",
            "App server stores the result in the cache",
            "Response travels back to the browser",
          ],
        },
        {
          id: "flow-sim",
          type: "simulation",
          simulation: "request-flow",
          prompt: "Step through both scenarios in the diagram. On a cache hit, which component is not contacted at all?",
          hints: [
            "Compare the number of steps in the hit and miss scenarios.",
            "A hit means the data was already in the fast store, so the slow store isn't needed.",
          ],
          solution:
            "On a hit, the cache answers and the app server never queries the database. That's why caches cut latency and reduce database load. Everything else (DNS, load balancer, app server) is still involved.",
          question: {
            options: [
              { id: "db", text: "The database", correct: true, explanation: "Right: the cache already had the data, so the database is skipped." },
              { id: "lb", text: "The load balancer", correct: false, explanation: "Every request still enters through the load balancer, hit or miss." },
              {
                id: "dns",
                text: "DNS",
                correct: false,
                explanation: "DNS happens before the request reaches our servers and has nothing to do with our cache (though browsers do cache DNS answers separately).",
              },
            ],
          },
        },
        {
          id: "db-down",
          type: "predict-reveal",
          prompt: "The database goes down. A user requests a popular product that is already in the cache. What happens?",
          hints: [
            "Trace the hit path: which components does it touch?",
            "Now think about a request for a product that is not cached.",
          ],
          solution:
            "The cached request succeeds because the hit path never touches the database. Requests that miss the cache fail (or must show an error), and nothing new can be written. A cache can soften an outage for hot data, but it isn't a replacement for an available database.",
          options: [
            {
              id: "served",
              text: "It's served from the cache and succeeds.",
              correct: true,
              explanation: "Correct: a cache hit never needs the database.",
            },
            {
              id: "fails",
              text: "It fails, because the database is down.",
              correct: false,
              explanation: "Not for this request: the hit path skips the database entirely. Uncached requests would fail, though.",
            },
            {
              id: "slow",
              text: "It succeeds, but slowly, because the cache has to check the database first.",
              correct: false,
              explanation: "A cache hit doesn't consult the database at all. That's the point of a cache.",
            },
          ],
          reveal:
            "Cache hits keep working, so popular pages may still load. Cache misses fail, writes fail, and as cached entries expire, more requests start failing. This is why caching alone isn't an availability strategy: you'd also replicate the database (a later lesson).",
        },
      ],
    },
  ],
  revision: {
    visual: "request-flow",
    recallQuestions: [
      { question: "What does DNS do?", answer: "Translates a domain name (example.com) into the IP address of a server." },
      { question: "Why put a load balancer in front of app servers?", answer: "To spread requests across several servers and route around unhealthy ones." },
      {
        question: "What happens on a cache miss?",
        answer: "The app server reads from the database, stores the result in the cache, and returns it. The next request for the same data is a hit.",
      },
    ],
    summary:
      "A request goes browser → DNS (name to IP) → load balancer → app server → cache → (on a miss) database, and the response travels back. Caches cut latency and database load; every extra hop adds latency and a new way to fail.",
    commonMistakes: [
      "Treating 4xx and 5xx as the same: 4xx is the client's mistake, 5xx is the server's failure.",
      "Assuming a cache makes the system work when the database is down. Only hits survive, and only until entries expire.",
      "Forgetting DNS and the load balancer when walking through a request.",
    ],
    applicationQuestion: {
      question: "Pages are slow and the database is at 90% CPU, mostly from the same few product lookups. What would you add, and what's the trade-off?",
      answer:
        "Add a cache in front of the database for those hot reads. It cuts latency and database load. The trade-off: cached data can be stale until it expires or is invalidated, and the cache itself is another component to run and monitor.",
    },
  },
  sources: [{ title: "system-design-notes: Scaling", url: "https://github.com/liquidslr/system-design-notes/tree/main/01.%20Scaling" }],
  status: "reviewed",
};
