import type { TopicInput } from "../../schema";

const MON_SOURCE = "https://github.com/liquidslr/system-design-notes/tree/main/20.%20Metrics%20Monitoring%20and%20Alerting%20System";

export const monitoring: TopicInput = {
  id: "monitoring",
  title: "Metrics, monitoring and alerting",
  stage: 5,
  summary:
    "Design a metrics platform: the time-series data model, pull versus push collection, a write-heavy storage layer with downsampling, a query service, dashboards and alerting.",
  level: "advanced",
  optional: true,
  prerequisites: ["queues"],
  objectives: [
    "Describe the metrics data model (name, labels, timestamp, value) and estimate write load",
    "Compare pull and push collection and say when each fits",
    "Explain why a time-series database, downsampling and retention tiers suit metrics, and how cardinality explodes",
    "Design an alerting pipeline with rules, deduplication and routing",
  ],
  glossary: ["time-series-database", "metric-cardinality", "downsampling", "throughput", "latency", "availability", "cache"],
  units: [
    {
      id: "data-model-and-collection",
      title: "Requirements, data model and collection",
      estimatedMinutes: 9,
      takeaways: [
        "A data point is a metric name, a set of labels, a timestamp and a value; each unique label combination is its own time series.",
        "The load is write-heavy and steady: many small appends, with reads mostly over recent time ranges.",
        "Pull suits known, long-lived targets and easy health detection; push suits short-lived jobs and networks the collector can't reach.",
      ],
      interviewRelevance:
        "Metrics systems are a common question for infrastructure roles. Getting the data model and the write volume right early shapes every later choice.",
      activities: [
        {
          id: "points-estimate",
          type: "estimate",
          prompt:
            "You monitor 10,000 servers. Each exposes 500 metric series, collected every 10 seconds. About how many data points per second does the system ingest?",
          answer: 500000,
          unit: "data points per second",
          tolerance: 0.2,
          assumptions: [
            "10,000 servers, 500 series each, all scraped every 10 seconds.",
            "Each series produces one data point per collection.",
            "Collections are spread evenly over time.",
          ],
          hints: [
            "First count the total number of series.",
            "Each series produces one point every 10 seconds, so divide by 10.",
          ],
          solution:
            "10,000 × 500 = 5,000,000 series. Each produces one point every 10 seconds, so 5,000,000 ÷ 10 = 500,000 points per second. At roughly 16 bytes per raw point that is about 8 MB/s, or around 0.7 TB a day before compression, which is why compression and downsampling matter.",
        },
        {
          id: "pull-push",
          type: "mcq",
          prompt: "A nightly batch job runs for 40 seconds and then exits. It reports how many records it processed. Which collection model fits best?",
          hints: [
            "In pull, a collector visits each target on a schedule, say every 15 seconds.",
            "What if the target has already gone by the time the collector arrives?",
          ],
          solution:
            "Short-lived jobs may finish between scrapes, so pull can miss them entirely. Push the final metrics to a collector (or a push gateway that a puller then scrapes) before exiting. Pull remains a good default for long-lived services.",
          options: [
            {
              id: "pull",
              text: "Pull: the collector scrapes the job's metrics endpoint every 60 seconds.",
              correct: false,
              explanation: "A 40-second job can start and finish between two scrapes, so its metrics may never be collected.",
            },
            {
              id: "logs",
              text: "Neither: write the count to a log file on the server.",
              correct: false,
              explanation: "Logs help debugging, but you'd lose the ability to graph and alert on the number alongside other metrics.",
            },
            {
              id: "push",
              text: "Push: the job sends its metrics to a collector just before it exits.",
              correct: true,
              explanation: "Yes. The job decides when to send, so nothing is missed even though it lives for seconds.",
            },
          ],
        },
        {
          id: "labels-match",
          type: "match",
          prompt: "Match each part of a metrics data point to an example.",
          hints: [
            "One part names what's measured, one identifies which instance it came from.",
            "The remaining two say when and how much.",
          ],
          solution:
            "Name: what's measured (http_requests_total). Labels: key-value pairs identifying the source (host, region, status). Timestamp: when it was measured. Value: the number itself.",
          pairs: [
            { left: "Metric name", right: "http_requests_total" },
            { left: "Labels", right: "host=web-7, region=eu-west, status=500" },
            { left: "Timestamp", right: "2026-03-01T10:15:20Z" },
            { left: "Value", right: "1,284" },
          ],
        },
      ],
    },
    {
      id: "storage-and-alerting",
      title: "Storage, queries and alerting",
      estimatedMinutes: 10,
      takeaways: [
        "Store metrics in a time-series database, buffer ingestion through a queue, and keep raw data briefly and downsampled data for longer.",
        "Cardinality, not request count, is what usually breaks metrics systems: never use unbounded values like user ids as labels.",
        "Alerting evaluates rules over a window, then deduplicates, groups and routes alerts so humans get one useful page, not hundreds.",
      ],
      interviewRelevance:
        "Deep dives usually go to storage efficiency, cardinality and alert fatigue. Naming these problems and their fixes shows operational experience.",
      activities: [
        {
          id: "cardinality-flaw",
          type: "spot-the-flaw",
          prompt: "Why did the metrics database fall over after this change?",
          scenario:
            "A team adds a user_id label to their request-latency metric so they can debug individual users. The service has 1 million active users, 50 endpoints and 5 status codes. Within a day, the time-series database runs out of memory.",
          hints: [
            "Each unique combination of label values is a separate series.",
            "Multiply the possible values of each label.",
          ],
          solution:
            "Series count is roughly the product of label values: 1,000,000 × 50 × 5 = 250 million possible series, versus 250 before the change. Each active series costs index memory. Keep high-cardinality identifiers like user ids in logs or traces, and use labels only for bounded values.",
          options: [
            {
              id: "rate",
              text: "Requests per second went up because of the new label.",
              correct: false,
              explanation: "Adding a label doesn't change how many requests the service handles.",
            },
            {
              id: "cardinality",
              text: "The label multiplied the number of series to as many as 250 million.",
              correct: true,
              explanation: "Right. Cardinality exploded from 50 × 5 = 250 series to up to 250 million.",
            },
            {
              id: "retention",
              text: "Retention was too long.",
              correct: false,
              explanation: "Retention affects disk over time; this failure happened within a day and in memory, from the number of series.",
            },
          ],
        },
        {
          id: "alert-steps",
          type: "order-steps",
          prompt: "Put the stages of an alert in order, from data to a person being notified.",
          hints: [
            "A rule must have data to evaluate and must stay true for a while before firing.",
            "Deduplication happens before anyone is notified.",
          ],
          solution:
            "Metrics are ingested and stored; the alert evaluator runs a rule query on a schedule; the condition must hold for its configured duration; the alert manager deduplicates and groups related alerts; routing rules pick a team and channel; the on-call engineer is paged.",
          steps: [
            "Metrics are collected and written to the time-series database",
            "The alert evaluator runs the rule's query on a schedule",
            "The condition stays true for the configured duration (e.g. 5 minutes)",
            "The alert manager deduplicates and groups related alerts",
            "Routing rules choose the team and channel",
            "The on-call engineer is notified",
          ],
        },
        {
          id: "monitor-the-monitor",
          type: "short-answer",
          prompt:
            "Your monitoring system runs in the same data centre as the services it watches. The data centre loses power. What goes wrong with alerting, and how would you design around it?",
          hints: [
            "Who sends the alert when the alerting system is also down?",
            "Think about the absence of data, and about running something elsewhere.",
          ],
          solution:
            "If the monitoring stack dies with everything else, nobody is told. Run at least a minimal monitoring or heartbeat checker in a separate failure domain, alert on missing data (no data for N minutes is itself an alert), and use an external 'dead man's switch' that pages when it stops receiving regular heartbeats.",
          rubric: [
            "Identifies that alerts can't be sent when the monitoring system shares the failure",
            "Proposes monitoring from a separate region, provider or failure domain",
            "Mentions alerting on absent data or a heartbeat (dead man's switch)",
            "Notes a trade-off, such as extra cost or a second system to maintain",
          ],
          modelAnswer:
            "Both the services and the monitoring stack go dark, so the alert evaluator never runs and nobody is paged: silence looks like health. I'd run a small, independent monitor in a different region or with an external provider that checks key endpoints and the main monitoring system itself. The main system should send a heartbeat alert continuously; an external dead man's switch pages someone if those heartbeats stop. Rules should also treat 'no data for 5 minutes' as an alert. The cost is a second system to run and pay for, but it only needs to cover the most critical signals.",
        },
      ],
    },
  ],
  revision: {
    recallQuestions: [
      {
        question: "What makes up a single metrics data point?",
        answer: "A metric name, a set of labels (key-value pairs), a timestamp and a numeric value. Each unique combination of name and labels is its own time series.",
      },
      {
        question: "Why is downsampling used?",
        answer: "Old data is rarely needed at full resolution. Replacing fine points with coarser averages (or min/max) as data ages saves large amounts of storage while keeping long-term trends.",
      },
      {
        question: "What is cardinality explosion and how do you prevent it?",
        answer: "The series count grows as the product of label values; an unbounded label like user id can create millions of series. Keep labels to bounded values and put high-cardinality detail in logs or traces.",
      },
    ],
    summary:
      "A metrics system collects name-plus-labels time series by pull or push, buffers writes through a queue, and stores them in a time-series database tuned for heavy appends and time-range reads. Raw data is kept briefly and downsampled for long-term retention. A query service feeds dashboards and an alert evaluator, whose alerts are deduplicated, grouped and routed. The usual breaking points are cardinality and alert fatigue.",
    commonMistakes: [
      "Using a general relational database without considering the write volume and time-range queries.",
      "Putting unbounded values such as user ids or request ids in labels.",
      "Paging on every rule match without deduplication, grouping or a 'for' duration, causing alert fatigue.",
      "Running the only monitoring system in the same failure domain as what it monitors.",
    ],
    applicationQuestion: {
      question:
        "Leadership wants 13 months of metrics history for capacity planning, but storage costs are already high with 30 days of 10-second data. What would you propose?",
      answer:
        "Tiered retention with downsampling: keep 10-second raw data for about a week, 1-minute rollups for 30 days, and 1-hour rollups (average, min, max) for 13 months. Hourly points are 360 times fewer than 10-second points, so a year of them is far cheaper than a month of raw data, and trends for capacity planning are preserved. Optionally move older tiers to cheaper object storage.",
    },
  },
  sources: [{ title: "system-design-notes: Metrics Monitoring and Alerting System", url: MON_SOURCE }],
  status: "draft",
};
