import type { TopicInput } from "../../schema";

const ADS_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/21.%20Ad%20Click%20Event%20Aggregation";

export const adClickAggregation: TopicInput = {
  id: "ad-click-aggregation",
  title: "Ad click event aggregation",
  stage: 5,
  summary:
    "Count billions of ad clicks per ad per minute accurately enough to bill on: streaming versus batch, event time and watermarks, windows, exactly-once concerns, reconciliation and hot ads.",
  level: "advanced",
  optional: true,
  prerequisites: ["message-queue"],
  objectives: [
    "Turn ad-click requirements into a scale estimate and a streaming pipeline design",
    "Explain event time versus processing time, watermarks and late events",
    "Choose tumbling or sliding windows for per-minute counts and top-N queries",
    "Make the pipeline accurate enough for billing with deduplication, exactly-once processing and batch reconciliation",
  ],
  glossary: ["event-time", "watermark", "tumbling-window", "exactly-once", "consumer-offset", "throughput", "qps", "idempotent"],
  units: [
    {
      id: "requirements-and-design",
      title: "Requirements and the pipeline",
      estimatedMinutes: 8,
      takeaways: [
        "The core outputs are clicks per ad per minute and the top-N ads over a recent window; both feed billing, so accuracy matters more than usual.",
        "A typical design is: click logs into a message queue, a streaming aggregation service, results into a database that serves queries.",
        "Keep the raw events as well as the aggregates, so you can recompute when something goes wrong.",
      ],
      interviewRelevance:
        "This question tests stream-processing judgement. Interviewers look for a clear pipeline and for the observation that billing changes the accuracy bar.",
      activities: [
        {
          id: "clicks-estimate",
          type: "estimate",
          prompt: "The platform records 1 billion ad clicks per day. What is the average click rate per second?",
          answer: 11600,
          unit: "clicks per second",
          tolerance: 0.25,
          assumptions: [
            "1,000,000,000 clicks per day.",
            "86,400 seconds in a day; clicks spread evenly for the average.",
          ],
          hints: [
            "Divide daily clicks by the seconds in a day.",
            "86,400 is close to 100,000, which gives a quick sanity check of about 10,000.",
          ],
          solution:
            "1,000,000,000 ÷ 86,400 ≈ 11,574, so about 11,600 clicks per second on average. Traffic isn't even, so design for a peak several times higher; at 5× peak that's roughly 58,000 per second.",
        },
        {
          id: "stream-or-batch",
          type: "mcq",
          prompt: "Advertisers want to see clicks per minute on a dashboard within a minute or two of them happening. What processing approach fits best?",
          hints: [
            "How long does a nightly or hourly batch take to show new data?",
            "The requirement is a freshness of a minute or two.",
          ],
          solution:
            "Batch jobs over a day or an hour of data can't meet a one-to-two-minute freshness target. A streaming aggregation service that updates counts continuously can. Batch still has a role: periodic recomputation to check and correct the streaming results.",
          options: [
            {
              id: "streaming",
              text: "A streaming aggregation service reading clicks from a message queue.",
              correct: true,
              explanation: "Yes. It aggregates continuously, so per-minute counts are ready shortly after each minute ends.",
            },
            {
              id: "nightly",
              text: "A nightly batch job over the day's logs.",
              correct: false,
              explanation: "Accurate and simple, but advertisers would wait up to a day for numbers.",
            },
            {
              id: "query-raw",
              text: "Store every raw click and count with a database query each time the dashboard loads.",
              correct: false,
              explanation: "Scanning millions of raw rows on every dashboard refresh is slow and expensive at this volume.",
            },
          ],
        },
        {
          id: "keep-raw",
          type: "multi-select",
          prompt: "Why store the raw click events as well as the per-minute aggregates? Select all that apply.",
          hints: [
            "Think about bugs, disputes and new questions you haven't thought of yet.",
            "One option claims raw storage makes the live dashboard faster. Does it?",
          ],
          solution:
            "Raw events let you recompute aggregates after a bug, reconcile against the streaming results, answer billing disputes and support new queries later. They don't make the live dashboard faster; that's what the aggregates are for.",
          options: [
            { id: "recompute", text: "Recompute aggregates after a bug in the aggregation code", correct: true, explanation: "Without raw data, wrong counts would be permanent." },
            { id: "reconcile", text: "Run a batch job to check the streaming results", correct: true, explanation: "Reconciliation needs an independent source of truth." },
            { id: "disputes", text: "Answer an advertiser who disputes their bill", correct: true, explanation: "You can show event-level evidence." },
            { id: "faster", text: "Make the live dashboard queries faster", correct: false, explanation: "Dashboards read the small pre-computed aggregates. Raw data is far larger and slower to query." },
          ],
        },
      ],
    },
    {
      id: "time-and-windows",
      title: "Event time, windows and late events",
      estimatedMinutes: 9,
      takeaways: [
        "Count by event time (when the click happened), not processing time, or delays and backlogs shift clicks into the wrong minute.",
        "Tumbling windows give per-minute counts; sliding windows answer 'top ads over the last M minutes'.",
        "A watermark decides when a window closes: waiting longer catches more late events but delays results. Very late events need a correction path.",
      ],
      interviewRelevance:
        "Event time, watermarks and late data are the heart of this question. A clear explanation of the latency versus completeness trade-off is what interviewers listen for.",
      activities: [
        {
          id: "time-flaw",
          type: "spot-the-flaw",
          prompt: "What's wrong with these counts?",
          scenario:
            "The aggregation service assigns each click to a minute using the server's clock when it processes the click. One evening the service is down for 10 minutes; when it restarts, it works through the backlog in about two minutes.",
          hints: [
            "Which minute do the backlogged clicks get counted in?",
            "Compare when they happened with when they were processed.",
          ],
          solution:
            "Using processing time, ten minutes of clicks are counted in the two minutes after the restart: the outage minutes show near zero and the recovery minutes show a huge spike. Advertisers billed per minute or by time of day are charged wrongly. Assign clicks by event time, the timestamp from when the click happened.",
          options: [
            {
              id: "lost",
              text: "The clicks during the outage are lost.",
              correct: false,
              explanation: "They're in the message queue and get processed after the restart. The problem is which minute they're counted in.",
            },
            {
              id: "double",
              text: "Every backlogged click is counted twice.",
              correct: false,
              explanation: "Duplicates are a separate risk; nothing in this scenario causes them.",
            },
            {
              id: "processing-time",
              text: "Backlogged clicks land in the wrong minutes because counts use processing time.",
              correct: true,
              explanation: "Right: ten minutes of clicks pile into two, distorting every per-minute count around the outage.",
            },
          ],
        },
        {
          id: "window-match",
          type: "match",
          prompt: "Match each requirement to the window or mechanism that fits it.",
          hints: [
            "One requirement has non-overlapping buckets; another looks back over a moving span.",
            "One concerns when to stop waiting for stragglers.",
          ],
          solution:
            "Per-ad clicks for each minute: tumbling window. Top 100 ads over the last 5 minutes, updated every minute: sliding window. Deciding when a minute's count is final: watermark. A click arriving an hour late: correction via batch recomputation or an update to the stored aggregate.",
          pairs: [
            { left: "Clicks per ad for each separate minute", right: "Tumbling window" },
            { left: "Top 100 ads over the last 5 minutes, refreshed every minute", right: "Sliding window" },
            { left: "Deciding when a minute's count can be emitted", right: "Watermark" },
            { left: "A click that arrives an hour late", right: "Correction by later recomputation or update" },
          ],
        },
        {
          id: "watermark-predict",
          type: "predict-reveal",
          prompt:
            "The watermark allows 15 seconds of lateness: a minute's window is closed once events up to 15 seconds past its end have been seen. A click with event time 10:00:50 arrives when the watermark is at 10:01:20. What happens to it in the streaming job?",
          hints: [
            "Which window does 10:00:50 belong to, and when did it close?",
            "10:01:00 plus 15 seconds of allowed lateness.",
          ],
          solution:
            "The click belongs to the 10:00 to 10:01 window, which closed when the watermark passed 10:01:15. At 10:01:20 the window is already emitted, so the event is late. Typical handling: drop it and log it, send it to a side output for later correction, or reopen and update the stored count if the system supports updates.",
          options: [
            { id: "counted", text: "It's added to the 10:00 window as normal.", correct: false, explanation: "That window closed at a watermark of 10:01:15, five seconds earlier." },
            { id: "late", text: "It's treated as late: the 10:00 window has already been emitted.", correct: true, explanation: "Yes. It needs a late-data path: drop, side output, or a correction to the stored result." },
            { id: "next", text: "It's counted in the 10:01 window instead.", correct: false, explanation: "Moving it to a different minute would make that minute wrong; event-time windows don't do this." },
          ],
          reveal:
            "It's late. The 10:00 window closed once the watermark passed 10:01:15. A longer allowed lateness would have caught it but delayed every result; that's the trade-off. Late events usually go to a side output that a correction or reconciliation job applies.",
        },
      ],
    },
    {
      id: "correctness-and-scale",
      title: "Accuracy, failures and hot ads",
      estimatedMinutes: 9,
      takeaways: [
        "Duplicates come from client retries and from consumers replaying after a crash; deduplicate by click id and commit outputs and offsets together.",
        "Reconcile with a batch job over raw events, and treat the batch result as the source of truth for billing.",
        "Partition by ad id for parallelism, and split very hot ads across several aggregation nodes, then merge.",
      ],
      interviewRelevance:
        "Billing accuracy and failure recovery are where the deep dive goes. Showing both a streaming fast path and a batch check demonstrates mature thinking.",
      activities: [
        {
          id: "dup-sources",
          type: "multi-select",
          prompt: "Which of these can cause a click to be counted twice? Select all that apply.",
          hints: [
            "Think about retries at the edges and crashes in the middle.",
            "One option describes a delay, not a repeat.",
          ],
          solution:
            "Client or collector retries after a timeout can send the same click twice. An aggregation node that crashes after updating counts but before committing its offset reprocesses those clicks. Bot clicks are a different problem: each is a new event, so they need fraud filtering rather than deduplication. A slow network delays a click but doesn't duplicate it by itself.",
          options: [
            { id: "retry", text: "A client retries after a timeout, though the first send succeeded", correct: true, explanation: "Classic at-least-once duplication at the edge." },
            { id: "crash", text: "An aggregation node crashes after updating counts but before committing its offset", correct: true, explanation: "On restart it re-reads and re-counts those clicks." },
            { id: "fraud", text: "A bot clicks the same ad repeatedly", correct: false, explanation: "Each bot click is a separate event with its own click id, so it isn't one click counted twice and dedup won't catch it. It still inflates counts and needs fraud filtering before billing." },
            { id: "slow", text: "A click is delayed by a slow network", correct: false, explanation: "Delay makes it late, not duplicated." },
          ],
        },
        {
          id: "hot-ad",
          type: "mcq",
          prompt: "Clicks are partitioned by ad id. During a big sporting event, one ad gets 30% of all clicks and its aggregation node can't keep up. What's a good fix?",
          hints: [
            "All clicks for one ad currently go to one node.",
            "Can you split one ad's counting work and combine the partial counts afterwards?",
          ],
          solution:
            "Counting is easy to split: add a small random or round-robin suffix for hot ad ids so their clicks spread over several partitions and nodes, count partial results, then merge them in a second step. More partitions overall won't help, because hashing still sends one ad id to one partition.",
          options: [
            { id: "more-partitions", text: "Double the number of partitions for the topic.", correct: false, explanation: "Hashing still sends every click for this ad to a single partition." },
            { id: "bigger", text: "Give that node a bigger machine and hope it's enough.", correct: false, explanation: "Can buy time, but there's a ceiling and the next hot ad may be bigger." },
            { id: "drop", text: "Sample the hot ad's clicks and multiply up.", correct: false, explanation: "Estimates aren't acceptable for billing." },
            { id: "split-merge", text: "Spread the hot ad's clicks across several nodes, then merge the partial counts.", correct: true, explanation: "Yes. Counts are additive, so partial sums can be combined exactly." },
          ],
        },
        {
          id: "reconcile-answer",
          type: "short-answer",
          prompt:
            "Your streaming counts and a nightly batch recount over raw events disagree by 0.3% for yesterday. Which do you bill on, and how would you design the system to handle this routinely?",
          hints: [
            "Which one has seen every event, including late ones, and could be rerun?",
            "Think about what happens to the dashboard numbers after the batch finishes.",
          ],
          solution:
            "Bill on the batch result: it runs over the complete, deduplicated raw events after late data has arrived, and it can be rerun. Use streaming for fresh, approximate dashboards, and have the batch job overwrite or correct the aggregates. Alert when the gap exceeds a threshold, because a large gap signals a bug.",
          rubric: [
            "Chooses the batch result (or a clearly justified source of truth) for billing",
            "Explains why: complete data including late events, deduplication, rerunnable",
            "Describes correcting the stored aggregates after the batch run",
            "Mentions monitoring the discrepancy and investigating when it exceeds a threshold",
          ],
          modelAnswer:
            "I'd bill on the batch recount. It runs after late events have arrived, over the full raw log with deduplication by click id, and it can be rerun if a bug is found. Streaming is for fast dashboards and is allowed to be slightly off. After each batch run, the job overwrites yesterday's per-minute aggregates with the corrected values, so the dashboard converges to the billed numbers. I'd record the discrepancy per day and alert above a threshold, say 1%, because a gap that large usually means a bug, such as a misconfigured watermark or a broken dedup step, not just late data.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "Why aggregate ad clicks by event time rather than processing time?",
        answer: "Processing time shifts clicks into the wrong minute whenever events are delayed or a backlog is replayed. Event time reflects when the click happened, which is what advertisers are billed on.",
      },
      {
        question: "What trade-off does the watermark's allowed lateness control?",
        answer: "Longer lateness catches more late events (more complete results) but delays every window's result. Shorter lateness is fresher but leaves more late events for a correction path.",
      },
      {
        question: "How do you fix a hot ad overloading one aggregation node?",
        answer: "Spread its clicks over several partitions or nodes (for example with a key suffix), count partial results, then merge them. Counts are additive, so the merge is exact.",
      },
    ],
    summary:
      "Click events flow into a message queue, a streaming service counts them per ad in one-minute tumbling windows by event time, and results go to a database for queries; top-N uses sliding windows. Watermarks decide when windows close, trading freshness for completeness. Duplicates are removed by click id with outputs and offsets committed together, and a batch job over stored raw events reconciles and corrects results for billing.",
    commonMistakes: [
      "Windowing by processing time, so outages and backlogs distort per-minute counts.",
      "Ignoring late events, or waiting forever for them.",
      "Assuming the queue gives exactly-once counting without deduplication or transactional commits.",
      "Throwing away raw events, leaving no way to recompute or reconcile.",
    ],
    applicationQuestion: {
      question:
        "Product asks for a live 'top 10 ads in the last 10 minutes' widget, refreshed every minute, at the same scale. How would you add it?",
      answer:
        "Reuse the per-ad per-minute counts from the tumbling windows. A sliding 10-minute window sums each ad's last 10 one-minute counts every minute. Each partition computes its local top 10 and a final step merges them into the global top 10; since every ad lives in one partition (or is merged first if split), the merge is correct. Store the result in a small table or cache for the widget.",
    },
  },
  sources: [{ title: "system-design-notes: Ad Click Event Aggregation", url: ADS_SOURCE }],
  status: "draft",
};
