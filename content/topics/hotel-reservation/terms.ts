import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "pessimistic-locking",
    term: "Pessimistic locking",
    definition:
      "Locking a row before changing it (for example with SELECT ... FOR UPDATE), so other transactions wait until you finish. Safe under heavy contention, but waiting transactions add latency and can deadlock.",
  },
  {
    id: "optimistic-locking",
    term: "Optimistic locking",
    definition:
      "Letting transactions proceed without locks and checking at write time that nobody else changed the row, usually with a version number. If the version changed, the write fails and the caller retries. Cheap when conflicts are rare.",
  },
];
