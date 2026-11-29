import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "sorted-set",
    term: "Sorted set",
    definition:
      "A Redis data type that stores unique members, each with a numeric score, kept in score order. Adding, updating and looking up a member's rank all take O(log n) time.",
  },
  {
    id: "scatter-gather",
    term: "Scatter-gather",
    definition:
      "A query pattern where a request is sent to every shard in parallel (scatter) and the partial results are merged into one answer (gather). It's flexible but every query touches every shard.",
  },
];
