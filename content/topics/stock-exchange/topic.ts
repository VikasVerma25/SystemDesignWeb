import type { TopicInput } from "../../schema";

const SE_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/28.%20Stock%20Exchange";

export const stockExchange: TopicInput = {
  id: "stock-exchange",
  title: "Stock exchange",
  stage: 5,
  summary:
    "Design the core of an electronic exchange: order types, the order book, a price-time priority matching engine, a sequencer for deterministic order, and a low-latency, fault-tolerant layout.",
  level: "advanced",
  optional: true,
  prerequisites: ["message-queue"],
  objectives: [
    "Explain limit and market orders and how an order book organises bids and asks by price level",
    "Describe a matching engine using price-time priority, and the role of the sequencer",
    "Lay out the critical path (gateway, risk checks, sequencer, matching engine, market data) and why latency shapes it",
    "Explain how a hot standby replaying the event log gives fault tolerance with deterministic recovery",
  ],
  glossary: ["limit-order", "market-order", "order-book", "matching-engine", "sequencer", "latency", "throughput", "single-point-of-failure", "replication"],
  units: [
    {
      id: "orders-and-order-book",
      title: "Requirements, orders and the order book",
      estimatedMinutes: 8,
      takeaways: [
        "Interview scope: limit and market orders, matching, market data and risk checks, for a modest number of symbols.",
        "A limit order names a price and may rest in the book; a market order executes immediately at the best available prices.",
        "The order book keeps bids and asks grouped by price level; the gap between best bid and best ask is the spread.",
      ],
      interviewRelevance:
        "You can't design the matching engine without first explaining the order book clearly, and interviewers watch for precise vocabulary here.",
      activities: [
        {
          id: "se-orders-estimate",
          type: "estimate",
          prompt: "An exchange receives 1 billion orders a day. Roughly how many orders per second is that on average during trading hours?",
          answer: 43000,
          unit: "orders per second",
          tolerance: 0.2,
          assumptions: [
            "1,000,000,000 orders per day.",
            "All orders arrive during a 6.5-hour trading session (9:30 to 16:00), not across 24 hours.",
            "Average rate only; peaks (such as the market open) will be several times higher.",
          ],
          hints: ["Convert 6.5 hours to seconds first.", "6.5 × 3,600 = 23,400 seconds; then divide 1 billion by that."],
          solution:
            "6.5 hours × 3,600 = 23,400 seconds. 1,000,000,000 ÷ 23,400 ≈ 42,700, so about 43,000 orders per second on average. Peaks at the open and close can be several times that, so the design must handle hundreds of thousands per second with very low latency. Using 24 hours instead would underestimate by almost 4×.",
        },
        {
          id: "se-vocab-match",
          type: "match",
          prompt: "Match each term to its meaning.",
          hints: ["Bids are buyers; asks are sellers.", "One term describes the gap between two prices."],
          solution:
            "A limit order names a price and can wait; a market order executes now at whatever prices are available. A bid is an offer to buy, an ask an offer to sell. The spread is the gap between the best ask and the best bid.",
          pairs: [
            { left: "Limit order", right: "Buy or sell at this price or better; may wait in the book" },
            { left: "Market order", right: "Execute now at the best available prices" },
            { left: "Bid", right: "A resting offer to buy" },
            { left: "Ask", right: "A resting offer to sell" },
            { left: "Spread", right: "Best ask price minus best bid price" },
          ],
        },
        {
          id: "se-market-order",
          type: "predict-reveal",
          prompt:
            "The ask side of the book is: 200 shares at £100.10, then 500 shares at £100.20. A market order arrives to buy 400 shares. What happens?",
          hints: ["A market order takes the cheapest asks first.", "When one price level runs out, it moves to the next."],
          solution:
            "It buys all 200 shares at £100.10, then 200 of the 500 at £100.20. The average price is (200 × 100.10 + 200 × 100.20) ÷ 400 = £100.15. The £100.10 level is gone, 300 shares remain at £100.20, and the best ask rises to £100.20.",
          options: [
            {
              id: "all-best",
              text: "All 400 shares fill at £100.10.",
              correct: false,
              explanation: "Only 200 shares are offered at £100.10. The rest must come from the next level.",
            },
            {
              id: "rests",
              text: "The order waits in the book until 400 shares are offered at one price.",
              correct: false,
              explanation: "That's not how market orders work; they never rest, they take what's available now.",
            },
            {
              id: "walks",
              text: "200 fill at £100.10 and 200 at £100.20; the best ask becomes £100.20.",
              correct: true,
              explanation: "Right. The order 'walks the book', consuming price levels from best to worse.",
            },
          ],
          reveal:
            "200 shares at £100.10 and 200 at £100.20, averaging £100.15. The book now shows 300 shares at £100.20 as the best ask. This is why large market orders can get worse prices than the quoted best ask, an effect called slippage.",
        },
      ],
    },
    {
      id: "matching-and-sequencing",
      title: "Matching engine, sequencer and the critical path",
      estimatedMinutes: 9,
      takeaways: [
        "Price-time priority: the best price matches first, and at the same price the earliest order wins.",
        "The sequencer stamps every inbound order and outbound result with a sequence number, making processing deterministic and replayable.",
        "The critical path is kept short: gateway, risk checks, sequencer, matching engine; market data and reporting hang off it.",
      ],
      interviewRelevance:
        "The matching engine and sequencer are the heart of this question; explaining determinism and fairness is what interviewers listen for.",
      activities: [
        {
          id: "se-price-time",
          type: "mcq",
          prompt:
            "Three resting buy orders: Ana bids £50.00 at 10:00:01, Ben bids £50.05 at 10:00:03, Cara bids £50.00 at 10:00:00. A sell order for 100 shares at £50.00 arrives. Each bid is for 100 shares. Who is filled?",
          hints: ["Price comes before time.", "Which buyer is offering the most?"],
          solution:
            "Price first: Ben's £50.05 is the best bid, so Ben's order is matched and the seller's 100 shares are used up. Time only breaks ties between orders at the same price, so if a second seller came, Cara (10:00:00) would be matched before Ana (10:00:01).",
          options: [
            { id: "cara", text: "Cara, because she bid first.", correct: false, explanation: "Time only decides between orders at the same price. Ben's higher price takes priority." },
            { id: "ben", text: "Ben, because he offers the best price.", correct: true, explanation: "Yes: price priority comes first; time breaks ties within a price level." },
            { id: "split", text: "Ana and Cara share it, 50 shares each.", correct: false, explanation: "Some markets use pro-rata allocation, but under price-time priority there's no splitting, and Ben's better price wins anyway." },
          ],
        },
        {
          id: "se-critical-path",
          type: "order-steps",
          prompt: "Put the steps of an order's journey through the exchange's critical path in order.",
          hints: ["Nothing reaches the matching engine before it has been checked and numbered.", "Market data is produced from the engine's output."],
          solution:
            "The broker's order enters through the gateway, is checked by risk management (valid, within limits, funds available), and is stamped with a sequence number. The matching engine then matches it against the book. The results are sequenced on the way out and published as executions to the broker and as market data to everyone.",
          steps: [
            "The broker sends a new order to the exchange's client gateway.",
            "Risk checks validate it: format, price limits, and the client's funds or position.",
            "The inbound sequencer stamps it with the next sequence number.",
            "The matching engine matches it against the order book for that symbol.",
            "The outbound sequencer numbers the results (fills, book updates).",
            "Execution reports go to the broker and market data is published to subscribers.",
          ],
        },
      ],
    },
    {
      id: "low-latency-and-fault-tolerance",
      title: "Low latency and fault tolerance",
      estimatedMinutes: 9,
      takeaways: [
        "Low latency comes from removing work from the critical path: one server, a single thread per symbol, no network hops between stages.",
        "Because matching is deterministic, a hot standby that replays the same sequenced event log reaches the same state.",
        "Failover must be fast but safe: detect the failure, make sure only one primary is active, then switch.",
      ],
      interviewRelevance:
        "Interviewers want to hear why an exchange runs its core on one machine rather than a fleet of microservices, and how it survives that machine failing.",
      activities: [
        {
          id: "se-multithread-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with this design for a symbol's matching engine?",
          scenario:
            "To use all 32 CPU cores, the matching engine for one popular stock processes incoming orders on 32 threads at once, each taking orders from a shared queue and updating the shared order book under a lock. A standby server runs the same code on the same input to stay in sync.",
          hints: [
            "With 32 threads, which order is processed first when two arrive together?",
            "Would the standby's threads interleave in exactly the same way?",
          ],
          solution:
            "Thread scheduling is non-deterministic, so the order in which orders hit the book can differ from the sequence numbers, and differ between primary and standby. That breaks fairness (price-time priority depends on order) and means the standby can reach a different book. Contention on the lock also adds latency. A single thread per symbol, consuming orders in sequence order, is simpler, deterministic and usually faster.",
          options: [
            {
              id: "memory",
              text: "32 threads use too much memory for one order book.",
              correct: false,
              explanation: "Threads cost little memory. The problem is ordering, not space.",
            },
            {
              id: "nondeterministic",
              text: "Processing order depends on thread timing, so fairness breaks and the standby can diverge.",
              correct: true,
              explanation: "Exactly. Determinism is what makes the order book fair and replayable; parallel matching on one book loses it.",
            },
            {
              id: "slow-standby",
              text: "The standby should use fewer threads to save cost.",
              correct: false,
              explanation: "Cost isn't the issue: with nondeterministic threading, no thread count guarantees the standby matches the primary.",
            },
          ],
        },
        {
          id: "se-latency-techniques",
          type: "multi-select",
          prompt: "Which techniques reduce latency on an exchange's critical path? Select all that apply.",
          hints: ["Think about network hops, disk and coordination.", "One option adds work to every order."],
          solution:
            "Keeping the gateway, sequencer and matching engine on one server avoids network hops; passing messages through shared memory avoids sockets; single-threaded processing pinned to a CPU core avoids locks and context switches. Synchronously writing every order to a remote relational database adds milliseconds and belongs off the critical path.",
          options: [
            { id: "one-server", text: "Run the critical-path components on one server", correct: true, explanation: "Each network hop costs far more than an in-memory hand-off." },
            { id: "shared-mem", text: "Pass messages between components through shared memory (for example, a memory-mapped event store)", correct: true, explanation: "Avoids network and kernel overhead between stages." },
            { id: "pinned", text: "A single thread per symbol, pinned to a CPU core, with no locks", correct: true, explanation: "No lock contention or context switches, and processing stays deterministic." },
            { id: "remote-db", text: "Write each order to a remote relational database before matching", correct: false, explanation: "A round trip to a remote database on every order adds milliseconds; persistence is done via the local event log instead." },
          ],
        },
        {
          id: "se-failover-answer",
          type: "short-answer",
          prompt: "The server running the primary matching engine for a group of symbols crashes. Describe how the exchange recovers and what could go wrong.",
          hints: ["What does the standby have that lets it reach the same state?", "What if the primary isn't really dead, just slow?"],
          solution:
            "A hot standby has been consuming the same sequenced event log and applying it with the same deterministic code, so its order book matches. On a confirmed failure it is promoted and continues from the next sequence number. Risks include false detection (two primaries), the last few events before the crash, and clients needing to learn the new primary.",
          rubric: [
            "Hot standby replays the same sequenced event log, so it has the same order book",
            "Explains that determinism is what makes replay give identical state",
            "Describes failure detection (heartbeats) and promotion, continuing from the next sequence number",
            "Mentions avoiding two active primaries (split brain), e.g. a leader election or fencing",
            "Notes events must be replicated before being acknowledged, or recent orders could be lost",
          ],
          modelAnswer:
            "Each matching engine has a hot standby that receives the same sequenced event log and applies it with the same deterministic code, so its order book is identical to the primary's, just a few microseconds behind. Heartbeats detect the crash; after a short timeout, a leader election (for example via a consensus-based cluster) promotes the standby, which continues from the next sequence number and starts publishing results. The main risks are a false positive, where a slow primary is declared dead and two primaries both match orders, which fencing or consensus prevents, and losing orders that the primary acknowledged but never replicated, so events should reach the standby before execution reports go out. Brokers' gateways reconnect to the new primary, and the exchange may briefly pause trading in those symbols during the switch.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What is price-time priority?",
        answer: "Orders at the best price are matched first; among orders at the same price, the earliest one is matched first.",
      },
      {
        question: "Why does an exchange need a sequencer?",
        answer:
          "It gives every inbound order and outbound result a strictly increasing sequence number, so processing is in one agreed order. That makes matching fair, deterministic, replayable and easy to check for gaps.",
      },
      {
        question: "Why do exchanges often run the matching engine single-threaded on one server?",
        answer:
          "Network hops, locks and context switches dominate latency at microsecond scales, and multi-threaded matching on one book is non-deterministic. One thread per symbol on one server is fast, simple and replayable.",
      },
    ],
    summary:
      "An exchange accepts limit and market orders, keeps an order book of bids and asks by price level per symbol, and matches them with price-time priority. Orders pass gateway, risk checks and a sequencer before a single-threaded matching engine; results are sequenced and published as executions and market data. Low latency comes from keeping the critical path on one machine; fault tolerance comes from a hot standby deterministically replaying the event log. This is a simplified, interview-sized model of real exchanges.",
    commonMistakes: [
      "Designing the matching path as many networked microservices with a database write per order.",
      "Matching one symbol's orders on multiple threads, losing determinism and fairness.",
      "Treating market orders as if they could rest in the book.",
      "Forgetting risk checks before matching, or forgetting to handle a failover with two active primaries.",
    ],
    applicationQuestion: {
      question: "Market data subscribers include both high-frequency traders and a public website. How would you publish market data to both fairly and efficiently?",
      answer:
        "Build the market data feed from the outbound sequenced events, so everyone sees the same ordered updates. Serve professional clients over a low-latency feed (for example, multicast in the data centre, delivered to all at the same time for fairness), and serve the public website from a downstream, slower tier that aggregates updates (such as one snapshot per second) through caches and CDNs, off the critical path.",
    },
  },
  sources: [{ title: "system-design-notes: Stock Exchange", url: SE_SOURCE }],
  status: "draft",
};
