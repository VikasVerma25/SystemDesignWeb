import type { TopicInput } from "../../schema";

const WALLET_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/27.%20%20Digital%20Wallet";

export const digitalWallet: TopicInput = {
  id: "digital-wallet",
  title: "Digital wallet",
  stage: 5,
  summary:
    "Move money between accounts at a million transfers per second without losing a penny: sharded balances, distributed transactions, and event sourcing for audit and replay.",
  level: "advanced",
  optional: true,
  prerequisites: ["payment-system"],
  objectives: [
    "Estimate the database capacity a high-throughput wallet needs and explain why one database transaction stops being enough",
    "Compare two-phase commit, Try-Confirm/Cancel and sagas, with their honest trade-offs",
    "Explain event sourcing (commands, events, state) and how replay gives reproducibility and audit",
    "Use CQRS read models to serve balance and history queries without slowing the write path",
  ],
  glossary: ["two-phase-commit", "try-confirm-cancel", "saga", "event-sourcing", "cqrs", "transaction", "sharding", "ledger", "idempotency-key"],
  units: [
    {
      id: "transfers-at-scale",
      title: "Requirements and why one transaction isn't enough",
      estimatedMinutes: 8,
      takeaways: [
        "Each transfer touches two accounts, so 1 million transfers per second means about 2 million balance updates per second.",
        "At that rate balances must be sharded, and the two accounts in a transfer often live on different shards.",
        "Two separate updates on two shards can half-succeed, creating or destroying money, unless they're coordinated.",
      ],
      interviewRelevance:
        "The wallet question is really a distributed transactions question; setting up why a single-database transaction fails at scale is how you earn the deep dive.",
      activities: [
        {
          id: "wallet-nodes-estimate",
          type: "estimate",
          prompt: "Roughly how many database nodes would the wallet need to handle its balance updates?",
          answer: 2000,
          unit: "nodes",
          tolerance: 0.25,
          assumptions: [
            "1,000,000 transfers per second at peak.",
            "Each transfer is two balance updates (debit one account, credit another).",
            "Each database node handles about 1,000 such updates per second (a cautious figure for durable, transactional writes).",
            "Ignore replicas and headroom.",
          ],
          hints: ["First work out the total updates per second.", "2,000,000 updates per second ÷ 1,000 per node."],
          solution:
            "1,000,000 transfers × 2 updates = 2,000,000 updates per second. At 1,000 per node that's 2,000,000 ÷ 1,000 = 2,000 nodes, before replicas. The exact per-node figure varies a lot with hardware and design, but the conclusion holds: balances must be spread across many machines.",
        },
        {
          id: "wallet-half-transfer",
          type: "spot-the-flaw",
          prompt: "What can go wrong with this transfer logic?",
          scenario:
            "Balances are sharded across many databases. To move £10 from Alice (shard 3) to Bob (shard 17), the wallet service runs 'UPDATE balance = balance − 10' on shard 3, then 'UPDATE balance = balance + 10' on shard 17, as two independent statements.",
          hints: [
            "What if the service crashes, or shard 17 is unreachable, between the two statements?",
            "Count the total money in the system before and after a half-finished transfer.",
          ],
          solution:
            "If anything fails after the first update, Alice has lost £10 and Bob never received it: money has vanished from the system. Reversing the order would create money instead. The two updates must be atomic across shards, which needs a distributed transaction (2PC, TC/C or a saga) or a design such as event sourcing that records the transfer as a single fact.",
          options: [
            {
              id: "slow",
              text: "Two statements are slower than one, so throughput halves.",
              correct: false,
              explanation: "Latency matters, but the serious problem is correctness, not speed.",
            },
            {
              id: "half",
              text: "A crash between the statements leaves Alice debited and Bob not credited, so money disappears.",
              correct: true,
              explanation: "Right. Without atomicity across shards, a partial transfer breaks the rule that money is conserved.",
            },
            {
              id: "locks",
              text: "Shard 3 will deadlock because Alice's row is locked forever.",
              correct: false,
              explanation: "Each statement commits on its own, so no lock is held between them. That's exactly why nothing protects the pair.",
            },
          ],
        },
      ],
    },
    {
      id: "distributed-transactions",
      title: "Distributed transactions: 2PC, TC/C and sagas",
      estimatedMinutes: 9,
      takeaways: [
        "Two-phase commit gives real atomicity but holds locks while waiting and blocks if the coordinator fails.",
        "TC/C and sagas use separate local transactions plus compensating actions: no long locks, but intermediate states are visible.",
        "Sagas run steps in sequence and undo in reverse; TC/C can try steps in parallel. Both need idempotent, retryable steps.",
      ],
      interviewRelevance:
        "Being able to compare these three, rather than reciting one, is what separates a strong answer to any cross-service consistency question.",
      activities: [
        {
          id: "wallet-protocol-match",
          type: "match",
          prompt: "Match each approach to its defining property.",
          hints: [
            "Only one approach keeps database locks across the whole protocol.",
            "Two approaches undo work with compensating actions; one of them runs strictly step by step.",
          ],
          solution:
            "2PC prepares (locks) on every database, then commits all or aborts all. TC/C tries reversible business steps (possibly in parallel), then confirms or cancels. A saga runs local transactions one after another and compensates in reverse order on failure. A single local transaction is atomic only inside one database.",
          pairs: [
            { left: "Two-phase commit", right: "Locks on every participant until the coordinator says commit or abort" },
            { left: "Try-Confirm/Cancel", right: "'Try' steps reserve resources, then confirm all or cancel by releasing the reservations" },
            { left: "Saga", right: "Local transactions in sequence, undone in reverse if a later one fails" },
            { left: "Single local transaction", right: "Atomic, but only within one database" },
          ],
        },
        {
          id: "wallet-saga-failure",
          type: "predict-reveal",
          prompt:
            "A saga moves £10 from Alice to Bob in two steps: (1) debit Alice, (2) credit Bob. Step 1 succeeds; step 2 fails permanently because Bob's account is closed. What happens?",
          hints: ["Sagas don't roll back with database locks; they run a new action.", "Which completed step needs undoing, and how?"],
          solution:
            "The saga runs the compensating action for the completed step: credit Alice £10 back. Between the debit and the refund, Alice's balance was briefly £10 lower, and anyone reading it would have seen that. That visible intermediate state is the price of not holding locks.",
          options: [
            {
              id: "db-rollback",
              text: "The database automatically rolls back Alice's debit.",
              correct: false,
              explanation: "Step 1 was its own committed local transaction. There's nothing left for the database to roll back.",
            },
            {
              id: "lost",
              text: "Alice loses £10 until someone fixes it by hand.",
              correct: false,
              explanation: "That's what happens without a saga. A saga defines compensations so this is handled automatically.",
            },
            {
              id: "compensate",
              text: "A compensating action credits Alice £10 back; for a while her lower balance was visible.",
              correct: true,
              explanation: "Correct. Compensation restores consistency, but the intermediate state was observable.",
            },
          ],
          reveal:
            "The saga orchestrator sees step 2 fail and runs step 1's compensation, a new transaction that credits Alice £10. The books balance again, but for a short time Alice's balance showed £10 less. Compensations must also be idempotent and retried until they succeed, because they can fail too.",
        },
      ],
    },
    {
      id: "event-sourcing",
      title: "Event sourcing, CQRS and auditability",
      estimatedMinutes: 9,
      takeaways: [
        "Event sourcing stores validated facts (events) in an append-only log; current balances are derived by applying them in order.",
        "Because state is a deterministic replay of events, you can rebuild it, audit it, and reproduce any past balance.",
        "CQRS serves reads from separate read models built from the event stream; they lag slightly behind the write side.",
      ],
      interviewRelevance:
        "Event sourcing is a favourite follow-up for wallets and ledgers ('how do you prove a balance was right last Tuesday?'), and it often comes paired with CQRS.",
      activities: [
        {
          id: "wallet-es-order",
          type: "order-steps",
          prompt: "Put the life of a transfer through an event-sourced wallet in order.",
          hints: ["Validation happens before anything is recorded.", "State is updated from the event, not from the command."],
          solution:
            "A command is a request that may be rejected. The service validates it against current state; if valid, it creates an event, a fact that has happened. The event is appended to the durable log first, then applied to update in-memory state, and finally published so read models catch up.",
          steps: [
            "A command arrives: 'transfer £10 from Alice to Bob'.",
            "The service checks it against current state (Alice has at least £10).",
            "It produces an event: 'Alice sent Bob £10'.",
            "The event is appended to the durable event log.",
            "The event is applied to current state: Alice −£10, Bob +£10.",
            "Read models (balance views, statements) consume the event and update.",
          ],
        },
        {
          id: "wallet-cqrs",
          type: "mcq",
          prompt: "With CQRS, a user's 'transaction history' screen is served from a read model built from events. What should you expect?",
          hints: ["The read model is updated after the event is written, not in the same step.", "Think about the gap between write and read."],
          solution:
            "Read models update asynchronously from the event stream, so a just-completed transfer may take a moment to appear. In return, each read model can be shaped for its query and scaled separately from the write path. If a user must see their own write immediately, read it from the write side or wait for the read model to catch up to that event.",
          options: [
            {
              id: "lag",
              text: "History may lag the latest transfer slightly, but reads scale independently of writes.",
              correct: true,
              explanation: "Yes: eventual consistency between write and read sides is the core trade-off of CQRS.",
            },
            {
              id: "strong",
              text: "History is always exactly up to date, because CQRS uses one shared database.",
              correct: false,
              explanation: "The point of CQRS is separate models; they're usually updated asynchronously.",
            },
            {
              id: "no-history",
              text: "History can't be shown, because event sourcing deletes old events.",
              correct: false,
              explanation: "The opposite: events are kept rather than deleted, which is what makes full history possible.",
            },
          ],
        },
        {
          id: "wallet-audit-answer",
          type: "short-answer",
          prompt:
            "A regulator asks you to prove what a customer's balance was at 14:00 last Tuesday, and to show how it got there. How does an event-sourced design help, and what's one cost of this approach?",
          hints: ["What happens if you replay events only up to a certain time?", "Consider storage, replay time, and changing event formats."],
          solution:
            "Replay the customer's events up to 14:00 last Tuesday to reproduce the exact balance; the events themselves are the explanation. Costs include ever-growing storage, slow replays (mitigated by snapshots), and having to support old event formats forever.",
          rubric: [
            "Explains that replaying events up to a point in time reproduces the balance at that time",
            "Notes the events themselves form the audit trail (each change, with its cause)",
            "Mentions determinism: applying the same events in order always gives the same state",
            "Names at least one cost: storage growth, replay time and snapshots, event schema evolution, or added complexity",
          ],
          modelAnswer:
            "In an event-sourced wallet, the balance is never stored as the truth; it's the result of applying every event in order, and that process is deterministic. So I replay the customer's events up to 14:00 last Tuesday and get exactly the balance at that moment. The list of events is the explanation: each deposit, transfer and fee, with its id and time. The costs are that the log grows forever, replaying from the beginning is slow (so we take periodic snapshots of state and replay only from the latest snapshot), and old event formats must stay readable as the code evolves, which adds complexity compared with a simple balance table.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why can't a high-throughput wallet just use one database transaction per transfer?",
        answer:
          "At millions of updates per second, balances must be sharded across many databases. The two accounts in a transfer are often on different shards, and a local transaction can't span them.",
      },
      {
        question: "What's the main drawback of two-phase commit, and how do TC/C and sagas avoid it?",
        answer:
          "2PC holds locks on every participant until the coordinator decides, and blocks if the coordinator fails. TC/C and sagas commit each step locally and undo with compensating actions, so no long locks, at the cost of visible intermediate states.",
      },
      {
        question: "In event sourcing, what's the difference between a command and an event?",
        answer: "A command is a request that may be rejected after validation. An event is a validated fact that has happened and is never changed.",
      },
    ],
    summary:
      "A wallet doing a million transfers per second must shard balances, so transfers span databases. Coordinate them with 2PC (atomic but lock-heavy and blocking), TC/C or sagas (local steps plus compensations, with visible intermediate states). Event sourcing records each validated transfer as an immutable event, making state reproducible and auditable by replay, and CQRS serves reads from read models that lag slightly behind.",
    commonMistakes: [
      "Running a cross-shard transfer as two independent updates.",
      "Presenting 2PC as free: ignoring locks and the blocking coordinator.",
      "Forgetting that compensating actions must be idempotent and can fail too.",
      "Assuming CQRS read models are instantly consistent with writes.",
    ],
    applicationQuestion: {
      question: "Replaying a year of events to rebuild a busy account's balance takes too long. What would you do?",
      answer:
        "Take periodic snapshots of the derived state (for example, nightly), stored with the position in the event log they reflect. To rebuild, load the latest snapshot and replay only the events after it. The full log is still kept for audit.",
    },
  },
  sources: [{ title: "system-design-notes: Digital Wallet", url: WALLET_SOURCE }],
  status: "draft",
};
