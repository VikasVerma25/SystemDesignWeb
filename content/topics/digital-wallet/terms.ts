import type { GlossaryTerm } from "../../schema";

export const terms: GlossaryTerm[] = [
  {
    id: "two-phase-commit",
    term: "Two-phase commit (2PC)",
    definition:
      "A protocol for committing one transaction across several databases: a coordinator first asks every participant to prepare (and lock), then tells all of them to commit or all to abort.",
    note: "Gives atomicity across databases, but participants hold locks while waiting and can block if the coordinator fails.",
  },
  {
    id: "try-confirm-cancel",
    term: "Try-Confirm/Cancel (TC/C)",
    definition:
      "A distributed transaction pattern in which each service first tries a reversible step, then the coordinator confirms all of them or cancels them with compensating actions. Each step is a separate local transaction.",
  },
  {
    id: "saga",
    term: "Saga",
    definition:
      "A way to run a multi-step business transaction as a sequence of local transactions, where each step has a compensating action that undoes it if a later step fails.",
  },
  {
    id: "event-sourcing",
    term: "Event sourcing",
    definition:
      "Storing every change as an immutable event in an append-only log and deriving current state by replaying those events, instead of storing only the latest state.",
  },
  {
    id: "cqrs",
    term: "CQRS",
    definition:
      "Command Query Responsibility Segregation: using one model to handle writes (commands) and separate, purpose-built read models to answer queries, kept up to date from the write side's events.",
  },
];
