import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "tail-latency",
    term: "Tail latency",
    definition:
      "The latency of the slowest requests, such as the p99 or p99.9. Averages hide it, but it's what your unluckiest users feel.",
  },
  {
    id: "sli",
    term: "SLI",
    definition:
      "Service Level Indicator: a measured number describing how a service is doing, such as the share of requests that succeed or the p99 latency. SLOs and SLAs are targets set on SLIs.",
  },
];
