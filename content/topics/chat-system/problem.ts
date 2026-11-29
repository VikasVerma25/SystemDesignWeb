import type { InterviewProblemInput } from "../../schema";

export const problem: InterviewProblemInput = {
  id: "chat-system",
  title: "Design a chat system",
  prompt: "Design a chat application like WhatsApp or Facebook Messenger that supports one-to-one and small group conversations in real time.",
  context:
    "A 45-minute interview. The interviewer expects you to work out the scope, explain how messages reach the receiver in real time, and handle presence, multiple devices and failures. Clear reasoning matters more than naming specific products.",
  difficulty: "intermediate",
  relatedTopics: ["chat-system", "queues", "stateless", "load-balancing", "unique-id-generator", "key-value-store"],
  clarifyingQuestions: [
    { question: "Is this one-to-one, group chat, or both?", answer: "Both. Groups have at most 100 members." },
    { question: "How many users?", answer: "50 million daily active users." },
    { question: "Text only, or media too?", answer: "Text only for now; messages are under 1,000 characters." },
    { question: "Do we need online status and multiple devices?", answer: "Yes. Show whether friends are online, and one account can be logged in on several devices at once." },
    { question: "What about users who aren't connected?", answer: "They should get a push notification, and see the message when they open the app." },
    { question: "How long do we keep history? Is end-to-end encryption required?", answer: "Keep history forever. Encryption is out of scope for this interview." },
  ],
  steps: {
    requirements: {
      guidance: "List functional and non-functional requirements after asking your clarifying questions. Mark what's in and out of scope.",
      hints: [
        "Functional: sending, receiving, groups, presence, devices, notifications, history.",
        "Non-functional: delivery delay, not losing messages, ordering within a conversation, availability.",
      ],
      reference:
        "Functional: 1:1 and group chat (up to 100 members), text messages up to 1,000 characters, online presence, multi-device sync, push notifications for offline users, permanent history. Non-functional: low delivery delay (well under a second when both are online), no message loss once the sender sees 'sent', consistent order within a conversation, high availability, scale to 50M DAU. Out of scope: media, end-to-end encryption, voice and video.",
    },
    estimation: {
      guidance: "Estimate message rate, concurrent connections, and storage growth. State every assumption.",
      hints: [
        "Assume an average number of messages per user per day, then divide by 86,400.",
        "For connections, assume what fraction of users are online at peak and how many connections one server can hold.",
      ],
      reference:
        "Assume 40 messages per user per day: 50M × 40 = 2B messages/day ≈ 23,000/s on average, maybe 50,000 to 70,000/s at peak. Storage: assume 100 bytes per message including metadata: 2B × 100 B = 200 GB/day ≈ 73 TB/year before replication. Connections: if 20% are online at peak, 10M concurrent WebSockets; at an assumed 100,000 per server, about 100 chat servers plus spare capacity.",
    },
    "api-data-model": {
      guidance: "Define how clients talk to the system (which calls use HTTP, which use the WebSocket) and the main tables.",
      hints: [
        "Login, profile and group management are ordinary request-response calls. Messages flow over the WebSocket.",
        "Messages are read by conversation, newest first. What should the partition key and sort key be?",
      ],
      reference:
        "HTTP: POST /login, GET /users/{id}, POST /groups, POST /groups/{id}/members, GET /conversations/{id}/messages?after={messageId}. WebSocket frames: send {clientMsgId, conversationId, text}; receive {messageId, conversationId, from, text}; ack and read-receipt frames. Messages table (key-value / wide-column store): partition key conversation_id, sort key message_id, then sender_id, text, created_at. Users, friends and groups in a relational database. Per-device cursor: (user_id, device_id, conversation_id) → last_seen_message_id.",
    },
    "high-level-design": {
      guidance: "Draw the main components and how they connect. Separate the stateless and stateful parts.",
      hints: [
        "Which servers must remember who is connected, and which can be interchangeable?",
        "Clients need a way to find a chat server. Messages need somewhere durable to live, and offline users need another delivery path.",
      ],
      reference:
        "Clients use HTTP through a load balancer to stateless API servers (auth, profiles, groups) backed by a relational user database. Service discovery (e.g. ZooKeeper) gives each client a chat server; the client holds a WebSocket to it. Chat servers put messages on a queue; workers persist them to the message store and route them to the receiver's chat server, or to the push notification service if the receiver is offline. A presence service tracks online status in a fast key-value store, fed by heartbeats.",
    },
    "data-flows": {
      guidance: "Walk through sending a 1:1 message, a group message, and a device reconnecting after being offline.",
      hints: [
        "1:1: where does the message ID come from, when is it stored, and how is Bob's chat server found?",
        "Reconnect: how does a device know what it missed?",
      ],
      reference:
        "1:1: Alice sends over her WebSocket → her chat server assigns a message ID (per-conversation sequence or time-sortable ID) → message goes on the queue → it's stored → a worker looks up Bob's active connections → his chat servers push it to each device; if none, a push notification is sent → Alice gets an ack once it's stored. Group: same, but the worker writes the message to each member's inbox (fan-out on write, fine for up to 100 members) and pushes to online members. Reconnect: the device connects via service discovery and requests messages after its last seen ID for each conversation.",
    },
    "deep-dive": {
      guidance: "Go deep on one or two areas. Good choices: real-time transport, message ordering and storage, or presence.",
      hints: [
        "Compare polling, long polling and WebSockets, and explain why.",
        "For presence, think about what happens when a phone's connection flickers.",
      ],
      reference:
        "Transport: short polling wastes requests and adds delay; long polling holds connections but needs a new request per message and makes disconnects hard to detect; WebSockets give one two-way connection, so the server can push instantly. Ordering: server-assigned IDs increasing within each conversation, never client clocks. Presence: the client sends a heartbeat every ~5 s; the user is marked offline only after ~30 s without one, which stops flicker. Status changes are pushed to friends; for big groups, presence is fetched on demand instead.",
    },
    "bottlenecks-tradeoffs": {
      guidance: "What breaks first, what fails, and what happens then? Name your trade-offs.",
      hints: [
        "Think about a chat server crash, a slow message store, and a very large group.",
        "Where can duplicates come from, and how does the client deal with them?",
      ],
      reference:
        "Chat server crash: clients reconnect with random back-off to a new server from discovery and catch up via last seen IDs; an acknowledged message is never only in server memory, because it's stored before being acked. Slow store: the queue absorbs bursts; acking only after storage trades a little latency for never losing an acknowledged message (assuming the store is replicated). Large groups: fan-out on write becomes too expensive, so switch to a shared channel log read on demand. Duplicates: retries mean at-least-once delivery; client message IDs let the server and receiver drop repeats. Presence fan-out is costly for users with many contacts, so limit it.",
    },
    summary: {
      guidance: "Summarise the design in a few sentences and say what you'd add with more time.",
      hints: [
        "Restate the key decisions: transport, stateful vs stateless servers, storage, ordering, presence.",
        "Improvements: media, encryption, very large channels, multi-region.",
      ],
      reference:
        "Clients hold WebSockets to stateful chat servers chosen by service discovery, while stateless API servers handle everything else. Messages get per-conversation ordered IDs, flow through a queue, are stored in a wide-column store partitioned by conversation, and are pushed to online devices or trigger push notifications. Presence uses heartbeats with a timeout; devices catch up using their last seen IDs. With more time: media via object storage and a CDN, end-to-end encryption, large channels with fan-out on read, and multi-region deployment.",
    },
  },
  referenceArchitecture: {
    nodes: [
      { id: "client", kind: "client", label: "Mobile / web app" },
      { id: "lb", kind: "load-balancer", label: "Load balancer" },
      { id: "api", kind: "service", label: "API servers (stateless)" },
      { id: "discovery", kind: "service", label: "Service discovery" },
      { id: "chat", kind: "service", label: "Chat servers (WebSocket)" },
      { id: "presence", kind: "service", label: "Presence service" },
      { id: "queue", kind: "queue", label: "Message queue" },
      { id: "worker", kind: "worker", label: "Delivery workers" },
      { id: "push", kind: "service", label: "Push notification service" },
      { id: "msgdb", kind: "database", label: "Message store (wide-column)" },
      { id: "userdb", kind: "database", label: "Users, friends, groups" },
      { id: "kv", kind: "cache", label: "Presence and connection map" },
    ],
    edges: [
      { from: "client", to: "lb", label: "HTTPS" },
      { from: "lb", to: "api", label: "" },
      { from: "api", to: "userdb", label: "read / write" },
      { from: "api", to: "discovery", label: "pick chat server" },
      { from: "client", to: "chat", label: "WebSocket" },
      { from: "chat", to: "presence", label: "heartbeats" },
      { from: "presence", to: "kv", label: "status" },
      { from: "chat", to: "queue", label: "new message" },
      { from: "queue", to: "worker", label: "" },
      { from: "worker", to: "msgdb", label: "store" },
      { from: "worker", to: "kv", label: "find receiver" },
      { from: "worker", to: "chat", label: "deliver" },
      { from: "worker", to: "push", label: "offline users" },
    ],
  },
  alternatives: [
    "Long polling instead of WebSockets: simpler infrastructure and works on restrictive networks, at the cost of more requests and harder disconnect detection.",
    "A relational database for messages at small scale: fine for a startup, but needs sharding by conversation as volume grows.",
    "Fan-out on read for all groups: cheaper writes, and the natural choice once channels get very large.",
    "Per-conversation sequence numbers instead of time-sortable IDs: strict order, but needs one owner per conversation to hand out numbers.",
  ],
  commonMistakes: [
    "Jumping to WebSockets without explaining why polling and long polling fall short.",
    "Treating chat servers as stateless and load balancing each message randomly.",
    "Ordering messages by the sender's device clock.",
    "Forgetting offline users, multiple devices or presence flicker.",
    "Acknowledging messages before they're stored, so a crash loses them.",
  ],
  followUpQuestions: [
    "How would you add image and video messages?",
    "How would you support channels with a million members?",
    "How would you add read receipts and typing indicators?",
    "How would end-to-end encryption change the design?",
    "How would you run this across several regions?",
  ],
  status: "draft",
};
