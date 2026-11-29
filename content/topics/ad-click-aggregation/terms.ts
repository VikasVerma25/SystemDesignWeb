import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "event-time",
    term: "Event time vs processing time",
    definition:
      "Event time is when something actually happened, stamped on the event at its source. Processing time is when a server got round to handling it. They differ whenever events are delayed in transit.",
  },
  {
    id: "watermark",
    term: "Watermark",
    definition:
      "A stream processor's estimate that all events up to a certain event time have probably arrived. When the watermark passes the end of a window, the window is closed and its result emitted; events arriving after that are 'late'.",
  },
  {
    id: "tumbling-window",
    term: "Tumbling window",
    definition:
      "A fixed-size, non-overlapping time window, such as each separate minute. Every event belongs to exactly one tumbling window, unlike a sliding window, which overlaps its neighbours.",
  },
];
