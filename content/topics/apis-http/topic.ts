import type { TopicInput } from "../../schema";

export const apisHttp: TopicInput = {
  id: "apis-http",
  title: "APIs and HTTP in depth",
  stage: 1,
  summary: "Design clean resource-based APIs, page through large lists, and make calls safe to retry with idempotency keys, backoff and timeouts.",
  level: "beginner",
  prerequisites: ["client-server"],
  objectives: [
    "Design REST endpoints around resources and choose fitting status codes",
    "Compare offset and cursor pagination and pick one for a given list",
    "Explain idempotency and how idempotency keys make retries safe",
    "Configure retries with exponential backoff, jitter and timeouts, and know when REST alternatives fit",
  ],
  glossary: ["rest", "json", "status-code", "pagination", "idempotent", "idempotency-key", "exponential-backoff", "jitter", "timeout", "http-429"],
  units: [
    {
      id: "rest-design",
      title: "Designing REST APIs",
      estimatedMinutes: 8,
      takeaways: [
        "Model the API as resources (nouns) and let the HTTP method say what to do with them.",
        "Status codes tell clients whether retrying makes sense: 4xx usually won't help, 503 and 429 might.",
        "Offset pagination is simple but slow and unstable on big, changing lists; cursor pagination is stable and fast but can't jump to page N.",
      ],
      interviewRelevance:
        "Most interviews include an 'API design' step. Writing a few clear endpoints with status codes and a pagination scheme shows you can turn requirements into a concrete contract.",
      activities: [
        {
          id: "method-match",
          type: "match",
          prompt: "Match each request to what it should do in a REST API for comments.",
          hints: [
            "The method says what to do; the path says which resource.",
            "A path ending in a collection (comments) acts on the list; a path ending in an id acts on one item.",
          ],
          solution:
            "GET on the collection lists items; POST on the collection creates a new one; PATCH on an item changes some of its fields; DELETE on an item removes it.",
          pairs: [
            { left: "GET /posts/7/comments", right: "List the comments on post 7" },
            { left: "POST /posts/7/comments", right: "Add a new comment to post 7" },
            { left: "PATCH /comments/91", right: "Edit some fields of comment 91" },
            { left: "DELETE /comments/91", right: "Remove comment 91" },
          ],
        },
        {
          id: "create-status",
          type: "mcq",
          prompt: "A user tries to sign up with POST /users, but the username they chose is already taken. Which response fits best?",
          hints: [
            "The request is well formed and the server is fine. What's actually wrong?",
            "The request clashes with data that already exists.",
          ],
          solution:
            "The request is valid in shape, the user is allowed to sign up, and the server didn't fail. The problem is a conflict with existing state, so 409 Conflict fits best, with a message saying which field clashed. 400 is a defensible second choice that some APIs use for all validation failures.",
          options: [
            {
              id: "201",
              text: "201 Created",
              correct: false,
              explanation: "Nothing was created, so a success code would mislead the client.",
            },
            {
              id: "403",
              text: "403 Forbidden",
              correct: false,
              explanation: "403 means the caller isn't permitted to do this. Anyone may sign up; this username just happens to be taken.",
            },
            {
              id: "409",
              text: "409 Conflict",
              correct: true,
              explanation: "Correct: the request conflicts with the current state (an existing username). Some APIs use 400 here, which is also acceptable.",
            },
            {
              id: "503",
              text: "503 Service Unavailable",
              correct: false,
              explanation: "503 says the server is overloaded or down and invites a retry. Retrying won't free the username.",
            },
          ],
        },
        {
          id: "offset-flaw",
          type: "spot-the-flaw",
          prompt: "What's the problem with this design?",
          scenario:
            "A busy live-comments feed, newest first, gets about 50 new comments a second. The app loads more with GET /comments?limit=20&offset=20, then offset=40, and so on, as the user scrolls.",
          hints: [
            "Think about what 'skip the first 20' means if new comments arrive at the top between two requests.",
            "Where does the comment that was 20th on the first page end up after 5 new comments are added?",
          ],
          solution:
            "Offsets are counted from the top of a list that keeps changing. If 5 comments arrive between requests, everything shifts down by 5, so the next page repeats 5 comments the user has already seen (and deletions would make some get skipped). Deep offsets also get slower. A cursor such as after=c_91 asks for items after a fixed point, so it's stable however many new items arrive.",
          options: [
            {
              id: "too-small",
              text: "Pages of 20 are too small; it should load 1,000 at a time.",
              correct: false,
              explanation: "Bigger pages make each request slower and heavier, and the shifting problem remains.",
            },
            {
              id: "shift",
              text: "New comments shift the list between requests, so users see duplicates or miss items; a cursor would be stable.",
              correct: true,
              explanation: "Exactly: offsets count from a moving top. Cursor pagination anchors each page to the last item seen.",
            },
            {
              id: "post",
              text: "Reading comments should use POST instead of GET.",
              correct: false,
              explanation: "Reading is exactly what GET is for. POST would also make responses harder to cache.",
            },
            {
              id: "version",
              text: "The path is missing a version number, so the pages will be wrong.",
              correct: false,
              explanation: "Versioning helps with future breaking changes, but has nothing to do with which comments appear on a page.",
            },
          ],
        },
      ],
    },
    {
      id: "reliable-calls",
      title: "Idempotency, retries and timeouts",
      estimatedMinutes: 9,
      takeaways: [
        "A timeout doesn't tell you whether the work happened, so retries must be safe to repeat.",
        "Idempotency keys let the server spot a retried POST and return the first result instead of acting twice.",
        "Retry only retryable errors, with a cap, exponential backoff and jitter; set timeouts on every call and retry at one layer only.",
      ],
      interviewRelevance:
        "Payments, orders and messaging questions nearly always lead to 'what if the client retries?'. Mentioning idempotency keys, backoff with jitter and timeouts is a strong signal that you think about failure.",
      activities: [
        {
          id: "double-charge",
          type: "predict-reveal",
          prompt:
            "POST /payments charges the card, then the response is lost. The app times out and retries the same POST, with no idempotency key. What happens?",
          hints: [
            "From the server's point of view, is the retry different from a brand-new payment request?",
            "POST creates a new resource each time it's called.",
          ],
          solution:
            "The server can't tell the retry from a new payment, so it charges again. The customer pays twice. The fix is an idempotency key generated once per payment and sent with every attempt, so the server returns the saved result of the first charge.",
          options: [
            {
              id: "rejected",
              text: "The server notices it's a duplicate and rejects it.",
              correct: false,
              explanation: "Without a key or other unique identifier, the server has nothing to compare against. Two identical £40 payments could be legitimate.",
            },
            {
              id: "charged-twice",
              text: "The card is charged a second time.",
              correct: true,
              explanation: "Correct: each POST creates a new payment, and the first one already succeeded.",
            },
            {
              id: "nothing",
              text: "Nothing, because the first charge failed.",
              correct: false,
              explanation: "The charge succeeded; only the response was lost. A timeout doesn't tell the client which happened.",
            },
          ],
          reveal:
            "The customer is charged £80. This is why payment APIs accept an idempotency key: the client creates one id per payment, sends it on every attempt, and the server stores it with the result. A retry then gets the original response instead of a second charge.",
        },
        {
          id: "backoff-estimate",
          type: "estimate",
          prompt:
            "A client makes one attempt plus up to 4 retries. It waits 100 ms before the first retry and doubles the wait each time, with no jitter. Every attempt fails instantly with 503. About how long until the client gives up?",
          answer: 1500,
          unit: "ms",
          tolerance: 0.2,
          assumptions: [
            "Each failed attempt returns immediately, so only the waits count.",
            "Waits are 100, 200, 400 and 800 ms (doubling, no jitter, no cap reached).",
            "The client gives up straight after the fifth attempt fails.",
          ],
          hints: [
            "There are 4 waits, one before each retry.",
            "Add 100 + 200 + 400 + 800.",
          ],
          solution:
            "Four retries means four waits: 100 + 200 + 400 + 800 = 1,500 ms, about 1.5 seconds. In real systems each attempt also takes time (possibly a full timeout), so the user can wait much longer; that's why you cap attempts and set an overall deadline.",
        },
        {
          id: "protocol-choice",
          type: "mcq",
          prompt: "You're designing a chat app where messages must appear on the recipient's screen within a second of being sent. Which choice fits the delivery path best?",
          hints: [
            "Who needs to start the communication when a new message arrives: the client or the server?",
            "Plain request and response only lets the client ask; it can't let the server speak first.",
          ],
          solution:
            "The server needs to push new messages to the recipient as soon as they arrive. A WebSocket keeps a two-way connection open, so the server can send immediately. Polling a REST endpoint every second works but wastes requests and adds delay; GraphQL and gRPC change the request format but, used as plain request and response, still need the client to ask.",
          options: [
            {
              id: "rest-poll",
              text: "REST, with the app calling GET /messages every second",
              correct: false,
              explanation: "It works at small scale, but millions of mostly empty requests per second waste capacity, and messages wait up to a second.",
            },
            {
              id: "graphql",
              text: "GraphQL, so the app can request exactly the fields it needs",
              correct: false,
              explanation: "GraphQL helps shape responses, but a plain query is still the client asking. It doesn't solve push by itself.",
            },
            {
              id: "websocket",
              text: "A WebSocket connection, so the server can push each message",
              correct: true,
              explanation: "Correct: a long-lived two-way connection lets the server deliver messages the moment they arrive.",
            },
            {
              id: "grpc",
              text: "gRPC, because binary messages are faster",
              correct: false,
              explanation: "gRPC is great for service-to-service calls, but speed of encoding isn't the problem here; the server still needs a way to push to phones and browsers.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "When is cursor pagination better than offset pagination?",
        answer: "For large or fast-changing lists: cursors stay stable when items are added or removed and stay fast at any depth. Offset is fine for small, stable lists or when users need to jump to page N.",
      },
      {
        question: "How does an idempotency key work?",
        answer: "The client creates one unique id per operation and sends it on every attempt. The server stores the key with the result; if it sees the key again, it returns the stored result instead of repeating the work.",
      },
      {
        question: "Why add jitter to exponential backoff?",
        answer: "So that many clients that failed at the same time don't all retry at the same time, which would hit the recovering server with a synchronised spike.",
      },
    ],
    summary:
      "REST APIs expose resources and use methods and status codes to say what happened and whether a retry might help. Use cursors for big, changing lists. Because a timeout hides whether work happened, make writes idempotent (idempotency keys), retry only retryable errors with capped exponential backoff and jitter, and put a timeout on every call.",
    commonMistakes: [
      "Retrying a POST without an idempotency key, causing duplicate orders or payments.",
      "Retrying immediately in a tight loop, or at every layer, which multiplies load on a struggling service.",
      "Using offset pagination for a huge, live feed and getting duplicates and slow deep pages.",
    ],
    applicationQuestion: {
      question: "Design the API for placing an order in a shop so that a retry after a network error doesn't create two orders.",
      answer:
        "POST /v1/orders with the basket in the body and an Idempotency-Key header created once per checkout. The server claims the key atomically (e.g. a unique constraint), creates the order, stores the key with the response, and returns 201 Created. A retry with the same key gets the stored response. Clients retry only on timeouts or 503, with capped exponential backoff and jitter, and keys expire after about a day, so this protection covers retries within that window.",
    },
  },
  sources: [],
  status: "draft",
};
