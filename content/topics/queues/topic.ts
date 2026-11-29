import type { TopicInput } from "../../schema";

const MQ_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/19.%20Distributed%20Message%20Queue";

export const queues: TopicInput = {
  id: "queues",
  title: "Queues and asynchronous processing",
  stage: 2,
  summary:
    "Move slow or unreliable work out of the request path with a message queue: decoupling, load levelling, delivery guarantees, retries, dead-letter queues and ordering.",
  level: "beginner",
  prerequisites: ["stateless"],
  objectives: [
    "Decide which work should happen synchronously and which can be queued",
    "Explain how a queue decouples services and smooths traffic spikes",
    "Compare at-most-once, at-least-once and 'exactly-once' delivery, and design idempotent consumers",
    "Handle failures with retries, dead-letter queues and backpressure, and choose between a queue and pub/sub",
  ],
  glossary: [
    "message-queue",
    "pub-sub",
    "at-least-once-delivery",
    "dead-letter-queue",
    "backpressure",
    "idempotent",
    "stateless",
    "latency",
    "throughput",
  ],
  units: [
    {
      id: "async-basics",
      title: "Why go asynchronous?",
      estimatedMinutes: 8,
      takeaways: [
        "Do work synchronously only when the user needs the result to continue; queue the rest and reply quickly.",
        "A queue decouples producers from consumers: either side can be slow, scaled or briefly down without breaking the other.",
        "Queues level load: a spike becomes a backlog that workers drain at their own pace. Use a work queue when one consumer should handle each message, and pub/sub when every interested service should get a copy.",
      ],
      interviewRelevance:
        "Adding a queue between a fast front end and slow work (emails, video processing, notifications) is one of the most common moves in system design interviews. Interviewers expect you to say why it helps and what it costs.",
      activities: [
        {
          id: "what-to-queue",
          type: "multi-select",
          prompt:
            "A user signs up for your app. Which of these steps can safely move to a background queue instead of happening before the 'Welcome!' page appears? Select all that apply.",
          hints: [
            "Which steps does the user need finished before they can continue?",
            "If a step fails, does the sign-up itself have to fail?",
          ],
          solution:
            "Saving the account must happen synchronously: without it, the user can't log in, and you must tell them if it failed (for example, the email is taken). The welcome email, resizing the profile photo and updating analytics can all happen a few seconds later without the user noticing, so they go on a queue.",
          options: [
            { id: "save", text: "Saving the new account to the database", correct: false, explanation: "The user needs this to continue, and must be told immediately if it fails." },
            { id: "email", text: "Sending the welcome email", correct: true, explanation: "A delay of seconds is invisible, and email providers can be slow or briefly down." },
            { id: "photo", text: "Resizing the uploaded profile photo into thumbnails", correct: true, explanation: "CPU-heavy work that can finish shortly after; show a placeholder meanwhile." },
            { id: "analytics", text: "Recording the sign-up in the analytics system", correct: true, explanation: "Nobody is waiting on it, and it shouldn't block sign-up if analytics is down." },
          ],
        },
        {
          id: "backlog-estimate",
          type: "estimate",
          prompt:
            "During a 10-minute peak, producers add 1,000 messages per second to a queue. The workers can process 800 messages per second in total. How many messages are waiting in the queue at the end of the peak?",
          answer: 120000,
          unit: "messages",
          tolerance: 0.1,
          assumptions: [
            "The queue is empty when the peak starts.",
            "Arrival and processing rates are steady for the whole 10 minutes (600 seconds).",
            "No messages are dropped or rejected.",
          ],
          hints: [
            "How much faster do messages arrive than they're processed?",
            "Multiply that difference by the length of the peak in seconds.",
          ],
          solution:
            "The backlog grows by 1,000 − 800 = 200 messages per second. Over 10 minutes = 600 seconds, that's 200 × 600 = 120,000 messages waiting. Nothing is lost and the producers never slowed down; the cost is delay. If traffic then drops to 400 per second, the workers drain the backlog at 800 − 400 = 400 per second, taking 120,000 ÷ 400 = 300 seconds (5 minutes).",
        },
        {
          id: "queue-or-pubsub",
          type: "mcq",
          prompt:
            "When an order is placed, the email service, the warehouse service and the analytics service each need to react to it. Which messaging pattern fits best?",
          hints: [
            "How many services need to see each order event?",
            "In a work queue, each message is taken by one consumer.",
          ],
          solution:
            "Publish an 'order placed' event to a pub/sub topic, and give each of the three services its own subscription. Every service gets every order, and adding a fourth service later needs no change to the order service. A single work queue would hand each order to only one of them; having the order service call all three directly couples it to every one.",
          options: [
            {
              id: "one-queue",
              text: "One work queue that all three services consume from",
              correct: false,
              explanation: "Each message would go to only one consumer, so each service would see only some orders.",
            },
            {
              id: "direct",
              text: "The order service calls each of the three services directly, one after another",
              correct: false,
              explanation: "That works, but it's slow and fragile: if one service is down, ordering is affected, and every new service needs code changes.",
            },
            {
              id: "pubsub",
              text: "Publish an 'order placed' event to a topic that each service subscribes to",
              correct: true,
              explanation: "Yes. Each subscriber gets its own copy, and the publisher doesn't need to know who's listening.",
            },
          ],
        },
      ],
    },
    {
      id: "delivery-and-failures",
      title: "Delivery guarantees, retries and ordering",
      estimatedMinutes: 9,
      takeaways: [
        "At-most-once can lose messages; at-least-once retries until acknowledged, so a consumer crash doesn't drop them, but it can deliver duplicates. 'Exactly-once' in practice means at-least-once delivery plus idempotent (deduplicating) processing.",
        "Retry failed messages with backoff, and after a few failures move them to a dead-letter queue so one bad message doesn't block the rest.",
        "Global ordering limits throughput; most systems guarantee order only per key (such as per user). When consumers fall behind, apply backpressure or scale consumers rather than letting the queue grow without limit.",
      ],
      interviewRelevance:
        "Follow-up questions about queues are nearly always 'what if a consumer crashes?', 'can a message be processed twice?' and 'does order matter?'. Answering with idempotent consumers and dead-letter queues is the expected level.",
      activities: [
        {
          id: "semantics-match",
          type: "match",
          prompt: "Match each delivery guarantee with what it means in practice.",
          hints: [
            "Think about when the consumer acknowledges the message: before or after doing the work.",
            "One of these isn't really a delivery property on its own; it needs help from the consumer.",
          ],
          solution:
            "At-most-once: acknowledge before processing, so a crash loses the message but it's never repeated. At-least-once: acknowledge after processing, so a crash causes a redelivery and possibly a duplicate. Effectively exactly-once: at-least-once delivery plus a consumer that ignores duplicates, for example by tracking processed message ids.",
          pairs: [
            { left: "At-most-once", right: "Acknowledged before processing; a crash can lose the message" },
            { left: "At-least-once", right: "Acknowledged after processing; a crash can cause a duplicate" },
            { left: "Effectively exactly-once", right: "At-least-once delivery plus a consumer that skips duplicates" },
          ],
        },
        {
          id: "ack-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this payment worker?",
          scenario:
            "A worker takes a 'charge customer' message from the queue, immediately acknowledges it so the queue deletes it, then calls the payment provider. If the call fails, the worker logs the error and moves on to the next message.",
          hints: [
            "What happens to the message if the worker crashes or the call fails after the acknowledgement?",
            "Which delivery guarantee does acknowledging first give you?",
          ],
          solution:
            "Acknowledging before doing the work is at-most-once delivery. If the worker crashes or the payment call fails, the message is already gone, so the charge silently never happens. Acknowledge only after the work succeeds (at-least-once), make the charge idempotent with a unique payment id so a redelivery can't charge twice, and send repeatedly failing messages to a dead-letter queue instead of just logging.",
          options: [
            {
              id: "too-slow",
              text: "Calling the payment provider inside a worker is too slow",
              correct: false,
              explanation: "Slow external calls are exactly what background workers are for.",
            },
            {
              id: "lost",
              text: "Acknowledging first means a failed or crashed charge is lost for good",
              correct: true,
              explanation: "Right. That's at-most-once delivery; for payments you want at-least-once plus idempotency.",
            },
            {
              id: "duplicates",
              text: "It will charge customers twice when messages are redelivered",
              correct: false,
              explanation: "Acknowledging first actually prevents redelivery. The risk here is losing charges, not doubling them.",
            },
          ],
        },
        {
          id: "poison-message",
          type: "short-answer",
          prompt:
            "One malformed message makes your consumer throw an error every time. The queue keeps redelivering it, and the consumer keeps failing. What's going wrong, and how would you handle it?",
          hints: [
            "Retrying helps with temporary failures. Is this one temporary?",
            "Where can a message go after it has failed a set number of times?",
          ],
          solution:
            "This is a 'poison message': retries will never succeed, and depending on the queue it may block messages behind it or waste capacity forever. Limit the number of attempts (with backoff between them), and after the limit move the message to a dead-letter queue. Alert on the dead-letter queue, inspect and fix the cause, then replay the messages if appropriate.",
          rubric: [
            "Recognises that the failure is permanent, so unlimited retries can't help",
            "Proposes a maximum retry count with backoff",
            "Moves failed messages to a dead-letter queue",
            "Mentions monitoring or alerting on the dead-letter queue and replaying after a fix",
          ],
          modelAnswer:
            "The message is poison: the failure isn't temporary, so retrying forever just burns capacity and, in an ordered queue, can block everything behind it. I'd retry a few times with exponential backoff, to cover genuinely temporary errors, and after, say, five failures move the message to a dead-letter queue. I'd alert when the dead-letter queue isn't empty, inspect the message to fix the bug or data, and then replay it to the main queue if it still matters.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Name two benefits of putting a queue between a web server and a slow task.",
        answer:
          "The user gets a fast response (the work happens later), the two sides are decoupled (either can fail or scale independently), and traffic spikes become a backlog instead of an overload.",
      },
      {
        question: "Why do at-least-once queues need idempotent consumers?",
        answer:
          "A message can be delivered more than once, for example if a consumer crashes after doing the work but before acknowledging. Idempotent processing makes the duplicate harmless.",
      },
      {
        question: "What is a dead-letter queue for?",
        answer:
          "Holding messages that keep failing after a set number of retries, so they don't block or waste the main queue and can be inspected and replayed later.",
      },
    ],
    summary:
      "Queues let you reply quickly and do slow or unreliable work in the background. They decouple producers and consumers and turn traffic spikes into backlogs. Most queues deliver at least once, so consumers must be idempotent; 'exactly-once' is really at-least-once plus deduplication. Retries with backoff handle temporary failures, dead-letter queues handle permanent ones, ordering is usually guaranteed only per key, and backpressure stops a backlog growing without limit.",
    commonMistakes: [
      "Queuing work the user needs to see the result of right away.",
      "Assuming each message is delivered exactly once, and writing consumers that break on duplicates.",
      "Acknowledging a message before the work succeeds.",
      "Retrying failed messages forever instead of using a dead-letter queue.",
    ],
    applicationQuestion: {
      question:
        "Users upload videos that take minutes to transcode. Uploads spike tenfold on Sunday evenings. How would you use a queue, and what would you watch?",
      answer:
        "Store the upload, then put a 'transcode video' message on a queue and reply immediately with a 'processing' status. A pool of workers consumes the queue, autoscaling on queue length; the Sunday spike becomes a backlog that drains over time. Make processing idempotent (keyed by video id) because delivery is at-least-once, retry with backoff, send repeated failures to a dead-letter queue, and alert on queue age so users aren't left waiting too long.",
    },
    visual: "queue-spike",
  },
  sources: [{ title: "system-design-notes: Distributed Message Queue", url: MQ_SOURCE }],
  status: "draft",
};
