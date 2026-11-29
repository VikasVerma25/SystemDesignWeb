import type { TopicInput } from "../../schema";

const SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/12.%20Chat%20System";

export const chatSystem: TopicInput = {
  id: "chat-system",
  title: "Chat system",
  stage: 3,
  summary:
    "Design a chat app like WhatsApp or Slack: real-time connections, stateful chat servers, message storage and ordering, group fan-out, online presence and offline delivery.",
  level: "intermediate",
  prerequisites: ["queues", "stateless"],
  objectives: [
    "Compare polling, long polling and WebSockets and explain why chat usually uses WebSockets",
    "Split a chat system into stateless API services and stateful chat servers, and explain how clients find a chat server",
    "Choose a message store and an ordering scheme for messages in a conversation",
    "Design group fan-out, online presence, multi-device sync and offline delivery, including what happens when parts fail",
  ],
  glossary: ["websocket", "long-polling", "heartbeat", "service-discovery", "fan-out-on-write", "fan-out-on-read", "push-notification", "stateless", "load-balancer", "nosql", "dau"],
  interviewProblemId: "chat-system",
  units: [
    {
      id: "requirements-connections",
      title: "Requirements and real-time connections",
      estimatedMinutes: 8,
      takeaways: [
        "Pin down the scope first: 1:1 or group, group size, presence, multiple devices, push notifications, and scale.",
        "Plain HTTP is client-initiated, so the hard part of chat is letting the server push messages to the receiver.",
        "Polling wastes requests, long polling is better but awkward, and WebSockets give a cheap two-way connection, which is why chat usually uses them.",
      ],
      interviewRelevance:
        "'How does the server send a message to the receiver?' is the first real question in any chat interview. Comparing the three techniques shows you understand the trade-off instead of just naming WebSockets.",
      activities: [
        {
          id: "connection-match",
          type: "match",
          prompt: "Match each technique to how it behaves.",
          hints: [
            "Two of them use ordinary request-response HTTP; one keeps a connection open in both directions.",
            "The difference between the two HTTP ones is whether the server answers straight away or waits.",
          ],
          solution:
            "Short polling asks on a timer and the server answers immediately, often with nothing. Long polling asks and the server waits until there's news or a timeout. A WebSocket is one long-lived connection where either side can send at any time. Server-sent events (SSE) are a one-way stream from server to client over HTTP.",
          pairs: [
            { left: "Short polling", right: "Client asks every few seconds; most answers are empty" },
            { left: "Long polling", right: "Server holds the request open until a message arrives or it times out" },
            { left: "WebSocket", right: "One persistent connection; client and server can both send at any time" },
            { left: "Server-sent events", right: "Server streams updates one way; the client still sends using normal requests" },
          ],
        },
        {
          id: "chat-qps",
          type: "estimate",
          prompt: "Using the assumptions, roughly how many messages per second does the system handle on average?",
          answer: 23000,
          unit: "messages per second",
          tolerance: 0.3,
          assumptions: [
            "50 million daily active users.",
            "Each user sends 40 messages per day on average.",
            "A day has 86,400 seconds; ignore peaks for this estimate.",
          ],
          hints: [
            "Work out messages per day first, then divide by seconds in a day.",
            "50 million × 40 = 2 billion messages per day. Round 86,400 to about 100,000 for a quick check.",
          ],
          solution:
            "Messages per day = 50,000,000 × 40 = 2,000,000,000. Per second = 2,000,000,000 / 86,400 ≈ 23,000. With 100,000 as a rough divisor you'd get 20,000, close enough. Peaks might be 2 to 3 times higher, so plan for roughly 50,000 to 70,000 messages per second at busy times.",
        },
        {
          id: "why-websocket",
          type: "mcq",
          prompt: "Why is plain request-response HTTP a poor fit for delivering chat messages to the receiver?",
          hints: [
            "Think about who starts an HTTP exchange.",
            "The sender's app can easily send a request. What about the receiver's app, which doesn't know a message exists yet?",
          ],
          solution:
            "In HTTP the client always starts the exchange. Sending is easy (the sender makes a request), but the receiver has no way to know a message is waiting unless the server can push it. That's the gap polling, long polling and WebSockets each try to fill.",
          options: [
            {
              id: "slow",
              text: "HTTP requests are too slow to carry short text messages.",
              correct: false,
              explanation: "A small HTTP request is fast enough. The problem is direction, not speed.",
            },
            {
              id: "direction",
              text: "Only the client can start an HTTP exchange, so the server can't push a new message to the receiver.",
              correct: true,
              explanation: "Right. The receiver doesn't know to ask, so the server needs a way to push, or the client must keep asking.",
            },
            {
              id: "encryption",
              text: "HTTP can't be encrypted, and chat must be private.",
              correct: false,
              explanation: "HTTPS encrypts HTTP traffic. Privacy isn't what rules out plain request-response.",
            },
          ],
        },
      ],
    },
    {
      id: "high-level-design",
      title: "Chat servers, discovery and message storage",
      estimatedMinutes: 9,
      takeaways: [
        "Keep login, profiles and group management on stateless API servers; put the long-lived connections on stateful chat servers.",
        "Service discovery picks a healthy chat server for each client, usually based on location and load.",
        "Store messages in a horizontally scalable key-value or wide-column store, keyed by conversation and ordered by an ID that increases within that conversation.",
      ],
      interviewRelevance:
        "Interviewers want to see you separate stateful and stateless parts and justify the message store with the access pattern (recent messages per conversation, huge write volume), not just pick a database by name.",
      activities: [
        {
          id: "message-flow-order",
          type: "order-steps",
          prompt: "Put the steps of a 1:1 message from Alice to Bob (both online) in order.",
          hints: [
            "The message needs an ID before it's stored or forwarded.",
            "Storage and delivery are separate steps. Delivery happens through the chat server Bob is connected to.",
          ],
          solution:
            "Alice's app sends over her WebSocket to her chat server. The chat server gets an ID for the message, puts it on a message queue, and it's persisted in the message store. A delivery step then looks up which chat server Bob is connected to and forwards it there, and Bob's chat server pushes it down his WebSocket. Alice's app shows it as sent once the server acknowledges it.",
          steps: [
            "Alice's app sends the message over her WebSocket to chat server 1",
            "Chat server 1 assigns a message ID that orders it within the conversation",
            "The message is placed on a queue and saved in the message store",
            "The system looks up which chat server Bob is connected to",
            "Bob's chat server pushes the message down Bob's WebSocket",
          ],
        },
        {
          id: "timestamp-flaw",
          type: "spot-the-flaw",
          prompt: "What's the weakness in this ordering scheme?",
          scenario:
            "Messages are stored with their sender's phone clock time (created_at), and each conversation is displayed sorted by created_at. Two people in a group send messages within the same second from different phones.",
          hints: [
            "Are clocks on different devices guaranteed to agree?",
            "What if two messages carry the same time, or one phone's clock is a minute fast?",
          ],
          solution:
            "Client clocks drift and can be set to anything, and two messages can share a timestamp, so sorting by them gives unstable or wrong order. Use an ID assigned on the server side that increases within each conversation: a per-conversation sequence number, or a time-sortable unique ID such as a Snowflake-style ID.",
          options: [
            {
              id: "too-big",
              text: "Timestamps take up too much storage.",
              correct: false,
              explanation: "A timestamp is 8 bytes; storage isn't the issue.",
            },
            {
              id: "slow-sort",
              text: "Sorting by time is too slow to do on every read.",
              correct: false,
              explanation: "If the store keeps rows ordered by the sort key, reading the latest messages is cheap. The problem is correctness.",
            },
            {
              id: "clock-skew",
              text: "Device clocks disagree and can tie, so messages may appear in the wrong or an unstable order.",
              correct: true,
              explanation: "Yes. Order should come from an ID the server assigns, which increases within the conversation.",
            },
          ],
        },
        {
          id: "store-choice",
          type: "multi-select",
          prompt: "Why do many chat systems store messages in a key-value or wide-column store (such as Cassandra or HBase) rather than one relational database? Select all that apply.",
          hints: [
            "Look at the volume: billions of new rows a day that are rarely updated.",
            "How are messages read? Mostly the latest page of one conversation. One option is something these stores are actually weaker at.",
          ],
          solution:
            "The data is huge, append-heavy and mostly read as 'latest messages in this conversation', which fits a store partitioned by conversation and sorted by message ID. These stores scale out horizontally and keep low latency. They do not give you easier multi-row transactions or joins; that's a relational strength you're giving up.",
          options: [
            { id: "scale", text: "They scale horizontally to billions of messages by spreading partitions across many machines", correct: true, explanation: "The total volume quickly outgrows one machine, so horizontal scaling matters." },
            { id: "pattern", text: "The access pattern is simple: append new messages and read recent ones by conversation", correct: true, explanation: "A partition key of conversation ID plus a sort key of message ID matches this exactly." },
            { id: "latency", text: "They offer low, predictable latency for these key-based reads and writes", correct: true, explanation: "Lookups by key avoid expensive query planning and joins." },
            { id: "joins", text: "They make joins and multi-row transactions easier", correct: false, explanation: "The opposite: relational databases are better at joins and transactions. Chat rarely needs them for messages." },
          ],
        },
      ],
    },
    {
      id: "presence-groups-failures",
      title: "Groups, presence, devices and failures",
      estimatedMinutes: 9,
      takeaways: [
        "Small groups can copy each message into every member's inbox (fan-out on write); very large channels are better read from one shared log.",
        "Presence uses heartbeats with a timeout, so a brief network blip doesn't flip a user offline.",
        "Each device remembers the latest message ID it has; offline users get push notifications and catch up when they reconnect.",
      ],
      interviewRelevance:
        "Deep dives in chat interviews usually go to group delivery, presence and failure handling. Explaining when fan-out stops working and how presence avoids flicker shows real design judgement.",
      activities: [
        {
          id: "heartbeat-predict",
          type: "predict-reveal",
          prompt:
            "Bob's app sends a heartbeat every 5 seconds, and the presence service marks a user offline if no heartbeat arrives for 30 seconds. Bob's train goes through a tunnel and he loses signal for 12 seconds. What do his friends see?",
          hints: [
            "Compare the gap in heartbeats with the timeout.",
            "The status only changes when the timeout is exceeded.",
          ],
          solution:
            "The 12-second outage swallows two or three heartbeats, so the longest gap between heartbeats that arrive is about 15 to 20 seconds, still under the 30-second timeout. Bob stays 'online' throughout. Without the timeout, every short blip would flip his status and notify all his friends twice.",
          options: [
            { id: "offline", text: "Bob flickers to offline and back to online.", correct: false, explanation: "That's what happens without a grace period. Here the timeout is longer than the gap." },
            { id: "online", text: "Bob stays online the whole time.", correct: true, explanation: "Right: the gap is shorter than the 30-second timeout, so nothing changes." },
            { id: "away", text: "Bob shows as offline until he sends a message.", correct: false, explanation: "Presence is driven by heartbeats, not by sending messages, and he's never marked offline here." },
          ],
          reveal:
            "Bob stays online. Heartbeats with a timeout absorb short disconnections. The cost is that when someone really does leave, friends see it up to 30 seconds late, which is usually fine.",
        },
        {
          id: "group-fanout",
          type: "short-answer",
          prompt:
            "In a group of 100 members, each message is copied into every member's inbox. Would you use the same approach for a 100,000-member public channel? Explain the trade-off and what you'd do instead.",
          hints: [
            "Count the writes per message in each case.",
            "Think about writing once and having each member read from a shared place.",
          ],
          solution:
            "Fan-out on write is cheap for small groups (100 writes per message) and makes each user's sync simple. For 100,000 members, each message becomes 100,000 writes, and a busy channel would overwhelm the store. Store the message once in the channel's log and let members read from it (fan-out on read), pushing live updates only to members currently connected.",
          rubric: [
            "Counts the cost: about 100 writes per message vs about 100,000",
            "Says fan-out on write is fine for small groups because it's simple and reads are cheap",
            "Proposes storing big-channel messages once and reading from a shared log",
            "Mentions pushing in real time only to online members, or a similar way to limit work",
          ],
          modelAnswer:
            "For a 100-member group, copying each message into every member's inbox costs 100 writes, which is affordable, and each device just reads its own inbox to sync. For a 100,000-member channel, the same approach costs 100,000 writes per message; a channel with 10 messages a second would mean a million writes a second for one channel. Instead I'd write each message once to the channel's log, keyed by channel ID and ordered by message ID. Online members get it pushed through their chat servers; everyone else reads the latest messages from the log when they open the channel. The trade-off is slightly more work at read time, which is why many apps cap group size for the fan-out-on-write path.",
        },
        {
          id: "multi-device",
          type: "mcq",
          prompt: "Alice is logged in on her phone and laptop. Her laptop was asleep for an hour. How does it find out which messages it missed?",
          hints: [
            "Each device needs to know where it got up to.",
            "Message IDs increase within a conversation, so 'newer than X' is easy to ask for.",
          ],
          solution:
            "Each device keeps the latest message ID it has seen (per conversation). On reconnecting, the laptop asks for every message with a larger ID and catches up, independently of the phone.",
          options: [
            {
              id: "phone-forwards",
              text: "The phone forwards everything it received to the laptop.",
              correct: false,
              explanation: "That would depend on the phone being online and adds a fragile peer-to-peer step. The server should be the source of truth.",
            },
            {
              id: "redownload",
              text: "The laptop re-downloads the entire history of every conversation.",
              correct: false,
              explanation: "That works but wastes huge amounts of bandwidth and time for long conversations.",
            },
            {
              id: "max-id",
              text: "The laptop remembers the latest message ID it has and asks the server for anything newer.",
              correct: true,
              explanation: "Yes. Ordered IDs make 'give me everything after ID X' a cheap range read.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why do chat systems usually use WebSockets instead of polling?",
        answer:
          "Polling wastes requests and adds delay; long polling holds connections and still needs a new request per message. A WebSocket keeps one cheap two-way connection, so the server can push messages the moment they arrive.",
      },
      {
        question: "Which parts of a chat system are stateful, and how does a client find one?",
        answer:
          "Chat servers are stateful because they hold users' open connections. Service discovery (e.g. ZooKeeper) picks a healthy chat server for the client based on location and load; everything else (login, profiles, groups) is stateless behind a load balancer.",
      },
      {
        question: "How should messages in a conversation be ordered?",
        answer:
          "By an ID assigned on the server that increases within the conversation (a per-conversation sequence or a time-sortable unique ID), not by client clocks.",
      },
    ],
    summary:
      "Chat needs the server to push messages, so clients keep a WebSocket to a stateful chat server chosen by service discovery, while login, profiles and groups stay on stateless API servers. Messages get ordered IDs per conversation and live in a horizontally scalable key-value or wide-column store. Small groups fan out on write, large channels are read from a shared log, presence uses heartbeats with a timeout, and offline users get push notifications and catch up using their last seen message ID.",
    commonMistakes: [
      "Ordering messages by client timestamps.",
      "Putting chat connections behind an ordinary round-robin load balancer with no way to find which server holds a user's connection.",
      "Copying every message to every member even for huge channels.",
      "Flipping presence on every connect and disconnect, causing flicker and a storm of updates.",
    ],
    applicationQuestion: {
      question: "A chat server crashes and the 100,000 users connected to it are dropped. What happens, and what does your design need so no messages are lost?",
      answer:
        "Clients detect the broken connection and reconnect, asking service discovery for a healthy server (with random back-off so they don't all reconnect at once). Messages must be persisted before they're acknowledged to the sender, so nothing lives only in the crashed server's memory. On reconnect, each device asks for messages newer than its last seen ID and catches up.",
    },
    visual: "chat-message",
  },
  sources: [{ title: "system-design-notes: Chat System", url: SOURCE }],
  status: "draft",
};
