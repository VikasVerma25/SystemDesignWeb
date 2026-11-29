import type { TopicInput } from "../../schema";

const KV_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/06.%20Key-Value%20Store";

export const consistency: TopicInput = {
  id: "consistency",
  title: "Consistency and failure handling",
  stage: 2,
  summary:
    "What replicas promise about the data you read, what CAP really says, how quorums work, and how distributed systems detect and recover from failures.",
  level: "intermediate",
  prerequisites: ["replication-sharding"],
  objectives: [
    "Explain strong versus eventual consistency and pick one for a given feature",
    "State the CAP theorem precisely: a choice made during a network partition",
    "Use N, W and R to reason about quorum reads and writes",
    "Describe how systems resolve conflicts, detect failures and repair replicas",
  ],
  glossary: [
    "strong-consistency",
    "eventual-consistency",
    "network-partition",
    "cap-theorem",
    "quorum",
    "version-vector",
    "gossip-protocol",
    "hinted-handoff",
    "merkle-tree",
    "idempotent",
    "availability",
  ],
  units: [
    {
      id: "consistency-models",
      title: "Consistency, CAP and quorums",
      estimatedMinutes: 10,
      takeaways: [
        "Strong consistency means every read sees the latest write; eventual consistency means replicas converge if writes stop, but reads may be stale in between.",
        "CAP: during a network partition, a replicated system either refuses some requests (consistency) or answers them with possibly stale data (availability). Without a partition you can have both.",
        "With N replicas, write quorum W and read quorum R, W + R greater than N means every read overlaps the latest successful write (with a strict quorum; a sloppy quorum loses that overlap).",
      ],
      interviewRelevance:
        "Interviewers often ask 'is this strongly or eventually consistent, and why?'. Stating CAP precisely and using quorums to tune the trade-off stands out.",
      activities: [
        {
          id: "which-needs-strong",
          type: "mcq",
          prompt: "Which of these features most needs strong consistency?",
          hints: [
            "Ask what goes wrong if a read is a few seconds out of date.",
            "One of these can lose money or break a rule if two people act on stale data.",
          ],
          solution:
            "Stopping a withdrawal that would overdraw an account needs strong consistency: if two withdrawals each read a stale balance, both can succeed and the account goes negative. A like count, a 'last seen' indicator or a follower count being briefly stale harms no one, so eventual consistency is fine and cheaper.",
          options: [
            {
              id: "likes",
              text: "The number of likes shown under a post",
              correct: false,
              explanation: "Being off by a few for a moment is harmless, so eventual consistency is fine.",
            },
            {
              id: "last-seen",
              text: "A friend's 'last seen 2 minutes ago' status",
              correct: false,
              explanation: "Approximate by nature. A few seconds of staleness doesn't matter.",
            },
            {
              id: "balance",
              text: "Checking the balance before allowing a bank withdrawal",
              correct: true,
              explanation: "Yes. Acting on a stale balance can let two withdrawals overdraw the account.",
            },
            {
              id: "followers",
              text: "A user's follower count on their profile",
              correct: false,
              explanation: "Users tolerate a count that catches up a second later.",
            },
          ],
        },
        {
          id: "partition-choice",
          type: "predict-reveal",
          prompt:
            "A key-value store keeps replicas in London and Paris. The link between them fails, but both sites are still running and reachable by their local users. A Paris user reads a key that a London user just updated. The store is configured to favour consistency. What happens to the Paris read?",
          hints: [
            "Paris can't contact London, so it can't confirm it has the latest value.",
            "A consistency-first system would rather fail than risk returning stale data.",
          ],
          solution:
            "Paris can't confirm whether its copy is current, so a consistency-first store refuses the request (an error or timeout) rather than possibly returning stale data. An availability-first store would answer with Paris's local copy, which might be old. Once the link heals, both behave normally. This is exactly the choice CAP describes.",
          options: [
            {
              id: "stale",
              text: "It returns Paris's local copy, which may be out of date",
              correct: false,
              explanation: "That's what an availability-first system does. A consistency-first one won't risk stale data.",
            },
            {
              id: "refuse",
              text: "It returns an error (or times out) until the link is back",
              correct: true,
              explanation: "Right. Choosing consistency during a partition means giving up availability for some requests.",
            },
            {
              id: "latest",
              text: "It returns London's new value",
              correct: false,
              explanation: "Paris can't reach London, so it has no way to get the new value.",
            },
          ],
          reveal:
            "The read fails until the partition heals. That's the C side of CAP: during a partition, refuse rather than risk being wrong. An AP system would serve the possibly stale local value and reconcile later. When the network is healthy, the same system can be both consistent and available.",
        },
        {
          id: "quorum-configs",
          type: "multi-select",
          prompt:
            "A store keeps N = 3 replicas of each key. Which settings guarantee that a read overlaps at least one replica holding the latest successful write? Select all that apply.",
          hints: [
            "The rule is W + R greater than N.",
            "Add W and R for each option and compare with 3.",
          ],
          solution:
            "W + R must exceed 3. W=2, R=2 gives 4 (yes). W=3, R=1 gives 4 (yes): writes reach every replica, so any single read is current. W=1, R=3 gives 4 (yes): reads ask every replica. W=1, R=1 gives 2 and W=1, R=2 gives 3, neither more than 3, so a read might only hit replicas that missed the write.",
          options: [
            { id: "w2r2", text: "W = 2, R = 2", correct: true, explanation: "2 + 2 = 4, more than 3. The usual balanced choice." },
            { id: "w3r1", text: "W = 3, R = 1", correct: true, explanation: "3 + 1 = 4. Fast reads, but a write fails if any replica is down." },
            { id: "w1r1", text: "W = 1, R = 1", correct: false, explanation: "1 + 1 = 2. Fast and highly available, but reads can be stale." },
            { id: "w1r3", text: "W = 1, R = 3", correct: true, explanation: "1 + 3 = 4. Fast writes, but every read must hear from all three replicas." },
            { id: "w1r2", text: "W = 1, R = 2", correct: false, explanation: "1 + 2 = 3, which equals N but doesn't exceed it. The two replicas read might both have missed the write." },
          ],
        },
      ],
    },
    {
      id: "failure-handling",
      title: "Conflicts, failure detection and repair",
      estimatedMinutes: 9,
      takeaways: [
        "When replicas accept concurrent writes, conflicts are resolved by last-write-wins (simple, can silently lose data) or by version vectors that detect conflicts for the app to merge.",
        "Nodes detect failures with heartbeats and timeouts; gossip spreads that information without every node pinging every other node.",
        "Temporary failures are handled with sloppy quorums and hinted handoff; permanent drift is repaired with anti-entropy using Merkle trees. Retries need timeouts and idempotency.",
      ],
      interviewRelevance:
        "Deep dives on any distributed store end up here: 'what if a replica is down?', 'what if two writes conflict?'. Naming hinted handoff, Merkle trees and idempotent retries shows real depth.",
      activities: [
        {
          id: "why-gossip",
          type: "mcq",
          prompt:
            "A cluster has 1,000 nodes. Why do many systems use gossip for failure detection instead of having every node send heartbeats directly to every other node?",
          hints: [
            "Count the messages if every node pings every other node each second.",
            "Gossip trades a little delay for far fewer messages.",
          ],
          solution:
            "All-to-all heartbeats grow with the square of the cluster size: 1,000 nodes each pinging 999 others is about a million messages per round. With gossip, each node talks to a few random peers per round, yet news (including 'node 42 hasn't updated its heartbeat lately') still spreads through the whole cluster in a handful of rounds.",
          options: [
            {
              id: "messages",
              text: "All-to-all heartbeats need about a million messages per round; gossip needs a few per node",
              correct: true,
              explanation: "Yes. 1,000 × 999 ≈ 1 million messages per round, versus a few thousand with gossip.",
            },
            {
              id: "accuracy",
              text: "Gossip detects failures instantly and with no false alarms",
              correct: false,
              explanation: "No detector can be perfect: a slow node looks like a dead one. Gossip is cheaper, not infallible.",
            },
            {
              id: "security",
              text: "Direct heartbeats are less secure than gossip",
              correct: false,
              explanation: "Security isn't the reason; message volume is.",
            },
          ],
        },
        {
          id: "hinted-handoff-steps",
          type: "order-steps",
          prompt:
            "Replica B is briefly down. Put the steps of a sloppy quorum with hinted handoff in order, for a write that should go to replicas A, B and C.",
          hints: [
            "First the system notices B can't be reached, then it finds a stand-in.",
            "The hint is only useful once B is back.",
          ],
          solution:
            "The coordinator tries A, B and C; B doesn't respond. It sends B's copy to the next healthy node, D, with a hint saying 'this belongs to B'. The write succeeds once W nodes (including D) acknowledge. When gossip shows B is back, D sends the hinted write to B and deletes its temporary copy.",
          steps: [
            "The coordinator sends the write to replicas A, B and C",
            "B does not respond within the timeout",
            "The write is sent to a healthy stand-in node D, tagged with a hint that it belongs to B",
            "Enough nodes (counting D) acknowledge, so the write succeeds",
            "B recovers, and D hands the write over to B and deletes its copy",
          ],
        },
        {
          id: "retry-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this retry logic?",
          scenario:
            "A wallet service calls POST /credit with body 'add £10 to account 7'. If no reply arrives within 2 seconds, the client retries the same request, up to 3 times.",
          hints: [
            "A timeout doesn't tell you whether the server did the work.",
            "What if the first request succeeded but the reply was lost?",
          ],
          solution:
            "A timeout is ambiguous: the credit may have been applied and only the reply lost. Retrying 'add £10' can then add £20 or £30. Make the operation idempotent: the client generates a unique request id (an idempotency key) and the server records ids it has already applied, returning the original result for repeats. Also add backoff between retries.",
          options: [
            {
              id: "too-short",
              text: "Two seconds is too short a timeout",
              correct: false,
              explanation: "A longer timeout makes the problem rarer, not gone. Any timeout can fire after the work was done.",
            },
            {
              id: "double-credit",
              text: "A retry after a lost reply can credit the account twice",
              correct: true,
              explanation: "Right. 'Add £10' isn't idempotent, so retries need an idempotency key the server deduplicates on.",
            },
            {
              id: "no-retry",
              text: "The client should never retry money operations",
              correct: false,
              explanation: "Then a lost reply leaves the client not knowing whether the credit happened. Safe retries are the fix, not no retries.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "State the CAP theorem precisely.",
        answer:
          "When a network partition splits replicas, the system must either refuse some requests to stay consistent or answer them with possibly stale data to stay available. Without a partition it can offer both.",
      },
      {
        question: "With N = 3, why does W = 2, R = 2 guarantee a read sees the latest write?",
        answer:
          "2 + 2 = 4 is more than 3, so (with a strict quorum, not a sloppy one) any 2 replicas read must include at least one of the 2 replicas that accepted the latest write.",
      },
      {
        question: "What is the difference between hinted handoff and anti-entropy?",
        answer:
          "Hinted handoff covers short outages: a stand-in node holds writes for a down replica and passes them on when it returns. Anti-entropy repairs longer-term drift by comparing replicas (often with Merkle trees) and copying missing data.",
      },
    ],
    summary:
      "Consistency describes what reads promise: strong (always the latest write) or eventual (converges later). CAP says that during a network partition you must choose between consistency and availability. Quorums (W + R greater than N) let you tune that trade-off per system. Real systems also resolve conflicting writes, detect failures with heartbeats and gossip, cover short outages with hinted handoff, repair drift with Merkle trees, and make retries safe with idempotency.",
    commonMistakes: [
      "Saying CAP means 'pick any two of three' at all times, instead of a choice made during a partition.",
      "Assuming eventual consistency means 'within a second'. It promises convergence, not a time limit.",
      "Using last-write-wins without realising it silently drops one of two concurrent writes.",
      "Retrying non-idempotent operations after a timeout.",
    ],
    applicationQuestion: {
      question:
        "A shopping cart service must keep accepting 'add to cart' even if a data centre link fails. Which side of CAP would you choose, and how would you handle conflicting cart versions?",
      answer:
        "Favour availability: accept writes on whichever replicas are reachable, using a sloppy quorum and hinted handoff. Detect concurrent versions with version vectors and merge them (for example, union the items) rather than last-write-wins, which could lose an added item. Accept that a removed item might occasionally reappear, and explain that trade-off.",
    },
    visual: "cap",
  },
  sources: [{ title: "system-design-notes: Key-Value Store", url: KV_SOURCE }],
  status: "draft",
};
