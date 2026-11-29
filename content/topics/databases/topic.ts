import type { TopicInput } from "../../schema";

export const databases: TopicInput = {
  id: "databases",
  title: "Databases and data modeling",
  stage: 1,
  summary: "Choose between relational and NoSQL databases, understand transactions, and model data and indexes from your access patterns.",
  level: "beginner",
  prerequisites: ["apis-http"],
  objectives: [
    "Compare relational databases with key-value, document, wide-column and graph databases, and say when each fits",
    "Explain what a transaction and each ACID guarantee protect against",
    "Design keys and tables starting from access patterns, choosing where to normalise or denormalise",
    "Decide which indexes to add and explain their cost",
  ],
  glossary: [
    "database",
    "relational-database",
    "nosql",
    "key-value-database",
    "document-database",
    "wide-column-database",
    "graph-database",
    "transaction",
    "acid",
    "access-pattern",
    "primary-key",
    "normalization",
    "denormalization",
    "index",
  ],
  units: [
    {
      id: "choosing-a-database",
      title: "Relational, NoSQL and transactions",
      estimatedMinutes: 8,
      takeaways: [
        "Relational databases give flexible queries, joins and ACID transactions; NoSQL families trade some of that for scale or flexibility on planned queries.",
        "Key-value for lookups by key, document for self-contained records, wide-column for huge write volumes, graph for relationship-heavy queries.",
        "Transactions make several changes all-or-nothing; check exactly which guarantees a given database offers rather than assuming.",
      ],
      interviewRelevance:
        "'Which database and why?' comes up in almost every design. A short justification based on data shape, access patterns and the need for transactions is what interviewers are listening for.",
      activities: [
        {
          id: "family-match",
          type: "match",
          prompt: "Match each workload to the database family that fits it most naturally.",
          hints: [
            "Ask what the main query is: by key, by whole record, by partition and time, or by relationship.",
            "Money moving between accounts needs all-or-nothing updates across several rows.",
          ],
          solution:
            "Bank transfers need multi-row transactions: relational. Session data is always fetched by session id: key-value. Products with varied attributes are read as whole records: document. Billions of chat messages written constantly and read per conversation in time order: wide-column. 'People you may know' walks relationships: graph.",
          pairs: [
            { left: "Bank transfers between accounts", right: "Relational" },
            { left: "Login sessions looked up by session id", right: "Key-value" },
            { left: "Product catalogue where each category has different fields", right: "Document" },
            { left: "Billions of chat messages, read per conversation by time", right: "Wide-column" },
            { left: "'People you may know' suggestions", right: "Graph" },
          ],
        },
        {
          id: "crash-midway",
          type: "predict-reveal",
          prompt:
            "A transfer runs inside a transaction: subtract £50 from account A, then add £50 to account B. The database server crashes after the first step, before COMMIT. After it restarts, what do the balances show?",
          hints: [
            "Which ACID letter is about all-or-nothing?",
            "A transaction that never committed is treated as if it never happened.",
          ],
          solution:
            "Atomicity means an uncommitted transaction is rolled back on recovery. A still has its £50 and B never received it, as if the transfer was never attempted. The application should report a failure (or retry safely).",
          options: [
            {
              id: "half",
              text: "A is down £50 and B is unchanged: the money has vanished.",
              correct: false,
              explanation: "That's exactly what atomicity prevents. Without a transaction, this could happen.",
            },
            {
              id: "both",
              text: "The database finishes the transfer on restart, so B has the £50.",
              correct: false,
              explanation: "The transaction never committed, so the database doesn't complete it; it rolls it back.",
            },
            {
              id: "neither",
              text: "Neither balance has changed.",
              correct: true,
              explanation: "Correct: the uncommitted transaction is rolled back, so it's all or nothing.",
            },
          ],
          reveal:
            "Both balances are back to where they started. The database's recovery process undoes changes from transactions that didn't commit. If the crash had happened just after COMMIT returned, durability would keep both changes instead (assuming the disk survives the crash).",
        },
      ],
    },
    {
      id: "modeling-and-indexes",
      title: "Data modeling and indexes",
      estimatedMinutes: 9,
      takeaways: [
        "List access patterns first; they decide keys, indexes and where to copy data.",
        "Normalise to keep each fact in one place; denormalise hot read paths when joins become the bottleneck, accepting extra storage and copies to keep in sync.",
        "Indexes make matching reads fast but slow down writes and use storage, so add them for real queries only.",
      ],
      interviewRelevance:
        "Interviewers often ask you to sketch the schema and then ask 'how is this query fast?'. Naming the primary key, the index that serves the main query, and any denormalisation shows you've thought beyond boxes on a diagram.",
      activities: [
        {
          id: "denormalise-tradeoff",
          type: "short-answer",
          prompt:
            "The 'My orders' screen joins orders with restaurants just to show each restaurant's name, and that join is now the slowest query in the system. Should you store the restaurant name on each order? Explain the benefit, the cost, and what happens when a restaurant renames itself.",
          hints: [
            "What does copying the name save on every read, and what does it cost on every rename?",
            "Is an old order showing the name the restaurant had at the time actually wrong?",
          ],
          solution:
            "Copying the name removes the join from a very frequent read. The costs are extra storage and copies that can go stale. For orders, keeping the name as it was when ordered is often desirable (like a receipt); if you do need current names, you'd update copies in the background. Either way it's a deliberate trade-off for a hot path, not a default.",
          rubric: [
            "Says denormalising removes the join and speeds up the frequent read",
            "Names a cost: extra storage and/or copies that can become out of date",
            "Addresses renames: either the old name is acceptable (receipt-like) or copies are updated, e.g. in the background",
            "Frames it as a trade-off for a hot read path rather than the always-right choice",
          ],
          modelAnswer:
            "Yes, I'd copy the restaurant name onto each order. 'My orders' is read far more often than restaurants are renamed, so removing the join speeds up the most common read and reduces database load. The cost is a little extra storage per order and data that can drift: after a rename, old orders still show the old name. For an order history that's arguably correct, since it records what the customer saw when ordering. If the product wanted current names everywhere, I'd update the copies with a background job after a rename and accept they're briefly stale. I'd keep the restaurants table as the source of truth.",
        },
        {
          id: "missing-index",
          type: "spot-the-flaw",
          prompt: "Why is this query slow, and what's the fix?",
          scenario:
            "The orders table has 50 million rows and a primary key on order_id. There are no other indexes. The 'My orders' screen runs: find orders where customer_id = 42, newest first, limit 20.",
          hints: [
            "Which column does the query filter on, and is there an index for it?",
            "The query also sorts by date. Could one index handle both the filter and the order?",
          ],
          solution:
            "The only index is on order_id, but the query filters by customer_id, so the database scans all 50 million rows and then sorts the matches. A composite index on (customer_id, created_at) lets it jump to customer 42's orders already in date order and stop after 20. The cost: every insert now also updates this index.",
          options: [
            {
              id: "need-nosql",
              text: "Relational databases can't handle 50 million rows; it needs a NoSQL database.",
              correct: false,
              explanation: "50 million rows is routine for a relational database with the right index. Switching databases wouldn't fix a missing index either.",
            },
            {
              id: "index",
              text: "There's no index on customer_id, so it scans the whole table; add an index on (customer_id, created_at).",
              correct: true,
              explanation: "Correct: the composite index serves both the filter and the newest-first order.",
            },
            {
              id: "limit",
              text: "The LIMIT 20 makes it slow; remove it.",
              correct: false,
              explanation: "Removing the limit would return more data and be slower still.",
            },
            {
              id: "pk",
              text: "order_id shouldn't be the primary key; make customer_id the primary key instead.",
              correct: false,
              explanation: "A customer has many orders, so customer_id isn't unique and can't be the primary key on its own.",
            },
          ],
        },
        {
          id: "index-tradeoffs",
          type: "multi-select",
          prompt: "Which of these are true about adding an index to a table? Select all that apply.",
          hints: [
            "An index is a second structure the database must keep in sync with the table.",
            "Three statements are true. Think about writes, storage, and which queries an index can serve.",
          ],
          solution:
            "True: inserts and updates get slower because each index must be updated; indexes take extra storage; an index on (a, b) helps queries filtering on a, but not queries filtering only on b. False: indexes don't make every query faster, and they don't guarantee uniqueness unless you create a unique index.",
          options: [
            {
              id: "writes",
              text: "Inserts and updates on that table become slower.",
              correct: true,
              explanation: "True: every write must also update each index.",
            },
            {
              id: "all-faster",
              text: "Every query on the table becomes faster.",
              correct: false,
              explanation: "Only queries that match the index's columns benefit. Others are unchanged, and writes get slower.",
            },
            {
              id: "storage",
              text: "It uses extra storage.",
              correct: true,
              explanation: "True: the index is a separate structure, sometimes as large as the table.",
            },
            {
              id: "prefix",
              text: "An index on (customer_id, created_at) won't help a query that filters only on created_at.",
              correct: true,
              explanation: "True: a composite index is sorted by its first column first, so it can't be used efficiently without it.",
            },
            {
              id: "unique",
              text: "Any index stops duplicate values being inserted.",
              correct: false,
              explanation: "Only a unique index enforces uniqueness. A normal index allows duplicates.",
            },
          ],
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Name the four main NoSQL families and a fitting use for each.",
        answer: "Key-value (sessions, carts), document (product catalogues, profiles), wide-column (huge write volumes such as messages or events), graph (social connections, recommendations).",
      },
      {
        question: "What does atomicity guarantee?",
        answer: "All changes in a transaction happen, or none do. An uncommitted transaction is rolled back after a crash.",
      },
      {
        question: "What are the costs of an index?",
        answer: "Slower writes (each index must be updated), extra storage, and it only helps queries that match its columns.",
      },
    ],
    summary:
      "Relational databases offer flexible queries, joins and ACID transactions; NoSQL families give up some of that for scale or flexibility on queries you planned in advance. Model from access patterns: pick keys, add indexes for the real queries, and denormalise hot read paths when joins become too costly.",
    commonMistakes: [
      "Choosing NoSQL just because 'it scales', without naming the access patterns or what you lose.",
      "Forgetting indexes, or indexing every column and slowing down writes.",
      "Denormalising without a plan for keeping copies up to date.",
    ],
    applicationQuestion: {
      question: "For a library app, users borrow books and must never borrow a copy someone else already has. Which database type would you choose, and how would you make 'list my current loans' fast?",
      answer:
        "A relational database: borrowing must check and update a copy's availability atomically, which a transaction (and a unique constraint on active loans per copy) handles. For 'my current loans', add an index on loans (user_id, returned_at) or similar, so the query jumps to that user's open loans instead of scanning the table.",
    },
  },
  sources: [],
  status: "draft",
};
