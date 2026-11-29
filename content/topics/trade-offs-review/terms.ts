import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "circuit-breaker",
    term: "Circuit breaker",
    definition:
      "A guard around calls to a dependency that stops sending requests for a while once too many of them fail or time out, returning a fallback straight away instead. After a pause it lets a few trial requests through to see whether the dependency has recovered.",
  },
  {
    id: "failover",
    term: "Failover",
    definition:
      "Switching work from a failed component to a standby, such as promoting a database replica to become the new primary. It can be automatic or manual and usually takes seconds to minutes.",
  },
  {
    id: "fan-out",
    term: "Fan-out",
    definition:
      "Delivering one event to many recipients, such as copying a new post into every follower's feed. Fan-out on write does the copying when the post is created; fan-out on read gathers posts when a feed is opened.",
  },
];
