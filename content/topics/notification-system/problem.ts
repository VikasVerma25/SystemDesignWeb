import type { InterviewProblemInput } from "../../schema";

export const problem: InterviewProblemInput = {
  id: "notification-system",
  title: "Design a notification system",
  prompt:
    "Design a system that lets other services send push notifications, SMS messages and emails to users, at scale and reliably.",
  context:
    "A 45-minute interview. The interviewer hasn't said which channels, how many messages, or how fast they must arrive. Ask first. They care most about how you keep sending reliable when providers fail and traffic spikes.",
  difficulty: "intermediate",
  relatedTopics: ["notification-system", "queues", "rate-limiter", "caching"],
  clarifyingQuestions: [
    { question: "Which channels must we support?", answer: "Push notifications (iOS and Android), SMS and email." },
    { question: "Does delivery need to be real-time?", answer: "Soft real-time. Users should get them quickly, but a few seconds' delay under heavy load is acceptable." },
    { question: "How many notifications per day?", answer: "About 10 million push, 1 million SMS and 5 million email per day. Marketing campaigns can send millions at once." },
    { question: "What triggers notifications?", answer: "Other internal services (payments, shipping, social features) call us, and scheduled campaigns." },
    { question: "Can users opt out?", answer: "Yes. Users can turn off each channel and each category, such as marketing, separately." },
    { question: "Is it acceptable for a user to receive a duplicate?", answer: "Rarely, yes. Losing an important notification is worse than an occasional duplicate, but keep duplicates to a minimum." },
  ],
  steps: {
    requirements: {
      guidance: "List functional and non-functional requirements. Name the channels and say what's out of scope.",
      hints: [
        "Functional: who sends, through which channels, and what control users have.",
        "Non-functional: think about latency (soft real-time), reliability (don't lose messages), scale and burstiness.",
      ],
      reference:
        "Functional: internal services send notifications to a user by push (iOS, Android), SMS or email; support templates; users can opt out per channel and category; support scheduled and bulk sends; track delivery status. Non-functional: soft real-time delivery (seconds), no lost notifications (reliability over strict once-only delivery), handle 16M/day with large bursts, scale horizontally, and isolate failures between channels. Out of scope: building our own push or SMS infrastructure (we use APNs, FCM, an SMS gateway and an email service).",
    },
    estimation: {
      guidance: "Estimate the average and peak sending rates, and the storage for the notification log.",
      hints: [
        "Add up the daily volumes and divide by 86,400 for the average.",
        "For the peak, imagine a campaign to 10 million users that must finish in 10 minutes.",
      ],
      reference:
        "Daily: 10M + 1M + 5M = 16M notifications ≈ 16M / 86,400 ≈ 185/s on average. Peak: a 10M-user push campaign in 10 minutes = 10M / 600 ≈ 16,700/s, about 90 times the average, so the system must absorb bursts. Log storage: assume ~1 KB per notification record (IDs, channel, status, timestamps, rendered content) → 16 GB/day ≈ 5.8 TB/year, so keep detailed logs for a limited period (say 90 days, about 1.4 TB) and archive older data.",
    },
    "api-data-model": {
      guidance: "Define the internal API that services call, and the main tables.",
      hints: [
        "The caller should send a user, a template and its values, not raw contact details.",
        "Which tables do you need for contact details, preferences and tracking? Remember users have several devices.",
      ],
      reference:
        "POST /v1/notifications with {eventId, userIds, templateId, params, channels, priority} returns 202 Accepted with a notification ID; callers authenticate with an app key and secret. GET /v1/notifications/{id} returns status. Tables: users (user_id, email, phone, locale); devices (device_id, user_id, token, platform, last_seen_at); settings (user_id, channel, category, opted_in); templates (template_id, channel, locale, body); notification_log (notification_id, event_id, user_id, channel, status, attempts, created_at, updated_at). The eventId from the caller is used for deduplication.",
    },
    "high-level-design": {
      guidance: "Draw the components and how they connect. Use the architecture builder, then explain why each part is there.",
      hints: [
        "Start with services calling a notification API. What should sit between that API and the slow external providers?",
        "One queue for everything, or one per channel? What happens when one provider is slow?",
      ],
      reference:
        "Internal services → load balancer → stateless notification servers. Servers read user details, devices, settings and templates from a database (with a cache in front), then enqueue messages on one queue per channel (iOS push, Android push, SMS, email). Workers per channel consume their queue and call APNs, FCM, the SMS provider or the email provider, and write outcomes to the notification log. A scheduler or campaign service feeds bulk sends in batches. Delivery events flow asynchronously to analytics.",
    },
    "data-flows": {
      guidance: "Walk through sending one notification from the calling service to the user's device, including a failure.",
      hints: [
        "What does the notification server check before enqueueing?",
        "What does a worker do when the provider returns an error?",
      ],
      reference:
        "Happy path: the payments service calls POST /v1/notifications → a notification server authenticates the caller, checks the eventId hasn't been seen, checks the user's settings and per-user rate limit, loads device tokens and renders the template → writes a pending row to the notification log → enqueues one message per device on the push queue → returns 202. A push worker dequeues, calls APNs or FCM, marks the log row sent and acknowledges the message. Failure: the provider times out → the worker doesn't acknowledge, or re-enqueues with a retry count and backoff delay → after N attempts the message moves to a dead-letter queue and the log row is marked failed. If the provider reports an invalid token, the device row is removed.",
    },
    "deep-dive": {
      guidance: "Go deep on reliability: how you avoid losing messages, and how you handle the duplicates that retries cause.",
      hints: [
        "Retries mean a message may be sent more than once. What delivery guarantee does that give you?",
        "What identifier lets you detect that you've already sent something?",
      ],
      reference:
        "Persist every notification (durable queue plus the notification log) before sending, so worker crashes don't lose messages. Retry failures with exponential backoff and a cap, then dead-letter. This gives at-least-once delivery: a worker that sends and then crashes before acknowledging will cause a resend. Reduce duplicates by deduplicating on eventId (plus user and channel): check a cache or the log before sending, and mark sent immediately after the provider accepts. Exactly-once to a device can't be guaranteed because the external provider's behaviour after a timeout is outside our control; we accept rare duplicates over lost messages, which matches the requirement.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What breaks first, what fails, and what did you trade off?",
      hints: [
        "Think about campaigns, provider outages and provider rate limits.",
        "What happens to urgent messages like one-time passcodes during a big campaign?",
      ],
      reference:
        "Campaign bursts: queues absorb them; autoscale workers on queue depth; send at a controlled rate to stay under provider limits. Provider outage: per-channel queues isolate it; configure a fallback SMS or email provider; alert on error rate. Priority: give transactional messages (passcodes, receipts) a separate high-priority queue, and expire passcodes rather than sending late. Database load: cache settings, devices and templates. Notification log growth: partition by date and archive. Trade-offs: asynchronous design (callers get 202, not 'delivered'); at-least-once (rare duplicates) over at-most-once (lost messages); more infrastructure than a single service.",
    },
    summary: {
      guidance: "Summarise the design in a few sentences and say what you'd improve with more time.",
      hints: [
        "Restate the pipeline: API, checks, per-channel queues, workers, providers, log.",
        "Mention improvements such as smart send times, digesting, or multi-region.",
      ],
      reference:
        "Stateless notification servers accept requests, check deduplication, settings and rate limits, render templates and enqueue onto per-channel queues; workers call APNs, FCM, SMS and email providers with retries and backoff, logging every outcome. It handles about 185/s on average and campaign peaks around 17k/s, with at-least-once delivery and event-ID deduplication. With more time: digesting several notifications into one, choosing send times per user's time zone, fallback across channels (push failed, try email), and a multi-region deployment.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "services", kind: "client", label: "Internal services" },
      { id: "lb", kind: "load-balancer", label: "Load balancer" },
      { id: "notif", kind: "service", label: "Notification servers" },
      { id: "cache", kind: "cache", label: "Cache (settings, devices, templates)" },
      { id: "db", kind: "database", label: "User, device and settings DB" },
      { id: "push-q", kind: "queue", label: "Push queues (iOS, Android)" },
      { id: "sms-q", kind: "queue", label: "SMS queue" },
      { id: "email-q", kind: "queue", label: "Email queue" },
      { id: "push-w", kind: "worker", label: "Push workers → APNs / FCM" },
      { id: "sms-w", kind: "worker", label: "SMS workers → SMS provider" },
      { id: "email-w", kind: "worker", label: "Email workers → email provider" },
      { id: "log", kind: "database", label: "Notification log" },
    ],
    edges: [
      { from: "services", to: "lb", label: "send request" },
      { from: "lb", to: "notif", label: "" },
      { from: "notif", to: "cache", label: "lookup" },
      { from: "notif", to: "db", label: "on miss" },
      { from: "notif", to: "push-q", label: "enqueue" },
      { from: "notif", to: "sms-q", label: "enqueue" },
      { from: "notif", to: "email-q", label: "enqueue" },
      { from: "push-q", to: "push-w", label: "" },
      { from: "sms-q", to: "sms-w", label: "" },
      { from: "email-q", to: "email-w", label: "" },
      { from: "push-w", to: "log", label: "status" },
      { from: "sms-w", to: "log", label: "status" },
      { from: "email-w", to: "log", label: "status" },
    ],
  },
  alternatives: [
    "A single queue with a channel field instead of one queue per channel: simpler, but a slow provider can hold up other channels.",
    "Calling providers synchronously from the notification servers: fine for low volume, but couples callers to provider latency and outages.",
    "Using a managed notification service (e.g. Amazon SNS or a commercial platform) instead of running your own workers: less to build, less control over retries and cost.",
  ],
  commonMistakes: [
    "Calling APNs, FCM or SMS providers directly in the request path without a queue.",
    "Assuming providers never fail and not designing retries or fallbacks.",
    "Promising exactly-once delivery instead of explaining at-least-once plus deduplication.",
    "Forgetting user opt-outs, per-user rate limits, or that a user can have several devices.",
    "Estimating only the daily average and ignoring campaign peaks.",
  ],
  followUpQuestions: [
    "How would you make sure one-time passcodes are never delayed by a marketing campaign?",
    "How would you combine several notifications into a single digest?",
    "How would you send notifications at a sensible local time for users in different time zones?",
    "How would you measure whether notifications are actually being delivered and opened?",
  ],
  status: "draft",
};
