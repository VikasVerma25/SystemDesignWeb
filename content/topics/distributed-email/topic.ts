import type { TopicInput } from "../../schema";

const EMAIL_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/23.%20Distributed%20Email%20Service";

export const distributedEmail: TopicInput = {
  id: "distributed-email",
  title: "Distributed email",
  stage: 5,
  summary:
    "Design a Gmail-scale email service: SMTP and IMAP basics, a mailbox metadata store partitioned by user, attachments in object storage, search, real-time new-mail push, deliverability and spam checks.",
  level: "advanced",
  optional: true,
  prerequisites: ["object-storage"],
  objectives: [
    "Explain how SMTP, IMAP and POP fit together and trace an email from sender to recipient",
    "Choose a metadata store partitioned by user, and keep attachments in object storage",
    "Design mail search and real-time new-mail notifications",
    "Describe deliverability (SPF, DKIM, DMARC), spam and virus checks, and where consistency or availability matters most",
  ],
  glossary: ["smtp", "imap", "email-authentication", "sharding", "nosql", "replication", "availability", "index", "cdn"],
  units: [
    {
      id: "requirements-and-protocols",
      title: "Requirements, scale and email protocols",
      estimatedMinutes: 8,
      takeaways: [
        "SMTP sends mail between servers; IMAP or POP (or a web API over HTTP) is how clients read it.",
        "At a billion users, storage dominates: hundreds of petabytes a year, mostly message bodies and attachments.",
        "A modern design uses web servers for the API, separate SMTP servers for internet mail, and a queue between receiving and storing.",
      ],
      interviewRelevance:
        "Interviewers expect you to know the protocols at a high level and to see that storage, not request rate, is the defining challenge.",
      activities: [
        {
          id: "storage-estimate",
          type: "estimate",
          prompt:
            "A service has 1 billion users who each receive 40 emails per day, averaging 50 KB including headers and body (attachments stored separately). Roughly how much storage do one year of these emails need, before replication?",
          answer: 730,
          unit: "PB",
          tolerance: 0.3,
          assumptions: [
            "1,000,000,000 users, 40 received emails each per day.",
            "50 KB per email, excluding attachments.",
            "365 days; 1 KB = 1,000 bytes and 1 PB = 10^15 bytes; no compression or replication.",
          ],
          hints: [
            "Find emails per day first, then bytes per day.",
            "Emails per day is 4 × 10^10. Multiply by 50 KB, then by 365.",
          ],
          solution:
            "1,000,000,000 × 40 = 40 billion emails per day. × 50 KB = 2 × 10^12 KB = 2 × 10^15 bytes = 2 PB per day. × 365 ≈ 730 PB per year. Attachments and replication multiply that further, which is why storage design matters so much here.",
        },
        {
          id: "protocol-match",
          type: "match",
          prompt: "Match each protocol to its job.",
          hints: [
            "One is for sending, two are for reading.",
            "The reading protocols differ in whether mail stays on the server.",
          ],
          solution:
            "SMTP sends mail from clients to servers and between servers. IMAP reads mail while keeping it on the server, synced across devices. POP downloads mail to one device, usually removing it from the server. HTTP is what web and mobile apps typically use to talk to the provider's own API.",
          pairs: [
            { left: "SMTP", right: "Sending mail, including between providers' servers" },
            { left: "IMAP", right: "Reading mail kept on the server, synced across devices" },
            { left: "POP", right: "Downloading mail to one device, usually deleting it from the server" },
            { left: "HTTP", right: "Web and mobile apps calling the provider's own API" },
          ],
        },
        {
          id: "send-steps",
          type: "order-steps",
          prompt: "Alice (on our service) emails Bob at another provider. Put the steps in order.",
          hints: [
            "Alice's request first goes to our own servers, which accept and queue it.",
            "Our SMTP server has to find Bob's provider before connecting to it.",
          ],
          solution:
            "Alice's app calls our web API; the message is checked and stored in her Sent folder; it's placed on an outgoing queue; an SMTP worker looks up the MX record for Bob's domain in DNS; it connects to Bob's provider and delivers over SMTP; Bob's provider stores it and Bob reads it with IMAP or their own app.",
          steps: [
            "Alice's app sends the email to our web servers over HTTPS",
            "We validate it, check limits and save a copy to Alice's Sent folder",
            "The message is put on the outgoing mail queue",
            "An SMTP worker looks up the MX record for Bob's domain in DNS",
            "The worker delivers the message to Bob's provider over SMTP",
            "Bob's provider stores it and Bob's client fetches it",
          ],
        },
      ],
    },
    {
      id: "storage-and-search",
      title: "Mailbox storage, attachments and search",
      estimatedMinutes: 9,
      takeaways: [
        "Partition mailbox metadata by user id so a user's folders, threads and flags live together and queries stay on one partition.",
        "Store attachments (and often large bodies) in object storage, referenced by key, with deduplication for identical files.",
        "Search needs its own index per user; it can lag behind new mail by a few seconds.",
      ],
      interviewRelevance:
        "The metadata store and search are the main deep dives. A clear partitioning choice tied to access patterns ('everything is per user') is what interviewers want.",
      activities: [
        {
          id: "partition-key",
          type: "mcq",
          prompt: "Which partition key fits the mailbox metadata store best?",
          hints: [
            "What do almost all reads look like? 'Show me … for this user.'",
            "A good key keeps one user's data together and spreads users evenly.",
          ],
          solution:
            "Partition by user id. Opening a folder, listing threads and marking read are all per-user operations, so they stay on one partition, and a billion users spread evenly. Partitioning by message id scatters one user's inbox everywhere; by date creates hot partitions for today.",
          options: [
            { id: "message", text: "Message id", correct: false, explanation: "Spreads load evenly, but listing one inbox would query every partition." },
            { id: "date", text: "Date received", correct: false, explanation: "Today's partition would take all new writes, and an inbox spans many dates." },
            { id: "domain", text: "Sender's domain", correct: false, explanation: "A few huge senders would create hot spots, and inboxes would still be scattered." },
            { id: "user", text: "Recipient user id", correct: true, explanation: "Yes. Nearly every query is per user, and users spread evenly." },
          ],
        },
        {
          id: "attachment-flaw",
          type: "spot-the-flaw",
          prompt: "What's the problem with this storage plan?",
          scenario:
            "Every email, including attachments up to 25 MB, is stored as one row in the mailbox metadata database. Listing a folder reads the rows for the latest 50 emails.",
          hints: [
            "What does listing a folder actually need to show?",
            "Where do large, rarely changing binary files usually belong?",
          ],
          solution:
            "Large attachments bloat rows, so listing 50 emails can drag hundreds of megabytes through the database, and backups and replication slow down. Keep metadata (sender, subject, snippet, flags) in the database and put attachments in object storage, referenced by key; downloads can be served via signed URLs or a CDN.",
          options: [
            { id: "rows", text: "The database can't have more than a billion rows.", correct: false, explanation: "Distributed databases handle far more rows; size per row is the issue." },
            { id: "blobs", text: "Huge attachments in metadata rows make listing and replication slow and expensive.", correct: true, explanation: "Right. Separate small, hot metadata from large, cold blobs." },
            { id: "fifty", text: "50 emails per page is too many.", correct: false, explanation: "50 small metadata rows is fine; it's the attachments inside them that hurt." },
          ],
        },
        {
          id: "search-choice",
          type: "mcq",
          prompt:
            "Users search their own mail by words in the subject or body. Which approach is a sensible starting point at this scale?",
          hints: [
            "Scanning a mailbox for every search is slow; you need an index from words to messages.",
            "Does anyone ever search across other people's mailboxes?",
          ],
          solution:
            "Build a search index (an inverted index from words to message ids), updated asynchronously when mail arrives, and partitioned by user so a search only touches one user's index. A general search engine like Elasticsearch works; very large providers build custom per-user indexes on their storage layer because email is write-heavy and searches are always scoped to one user.",
          options: [
            { id: "scan", text: "Scan the user's messages for the words at query time.", correct: false, explanation: "Fine for a tiny mailbox, far too slow for years of mail." },
            { id: "index", text: "A per-user search index updated asynchronously as mail arrives.", correct: true, explanation: "Yes. Fast lookups, and a short indexing delay is acceptable." },
            { id: "global", text: "One global index of all users' mail, sorted by relevance.", correct: false, explanation: "Searches are always within one user's mail; a global index adds cost and privacy risk with no benefit." },
          ],
        },
      ],
    },
    {
      id: "delivery-and-reliability",
      title: "Real-time delivery, deliverability and trade-offs",
      estimatedMinutes: 9,
      takeaways: [
        "Push new-mail notifications over a persistent connection (such as a WebSocket) to online clients, with mobile push and polling as fallbacks.",
        "Deliverability depends on SPF, DKIM and DMARC plus sender reputation; incoming mail passes spam and virus checks before it's stored.",
        "Choose consistency or availability per feature: never lose accepted mail, keep a mailbox consistent for its owner, let search and counters lag.",
      ],
      interviewRelevance:
        "Interviewers often probe 'how does the inbox update instantly?' and 'how do you avoid landing in spam?'. Per-feature consistency choices show mature trade-off thinking.",
      activities: [
        {
          id: "realtime-mcq",
          type: "mcq",
          prompt: "How should the web app learn about new mail within a second or two, for hundreds of millions of online users?",
          hints: [
            "Polling every second from every client means huge numbers of empty requests.",
            "A long-lived connection lets the server speak first.",
          ],
          solution:
            "Keep a persistent connection (WebSocket) from each online client to a real-time service. When mail is stored, the service looks up which connection server holds that user and pushes a 'new mail' event. Mobile apps use platform push notifications. Polling remains a fallback for networks that block WebSockets.",
          options: [
            { id: "poll", text: "Every client polls the API once a second.", correct: false, explanation: "Hundreds of millions of requests per second, nearly all returning nothing." },
            { id: "websocket", text: "Push events over a persistent WebSocket connection to online clients.", correct: true, explanation: "Yes. One connection per client, and the server pushes only when something changes." },
            { id: "email", text: "Send a notification email to say a new email has arrived.", correct: false, explanation: "That creates more email, and still needs the client to fetch it." },
          ],
        },
        {
          id: "auth-match",
          type: "match",
          prompt: "Match each deliverability mechanism to what it does.",
          hints: [
            "One lists permitted servers, one signs messages.",
            "One is a policy telling receivers what to do on failure.",
          ],
          solution:
            "SPF publishes which servers may send mail for a domain. DKIM signs each message so receivers can check it wasn't altered and really came from the domain. DMARC publishes a policy (monitor, quarantine or reject) for failures and asks for reports. Sender reputation is the receiver's history of how mail from your IPs and domain behaves.",
          pairs: [
            { left: "SPF", right: "Lists which servers are allowed to send for a domain" },
            { left: "DKIM", right: "A cryptographic signature proving the message wasn't altered" },
            { left: "DMARC", right: "A policy telling receivers what to do when checks fail" },
            { left: "Sender reputation", right: "Receivers' history of spam complaints and bounces from your IPs" },
          ],
        },
        {
          id: "consistency-answer",
          type: "short-answer",
          prompt:
            "For an email service, which features need strong guarantees and which can be eventually consistent? Give at least three features and justify each choice.",
          hints: [
            "What would users never forgive: losing mail, or a search result appearing a few seconds late?",
            "Think about accepting mail, the user's own view of their mailbox, search, and unread counts.",
          ],
          solution:
            "Accepted mail must never be lost: only acknowledge SMTP or the send API after a durable, replicated write. A user's own mailbox should be consistent for that user (read your own writes after moving or deleting mail). Search indexes and unread counters can lag by seconds. Delivery to other providers is asynchronous anyway, with retries.",
          rubric: [
            "Says accepted mail must be durably stored (replicated) before acknowledging",
            "Says a user should see their own changes immediately (read-your-writes on the mailbox)",
            "Identifies at least one feature that can lag, such as search or unread counts",
            "Explains the trade-off: stronger guarantees cost latency or availability",
          ],
          modelAnswer:
            "Durability of accepted mail is non-negotiable: our SMTP server only replies 250 OK, and the send API only returns success, after the message is written to replicated storage, because the sender won't resend. A user's own mailbox needs read-your-writes consistency: if I delete or move a message, I must not see it reappear, so route a user's reads and writes to the same partition leader. Search can be eventually consistent: indexing a few seconds after arrival is fine. Unread counts and labels shown on other devices can also lag briefly. Outbound delivery is asynchronous with retries for days. Choosing this per feature lets the system stay available for most operations while protecting the ones that matter.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What are SMTP and IMAP each used for?",
        answer: "SMTP sends mail, from clients to servers and between providers. IMAP lets clients read mail that stays on the server and syncs across devices.",
      },
      {
        question: "Why partition mailbox metadata by user id?",
        answer: "Almost every operation is per user (list a folder, read a thread, mark as read), so keeping one user's data on one partition makes queries local, and users spread load evenly.",
      },
      {
        question: "Where should attachments be stored, and why?",
        answer: "In object storage, referenced by key from the metadata. They're large and rarely change, so keeping them out of the database keeps listing, replication and backups fast and cheap.",
      },
    ],
    summary:
      "An email service accepts mail over SMTP and its web API, runs spam and virus checks, and stores messages durably. Metadata lives in a store partitioned by user id; attachments and large bodies go to object storage; a per-user search index is updated asynchronously. Online clients get new-mail events over persistent connections. Deliverability depends on SPF, DKIM, DMARC and reputation, and consistency is chosen per feature: never lose mail, keep a mailbox consistent for its owner, let search lag.",
    commonMistakes: [
      "Storing large attachments inside the metadata database.",
      "Partitioning by message id or date, scattering each inbox across the cluster.",
      "Acknowledging an incoming email before it's durably stored.",
      "Forgetting deliverability: without SPF, DKIM and DMARC, outgoing mail lands in spam.",
    ],
    applicationQuestion: {
      question:
        "A popular newsletter sends the same 2 MB PDF attachment to 10 million of your users. How would your storage design handle it?",
      answer:
        "Deduplicate attachments by content hash: store the PDF once in object storage and give each user's message a reference to that key, with a reference count or periodic sweep so it's deleted only when no message points to it. That turns about 20 TB (10 million × 2 MB) into 2 MB. Per-user metadata still records the attachment, and encryption or access checks ensure users can only fetch attachments in their own mail.",
    },
  },
  sources: [{ title: "system-design-notes: Distributed Email Service", url: EMAIL_SOURCE }],
  status: "draft",
};
