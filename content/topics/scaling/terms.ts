import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "replication-lag",
    term: "Replication lag",
    definition:
      "The delay between a write landing on the primary database and that change appearing on a replica. Usually milliseconds, but it can grow to seconds or more under load.",
  },
  {
    id: "read-your-writes",
    term: "Read-your-writes consistency",
    definition:
      "A guarantee that after you change something, your own later reads show the change, even if other users may briefly still see the old value.",
  },
];
