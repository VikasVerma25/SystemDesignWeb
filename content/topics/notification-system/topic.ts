import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/10.%20Notification%20System";

export const notificationSystem: TopicInput = {
  id: "notification-system",
  title: "Notification system",
  stage: 3,
  summary:
    "Design a service that sends push, SMS and email notifications at scale: third-party providers, per-channel queues and workers, retries, deduplication, user settings and rate limits.",
  level: "intermediate",
  prerequisites: ["queues"],
  objectives: [
    "Scope a notification system and estimate its normal and peak sending rates",
    "Explain how push, SMS and email reach users through third-party providers",
    "Design a decoupled pipeline with notification servers, per-channel queues and workers",
    "Handle retries, duplicates, opt-outs, rate limits and delivery tracking, and explain why at-least-once delivery means duplicates are possible",
  ],
  glossary: ["push-notification", "device-token", "api", "rate-limiter", "idempotent", "single-point-of-failure", "horizontal-scaling", "database", "cache"],
  interviewProblemId: "notification-system",
  units: [
    {
      id: "requirements-and-channels",
      title: "Requirements, channels and providers",
      estimatedMinutes: 8,
      takeaways: [
        "You don't deliver push, SMS or email yourself: you call providers such as APNs, FCM, an SMS gateway or an email service.",
        "Collect contact details (device tokens, phone numbers, email addresses) when users install the app or sign up, and store several devices per user.",
        "Average rates are modest, but campaigns create huge peaks, so the design must absorb bursts.",
      ],
      interviewRelevance:
        "Interviewers want to hear the three channels named, the third-party providers behind them, and soft real-time requirements stated before any boxes are drawn.",
      activities: [
        {
          id: "channel-match",
          type: "match",
          prompt: "Match each kind of notification to the service that actually delivers it.",
          hints: [
            "Each mobile platform runs its own push service.",
            "Text messages and emails go through specialist companies, not the phone makers.",
          ],
          solution:
            "iOS push goes through Apple Push Notification service (APNs). Android push goes through Firebase Cloud Messaging (FCM). SMS goes through an SMS gateway provider such as Twilio. Email goes through an email delivery service such as SendGrid or Amazon SES. Your system's job is to decide what to send and hand it to the right provider.",
          pairs: [
            { left: "iPhone push notification", right: "Apple Push Notification service (APNs)" },
            { left: "Android push notification", right: "Firebase Cloud Messaging (FCM)" },
            { left: "Text message", right: "An SMS gateway provider (e.g. Twilio)" },
            { left: "Email", right: "An email delivery service (e.g. SendGrid or Amazon SES)" },
          ],
        },
        {
          id: "campaign-peak",
          type: "estimate",
          prompt:
            "Marketing wants to send a push notification to 10 million users, and all of them should arrive within 10 minutes. What sending rate must the push pipeline sustain?",
          answer: 16667,
          unit: "notifications per second",
          tolerance: 0.2,
          assumptions: [
            "10 million recipients, one notification each.",
            "The campaign must finish in 10 minutes (600 seconds).",
            "Sending is spread evenly across the 10 minutes.",
          ],
          hints: [
            "Rate = total notifications ÷ time available. Convert minutes to seconds first.",
            "10,000,000 ÷ 600 = ?",
          ],
          solution:
            "10 minutes = 600 seconds. 10,000,000 ÷ 600 ≈ 16,700 notifications per second. Compare that with the daily average: 10 million pushes spread over a day is only about 116 per second. A single campaign is over 100 times the average rate, which is why queues and horizontally scalable workers matter.",
        },
        {
          id: "device-token-mcq",
          type: "mcq",
          prompt:
            "A user has the app on a phone and a tablet. How should the system store what it needs to send them push notifications?",
          hints: [
            "Push providers address a specific app on a specific device.",
            "How many of those does this user have?",
          ],
          solution:
            "Each app install gets its own device token from APNs or FCM. Store a row per device (user ID, device token, platform, last updated) so a notification can go to all of the user's devices. Update or remove tokens when the provider reports them as invalid, for example after the app is uninstalled.",
          options: [
            {
              id: "phone",
              text: "Their phone number, since push works through the mobile network.",
              correct: false,
              explanation: "Push notifications are addressed by device token, not phone number. Phone numbers are for SMS.",
            },
            {
              id: "one-token",
              text: "A single device token on the user record, overwritten when they log in elsewhere.",
              correct: false,
              explanation: "Overwriting means only the most recent device gets notifications. The tablet would silently stop receiving them.",
            },
            {
              id: "many-tokens",
              text: "A device table with one row per device token, linked to the user ID.",
              correct: true,
              explanation: "Right. One user can have many devices, each with its own token, and tokens change over time.",
            },
          ],
        },
      ],
    },
    {
      id: "pipeline-design",
      title: "Notification servers, queues and workers",
      estimatedMinutes: 9,
      takeaways: [
        "Notification servers validate requests, look up users and templates, and put messages on queues; they don't call providers directly.",
        "One queue per channel isolates failures: a slow SMS provider doesn't hold up push or email.",
        "Workers pull from queues and call providers, and you scale them horizontally to match demand.",
      ],
      interviewRelevance:
        "The main design move interviewers look for is decoupling with queues, and being able to explain what problems that removes compared with a single server calling providers directly.",
      activities: [
        {
          id: "single-server-flaw",
          type: "spot-the-flaw",
          prompt: "What is the biggest problem with this first design?",
          scenario:
            "Other services call one notification server. For each request, it reads the user's contact details from the database, builds the message and calls APNs, FCM, the SMS provider or the email provider directly, waiting for the provider's response before returning.",
          hints: [
            "Count the servers. What happens if that one goes down?",
            "Also think about what happens to callers when a provider is slow.",
          ],
          solution:
            "Everything runs on one server that waits on external providers. It's a single point of failure (if it dies, nothing is sent), it's hard to scale (database lookups, templating and sending all compete on one machine), and a slow provider ties up the server and every caller waiting on it. The fix: run several stateless notification servers, put messages on per-channel queues, and let separate workers do the sending.",
          options: [
            {
              id: "db",
              text: "It should cache contact details instead of reading the database.",
              correct: false,
              explanation: "A cache helps, but it doesn't fix the main problem: one server doing all the work and waiting on slow providers.",
            },
            {
              id: "spof",
              text: "One server does everything synchronously: it's a single point of failure, hard to scale, and stalls whenever a provider is slow.",
              correct: true,
              explanation: "Yes. Decoupling with queues and workers addresses all three problems.",
            },
            {
              id: "providers",
              text: "It should run its own push and SMS infrastructure instead of using providers.",
              correct: false,
              explanation: "Not realistic: APNs and FCM are the standard routes to Apple and most Android devices when the app isn't running, and building an SMS network isn't practical.",
            },
          ],
        },
        {
          id: "send-order",
          type: "order-steps",
          prompt: "Put the steps of sending one push notification in order.",
          hints: [
            "The caller's request is accepted quickly; the actual sending happens later.",
            "The provider is only called after a worker picks the message off the queue.",
          ],
          solution:
            "A service calls the notification API. A notification server validates the request and checks the user's settings, looks up device tokens and renders the template, then puts the message on the push queue. A push worker takes it off the queue and calls APNs or FCM, then records the result in the notification log so failures can be retried and delivery can be tracked.",
          steps: [
            "A service (e.g. the payments service) calls the notification API",
            "A notification server validates the request and checks the user's notification settings",
            "The server looks up device tokens and fills in the message template",
            "The server puts the message on the push queue and returns",
            "A push worker takes the message off the queue and calls APNs or FCM",
            "The worker records the outcome in the notification log",
          ],
        },
      ],
    },
    {
      id: "reliability-and-tradeoffs",
      title: "Retries, duplicates and user control",
      estimatedMinutes: 9,
      takeaways: [
        "Persist notifications and retry failures with backoff, so a provider outage delays messages rather than losing them.",
        "Retries make delivery at-least-once, so duplicates are possible; deduplicate by event ID, but don't promise exactly-once.",
        "Respect user settings and opt-outs, rate-limit per user, and track delivery events to measure what works.",
      ],
      interviewRelevance:
        "The deep dive in this question is reliability: interviewers ask 'what if the provider is down?' and 'can a user get the same notification twice?' Clear answers about retries and duplicates separate strong candidates.",
      activities: [
        {
          id: "crash-after-send",
          type: "predict-reveal",
          prompt:
            "A worker takes a message off the queue, calls APNs successfully, and then crashes before it can acknowledge the message. The queue redelivers unacknowledged messages. What does the user experience?",
          hints: [
            "From the queue's point of view, was the message finished?",
            "The provider already did its job once.",
          ],
          solution:
            "The queue never got the acknowledgement, so after a timeout it hands the message to another worker, which sends it again. The user may get the same notification twice. This is at-least-once delivery: the system prefers a rare duplicate to a lost message. A deduplication check (has this event ID already been sent?) catches most duplicates, but not this exact case if the crash happens between sending and recording.",
          options: [
            { id: "none", text: "They get nothing, because the worker crashed.", correct: false, explanation: "The provider was already called successfully before the crash, so at least one copy was sent." },
            { id: "twice", text: "They may get the notification twice.", correct: true, explanation: "Right. The message is redelivered and sent again, because the queue can't know the first attempt succeeded." },
            { id: "once", text: "Exactly one notification, because queues guarantee exactly-once delivery.", correct: false, explanation: "Typical queues guarantee at-least-once. Redelivery after a crash is exactly how they avoid losing messages." },
          ],
          reveal:
            "The message is redelivered and sent a second time. Without the acknowledgement, the queue must assume the work failed. That's the trade-off of at-least-once delivery: a crash doesn't lose the message, but it can be sent twice. Deduplicating on an event ID shrinks the window, but a crash between 'sent' and 'recorded' can still cause a repeat.",
        },
        {
          id: "pre-send-checks",
          type: "multi-select",
          prompt: "Which checks should happen before a notification is sent to a provider? Select all that apply.",
          hints: [
            "Think about what the user has asked for, and about not overwhelming them.",
            "One option would make every notification slower without protecting the user at all.",
          ],
          solution:
            "Check the user's settings (have they opted out of this channel or category?), apply a per-user rate limit so they aren't flooded, and skip events that have already been sent (deduplication by event ID). Waiting for the user to open the previous notification isn't a sensible gate: most notifications are never opened, so it would block nearly everything.",
          options: [
            { id: "settings", text: "The user hasn't opted out of this channel or category", correct: true, explanation: "Sending after an opt-out annoys users and, for marketing email and SMS, can break the law." },
            { id: "rate", text: "The user hasn't hit a per-user notification limit", correct: true, explanation: "Too many notifications make people disable them entirely." },
            { id: "dedupe", text: "This event ID hasn't already been sent", correct: true, explanation: "Catches duplicates caused by retries and redelivery." },
            {
              id: "opened",
              text: "The user has opened the previous notification",
              correct: false,
              explanation: "Most notifications are never opened, so this would block nearly every message, including important ones.",
            },
          ],
        },
        {
          id: "provider-outage",
          type: "short-answer",
          prompt: "The SMS provider is down for 20 minutes. Describe how your design behaves and what you would add to keep SMS reliable.",
          hints: [
            "Where do SMS messages wait while the provider is unavailable? Does that affect push or email?",
            "Think about retry timing and about having more than one provider.",
          ],
          solution:
            "SMS workers get errors and don't acknowledge messages, so they stay in the SMS queue or are retried with exponential backoff (waiting longer between each attempt). Push and email are unaffected because they use separate queues and workers. After a set number of attempts, move messages to a dead-letter queue for inspection. To reduce the impact, configure a second SMS provider and fail over to it, and alert the on-call team when the error rate climbs. Time-sensitive messages such as one-time passcodes may be worth dropping after they expire rather than sending late.",
          rubric: [
            "Messages are kept (in the queue or a retry store) rather than lost",
            "Retries use backoff and have a limit, with a dead-letter queue or similar",
            "Other channels are isolated by their own queues",
            "Mentions a fallback provider, alerting, or expiring time-sensitive messages",
          ],
          modelAnswer:
            "SMS messages build up in the SMS queue while workers retry with exponential backoff; push and email carry on because they have their own queues. After several failed attempts a message goes to a dead-letter queue. I'd add a second SMS provider to fail over to, alert on provider error rates, and give one-time passcodes an expiry so we don't send them after they're useless.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why does the design use a separate queue for each channel?",
        answer:
          "To isolate failures and load: if the SMS provider is slow or down, SMS messages wait in their queue while push and email keep flowing. Each channel's workers can also be scaled independently.",
      },
      {
        question: "Why can a user receive the same notification twice, and what reduces it?",
        answer:
          "Retries and queue redelivery give at-least-once delivery, so a message whose success wasn't recorded may be sent again. Deduplicating on an event ID reduces duplicates but can't remove them entirely.",
      },
      {
        question: "What contact information must the system store for each channel?",
        answer: "Device tokens (one per app install, several per user) for push, a phone number for SMS and an email address for email, collected at install or sign-up.",
      },
    ],
    summary:
      "A notification system accepts requests from other services, checks user settings and rate limits, fills in templates, and puts messages on a queue per channel. Workers pull from the queues and call third-party providers (APNs, FCM, SMS and email services), retrying with backoff and logging every outcome. Because retries give at-least-once delivery, duplicates are possible and are reduced by deduplicating on event IDs.",
    commonMistakes: [
      "Calling providers directly and synchronously from the request path.",
      "Promising exactly-once delivery instead of explaining at-least-once and deduplication.",
      "Forgetting user opt-outs, per-user rate limits and multiple devices per user.",
    ],
    applicationQuestion: {
      question: "A bank wants one-time passcodes sent by SMS within seconds, even during a marketing campaign that queues millions of promotional texts. What would you change?",
      answer:
        "Separate the traffic by priority: give transactional messages such as passcodes their own high-priority queue and workers, so they don't wait behind promotional texts. Give passcodes a short expiry so stale ones are dropped instead of sent late, keep a fallback SMS provider, and rate-limit the promotional queue so it can't use up the provider's throughput.",
    },
  },
  sources: [{ title: "system-design-notes: Notification System", url: SOURCE }],
  status: "draft",
};
